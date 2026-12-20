import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import { CheckboxField } from '../components/common/Checkbox';
import Select from '../components/common/Select';
import WorkspaceBulkEncryptModal, {
  workspaceEncryptPercent,
} from '../components/workspace/WorkspaceBulkEncryptModal';
import WorkspaceEncryptResultsList from '../components/workspace/WorkspaceEncryptResultsList';
import WorkspacePayloadSource from '../components/workspace/WorkspacePayloadSource';
import CryptoAccessGate from '../components/crypto/CryptoAccessGate';
import PageHeader from '../components/shared/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useCryptoSession } from '../context/CryptoSessionContext';
import { createPayload, listPayloads } from '../services/payloadService';
import { isWorkspaceFileNameTaken, normalizeWorkspaceFileName } from '../utils/workspaceFileName';
import { MAX_VAULT_BASE64_FIELD_CHARS } from '../constants/vaultFiles';
import { isDeflateSupported } from '../utils/crypto/deflate';
import { buildEnvelope } from '../utils/crypto/envelope';
import { isChaCha20Poly1305Supported } from '../utils/crypto/labPrimitives';
import {
  DEFAULT_VAULT_PIPELINE_ID,
  VAULT_PIPELINES,
  normalizeVaultPipelineId,
} from '../utils/crypto/pipelines';
import { estimateBase64CharLength } from '../utils/vaultFile';
import { toastError, toastSuccess } from '../theme/toast';

const labSelectLabelClass = 'mb-1 block text-xs font-medium text-subtle-foreground';

function pipelineSteps(pipelineId, compressBeforeEncrypt) {
  const bulk =
    VAULT_PIPELINES.find((item) => item.id === pipelineId)?.bulkLabel ??
    'AEAD with ephemeral session key';
  return [
    {
      id: 'compress',
      label: compressBeforeEncrypt
        ? 'DEFLATE compression (raw, browser)'
        : 'Compression off (plaintext to AEAD)',
    },
    { id: 'bulk', label: bulk },
    { id: 'wrap', label: 'RSA-OAEP wrap of session key' },
    { id: 'save', label: 'Envelope Ω saved via POST /api/payloads' },
  ];
}

export default function WorkspacePage() {
  const { user } = useAuth();
  const { publicKey, isLocalCryptoReady } = useCryptoSession();
  const [payload, setPayload] = useState(null);
  const [pipelineId, setPipelineId] = useState(DEFAULT_VAULT_PIPELINE_ID);
  const [chachaVaultReady, setChachaVaultReady] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  const [encryptResults, setEncryptResults] = useState(
    /** @type {{ fileName: string, metadata: object, preview: object, envelope: object }[]} */ ([]),
  );
  const [encrypting, setEncrypting] = useState(false);
  const [encryptModalOpen, setEncryptModalOpen] = useState(false);
  const [compressBeforeEncrypt, setCompressBeforeEncrypt] = useState(false);
  const [vaultFileNames, setVaultFileNames] = useState(() => new Set());
  const [batchProgress, setBatchProgress] = useState(
    /** @type {{ current: number, total: number, fileName: string } | null} */ (null),
  );
  const [encryptProgress, setEncryptProgress] = useState({
    completed: 0,
    total: 0,
    fileName: '',
    percent: 0,
    bytesEncryptedTotal: 0,
    elapsedMs: 0,
  });
  const encryptRunStartedAt = useRef(0);
  const deflateReady = useMemo(() => isDeflateSupported(), []);

  const encryptJobCount = useMemo(() => {
    if (!payload) return 0;
    if (payload.kind === 'files') return payload.items.length;
    return 1;
  }, [payload]);

  const loadVaultFileNames = useCallback(async () => {
    try {
      const items = await listPayloads();
      setVaultFileNames(new Set(items.map((row) => String(row.metadata?.fileName ?? '').trim())));
    } catch {
      /* list optional for validation; encrypt still blocked on duplicate via UI */
    }
  }, []);

  useEffect(() => {
    if (isLocalCryptoReady) {
      loadVaultFileNames();
    }
  }, [isLocalCryptoReady, loadVaultFileNames]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ok = await isChaCha20Poly1305Supported();
      if (!cancelled) setChachaVaultReady(ok);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const pipelineOptions = useMemo(
    () =>
      VAULT_PIPELINES.map((item) => ({
        value: item.id,
        label: item.name,
        disabled: item.id === 'hybrid-chacha-rsa' && !chachaVaultReady,
        title:
          item.id === 'hybrid-chacha-rsa' && !chachaVaultReady
            ? 'ChaCha20-Poly1305 is not available in this browser Web Crypto.'
            : item.description,
      })),
    [chachaVaultReady],
  );

  const selectedPipeline = useMemo(
    () => VAULT_PIPELINES.find((item) => item.id === pipelineId) ?? VAULT_PIPELINES[0],
    [pipelineId],
  );

  const steps = useMemo(
    () => pipelineSteps(normalizeVaultPipelineId(pipelineId), compressBeforeEncrypt),
    [pipelineId, compressBeforeEncrypt],
  );

  function jobsFromPayload(currentPayload) {
    if (currentPayload.kind === 'files') {
      return currentPayload.items.map((item) => ({ ...item }));
    }
    return [currentPayload];
  }

  const syncEncryptProgress = useCallback(
    (completed, total, fileName, step, bytesEncryptedTotal) => {
      const elapsedMs = Math.max(0, performance.now() - encryptRunStartedAt.current);
      const percent = workspaceEncryptPercent(completed, total, step);
      setEncryptProgress({
        completed,
        total,
        fileName,
        percent,
        bytesEncryptedTotal,
        elapsedMs,
      });
      setBatchProgress({
        current: Math.min(total, completed + (step >= 0 ? 1 : 0)),
        total,
        fileName,
      });
    },
    [],
  );

  function closeEncryptModal() {
    setEncryptModalOpen(false);
  }

  async function handleEncrypt() {
    if (!publicKey || !user?.id) return;
    if (!payload) {
      toastError('Add text or choose a file to encrypt.');
      return;
    }
    const jobs = jobsFromPayload(payload);
    if (payload.kind !== 'files' && isWorkspaceFileNameTaken(payload.fileName, vaultFileNames)) {
      toastError('That file name is already in your Vault. Choose a different name.');
      return;
    }
    const normalized = normalizeVaultPipelineId(pipelineId);
    if (normalized === 'hybrid-chacha-rsa' && !chachaVaultReady) {
      toastError('ChaCha20-Poly1305 is not available in this browser.');
      return;
    }
    if (compressBeforeEncrypt && !deflateReady) {
      toastError('DEFLATE is not available in this browser.');
      return;
    }

    encryptRunStartedAt.current = performance.now();
    setEncrypting(true);
    setEncryptResults([]);
    setBatchProgress({ current: 1, total: jobs.length, fileName: jobs[0].fileName });
    setEncryptModalOpen(true);
    syncEncryptProgress(0, jobs.length, jobs[0].fileName, 0, 0);

    let savedCount = 0;
    let bytesEncryptedTotal = 0;

    try {
      const vaultNamesDuringRun = new Set(vaultFileNames);

      for (let index = 0; index < jobs.length; index += 1) {
        const job = jobs[index];
        const fileLabel = normalizeWorkspaceFileName(job.fileName);
        if (!fileLabel) {
          throw new Error('File name is required.');
        }
        if (isWorkspaceFileNameTaken(fileLabel, vaultNamesDuringRun)) {
          throw new Error(`"${fileLabel}" is already in your Vault or this batch.`);
        }

        const isTextJob = job.kind === 'text';
        const plaintextBytes = isTextJob
          ? new TextEncoder().encode(job.text)
          : job.bytes;
        const byteLength = plaintextBytes.byteLength;
        const plaintextInput = isTextJob ? job.text : job.bytes;
        const mimeType = job.mimeType ?? (isTextJob ? 'text/plain' : 'application/octet-stream');

        setActiveStep(0);
        syncEncryptProgress(savedCount, jobs.length, fileLabel, 0, bytesEncryptedTotal);

        const aadMeta = {
          ownerId: user.id,
          fileName: fileLabel,
          originalSize: byteLength,
          mimeType,
        };
        const { apiBody, preview: envelopePreview } = await buildEnvelope(
          plaintextInput,
          publicKey,
          aadMeta,
          normalized,
          { compressBeforeEncrypt },
        );
        const payloadBytes =
          apiBody.metadata.compressedSize != null
            ? apiBody.metadata.compressedSize
            : byteLength;
        const ciphertextEstimate = estimateBase64CharLength(payloadBytes + 32);
        if (ciphertextEstimate > MAX_VAULT_BASE64_FIELD_CHARS) {
          throw new Error(`"${fileLabel}" is too large for the envelope size limit.`);
        }
        setActiveStep(1);
        syncEncryptProgress(savedCount, jobs.length, fileLabel, 1, bytesEncryptedTotal);
        setActiveStep(2);
        syncEncryptProgress(savedCount, jobs.length, fileLabel, 2, bytesEncryptedTotal);
        setActiveStep(3);
        syncEncryptProgress(savedCount, jobs.length, fileLabel, 3, bytesEncryptedTotal);
        await createPayload(apiBody);
        bytesEncryptedTotal += byteLength;
        setEncryptResults((prev) => [
          ...prev,
          {
            fileName: fileLabel,
            metadata: apiBody.metadata,
            preview: envelopePreview,
            envelope: apiBody,
          },
        ]);
        savedCount += 1;
        syncEncryptProgress(savedCount, jobs.length, fileLabel, -1, bytesEncryptedTotal);
        vaultNamesDuringRun.add(fileLabel);
        setVaultFileNames((prev) => {
          const next = new Set(prev);
          next.add(fileLabel);
          return next;
        });
      }

      if (savedCount > 1) {
        toastSuccess(`Saved ${savedCount} envelopes. Open Vault to decrypt.`);
      } else {
        toastSuccess('Envelope saved. Open Vault to decrypt.');
      }
    } catch (err) {
      if (err.response?.status === 409) {
        await loadVaultFileNames();
      }
      const suffix = savedCount > 0 ? ` (${savedCount} saved before this error.)` : '';
      toastError((err.response?.data?.message || err?.message || 'Encryption failed.') + suffix);
      setActiveStep(-1);
    } finally {
      setEncrypting(false);
      syncEncryptProgress(savedCount, jobs.length, '', -1, bytesEncryptedTotal);
    }
  }

  return (
    <>
      <PageHeader
        title="Workspace"
        description="Encrypt text, images, or videos in the browser before anything reaches the API. Pick a hybrid pipeline, then save an envelope to Vault."
      />
      <CryptoAccessGate>
        <WorkspaceBulkEncryptModal
          open={encryptModalOpen}
          running={encrypting}
          percent={encryptProgress.percent}
          completed={encryptProgress.completed}
          total={encryptProgress.total}
          currentFileName={encryptProgress.fileName}
          currentStepLabel={activeStep >= 0 ? steps[activeStep]?.label : ''}
          bytesEncryptedTotal={encryptProgress.bytesEncryptedTotal}
          elapsedMs={encryptProgress.elapsedMs}
          onClose={closeEncryptModal}
        />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Input">
            <Select
              id="ws-pipeline"
              label="Vault pipeline"
              labelClassName={labSelectLabelClass}
              value={pipelineId}
              onChange={setPipelineId}
              options={pipelineOptions}
            />
            <p className="mb-3 mt-1 text-xs text-muted-foreground">{selectedPipeline.description}</p>
            <CheckboxField
              id="ws-deflate"
              className="mb-4"
              checked={compressBeforeEncrypt}
              disabled={!deflateReady}
              onChange={setCompressBeforeEncrypt}
              label="Compress before encrypt (DEFLATE)"
              description={`Default off for short or sensitive text. On for bulky or repetitive data. Metadata stores original and compressed sizes for decrypt.${
                !deflateReady ? ' Not supported in this browser.' : ''
              }`}
            />
            <WorkspacePayloadSource
              takenFileNames={vaultFileNames}
              disabled={encrypting}
              onPayloadChange={setPayload}
            />
            <div className="mt-4">
              <Button
                type="button"
                onClick={handleEncrypt}
                disabled={!isLocalCryptoReady || encrypting || !payload}
                fullWidth
              >
                {encrypting
                  ? batchProgress
                    ? `Encrypting (${batchProgress.current}/${batchProgress.total})…`
                    : 'Encrypting…'
                  : encryptJobCount > 1
                    ? `Encrypt ${encryptJobCount} files`
                    : 'Encrypt'}
              </Button>
            </div>
          </Card>
          <Card
            title="Pipeline status"
            className="flex max-h-[calc(100vh-7rem)] min-h-0 flex-col overflow-hidden lg:sticky lg:top-6 lg:self-start"
          >
            {batchProgress ? (
              <p className="mb-3 shrink-0 text-xs text-muted-foreground">
                File {batchProgress.current} of {batchProgress.total}:{' '}
                <span className="font-mono text-foreground">{batchProgress.fileName}</span>
              </p>
            ) : null}
            <ol className="shrink-0 space-y-3 text-sm">
              {steps.map((step, index) => {
                const isActive = index === activeStep;
                const isDone = activeStep > index;
                return (
                  <li
                    key={step.id}
                    className={`flex gap-3 rounded-lg border px-3 py-2 ${
                      isActive
                        ? 'border-primary/50 bg-surface text-foreground'
                        : isDone
                          ? 'border-border bg-card text-muted-foreground'
                          : 'border-border bg-card text-muted-foreground'
                    }`}
                  >
                    <span className="font-mono text-subtle-foreground">{index + 1}.</span>
                    <span>{step.label}</span>
                  </li>
                );
              })}
            </ol>
            <div className="min-h-0 flex-1 overflow-hidden">
              <WorkspaceEncryptResultsList results={encryptResults} />
            </div>
          </Card>
        </div>
      </CryptoAccessGate>
    </>
  );
}