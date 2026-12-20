import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HybridBenchmarkAboutCard from '../components/benchmarks/HybridBenchmarkAboutCard';
import HybridBenchmarkResultsSection from '../components/benchmarks/HybridBenchmarkResultsSection';
import HybridBenchmarkRunModal from '../components/benchmarks/HybridBenchmarkRunModal';
import HybridBenchmarkSetupCard from '../components/benchmarks/HybridBenchmarkSetupCard';
import CryptoAccessGate from '../components/crypto/CryptoAccessGate';
import PageHeader from '../components/shared/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useCryptoSession } from '../context/CryptoSessionContext';
import { getPayload, listPayloads } from '../services/payloadService';
import {
  MAX_VAULT_BENCHMARK_ITEMS,
  runHybridBenchmarkLadder,
  runHybridBenchmarkVault,
} from '../utils/crypto/hybridBenchmarks';
import { isChaCha20Poly1305Supported } from '../utils/crypto/labPrimitives';
import { PAYLOAD_SIZE_OPTIONS } from '../utils/crypto/payloadSizes';
import {
  DEFAULT_VAULT_PIPELINE_ID,
  VAULT_PIPELINES,
  normalizeVaultPipelineId,
} from '../utils/crypto/pipelines';
import { isDeflateSupported } from '../utils/crypto/deflate';
import { toastError } from '../theme/toast';

const ALL_SIZE_LABELS = PAYLOAD_SIZE_OPTIONS.map((item) => item.label);

/** @typedef {'ladder' | 'vault'} BenchmarkMode */

export default function BenchmarksPage() {
  const { user } = useAuth();
  const { publicKey, privateKey, isLocalCryptoReady } = useCryptoSession();
  const [mode, setMode] = useState(/** @type {BenchmarkMode} */ ('ladder'));
  const [pipelineId, setPipelineId] = useState(DEFAULT_VAULT_PIPELINE_ID);
  const [compressBeforeEncrypt, setCompressBeforeEncrypt] = useState(false);
  const deflateReady = useMemo(() => isDeflateSupported(), []);
  /** @type {[boolean | null, Function]} null = still probing Web Crypto */
  const [chachaVaultReady, setChachaVaultReady] = useState(null);
  const [selectedLabels, setSelectedLabels] = useState(() => new Set(ALL_SIZE_LABELS));
  const [vaultItems, setVaultItems] = useState([]);
  const [vaultLoading, setVaultLoading] = useState(false);
  const [vaultLoadError, setVaultLoadError] = useState('');
  const [selectedVaultIds, setSelectedVaultIds] = useState(() => new Set());
  const [running, setRunning] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [progress, setProgress] = useState({
    completed: 0,
    total: 0,
    label: '',
    percent: 0,
    elapsedMs: 0,
  });
  const [results, setResults] = useState([]);
  const runStartedAt = useRef(0);
  const resultsRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    isChaCha20Poly1305Supported().then((ok) => {
      if (!cancelled) setChachaVaultReady(ok);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadVaultList = useCallback(async () => {
    setVaultLoading(true);
    setVaultLoadError('');
    try {
      const items = await listPayloads();
      setVaultItems(items ?? []);
    } catch {
      setVaultLoadError('Could not load Vault envelopes.');
      setVaultItems([]);
    } finally {
      setVaultLoading(false);
    }
  }, []);

  useEffect(() => {
    if (mode !== 'vault' || !isLocalCryptoReady) return;
    loadVaultList();
  }, [mode, isLocalCryptoReady, loadVaultList]);

  const pipelineOptions = useMemo(
    () =>
      VAULT_PIPELINES.map((item) => ({
        value: item.id,
        label: item.name,
        disabled: item.id === 'hybrid-chacha-rsa' && chachaVaultReady !== true,
        title:
          item.id === 'hybrid-chacha-rsa' && chachaVaultReady === false
            ? 'ChaCha20-Poly1305 is not available in this browser Web Crypto.'
            : item.id === 'hybrid-chacha-rsa' && chachaVaultReady === null
              ? 'Checking ChaCha20-Poly1305 support…'
              : item.description,
      })),
    [chachaVaultReady],
  );

  const selectedPipeline = useMemo(
    () => VAULT_PIPELINES.find((item) => item.id === pipelineId) ?? VAULT_PIPELINES[0],
    [pipelineId],
  );

  const selectedSizeOptions = useMemo(
    () => PAYLOAD_SIZE_OPTIONS.filter((item) => selectedLabels.has(item.label)),
    [selectedLabels],
  );

  const selectedVaultList = useMemo(
    () => vaultItems.filter((item) => selectedVaultIds.has(item.id)),
    [vaultItems, selectedVaultIds],
  );

  const ladderRunDisabled =
    !isLocalCryptoReady ||
    !publicKey ||
    !privateKey ||
    !user?.id ||
    selectedSizeOptions.length === 0 ||
    (normalizeVaultPipelineId(pipelineId) === 'hybrid-chacha-rsa' && chachaVaultReady !== true);

  const selectedVaultUsesChaCha = useMemo(
    () =>
      selectedVaultList.some(
        (item) => normalizeVaultPipelineId(item.pipeline) === 'hybrid-chacha-rsa',
      ),
    [selectedVaultList],
  );

  const vaultHasUnsupportedChaCha =
    selectedVaultUsesChaCha && chachaVaultReady === false;

  const vaultChaChaSupportPending =
    selectedVaultUsesChaCha && chachaVaultReady === null;

  const vaultRunDisabled =
    !isLocalCryptoReady ||
    !publicKey ||
    !privateKey ||
    !user?.id ||
    selectedVaultIds.size === 0 ||
    vaultLoading ||
    vaultHasUnsupportedChaCha ||
    vaultChaChaSupportPending;

  const runDisabled = mode === 'ladder' ? ladderRunDisabled : vaultRunDisabled;

  const toggleSize = useCallback((label) => {
    setSelectedLabels((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }, []);

  const toggleVault = useCallback((id) => {
    setSelectedVaultIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        return next;
      }
      if (next.size >= MAX_VAULT_BENCHMARK_ITEMS) return prev;
      next.add(id);
      return next;
    });
  }, []);

  const selectAllVault = useCallback(() => {
    const ids = vaultItems.slice(0, MAX_VAULT_BENCHMARK_ITEMS).map((item) => item.id);
    setSelectedVaultIds(new Set(ids));
  }, [vaultItems]);

  const handleModeChange = useCallback((next) => {
    setMode(next);
    setResults([]);
  }, []);

  const handleRun = useCallback(async () => {
    if (runDisabled || running) return;

    if (mode === 'ladder') {
      if (compressBeforeEncrypt && !deflateReady) {
        toastError('DEFLATE is not available in this browser.');
        return;
      }
      const normalized = normalizeVaultPipelineId(pipelineId);
      if (normalized === 'hybrid-chacha-rsa' && chachaVaultReady !== true) {
        toastError(
          chachaVaultReady === null
            ? 'Still checking ChaCha support. Try again in a moment.'
            : 'ChaCha20-Poly1305 is not available in this browser.',
        );
        return;
      }
    } else if (vaultChaChaSupportPending) {
      toastError('Still checking ChaCha support. Try again in a moment.');
      return;
    } else if (vaultHasUnsupportedChaCha) {
      toastError('One or more selected envelopes use ChaCha, which this browser cannot run.');
      return;
    }

    const total = mode === 'ladder' ? selectedSizeOptions.length : selectedVaultIds.size;
    runStartedAt.current = performance.now();
    setRunning(true);
    setModalOpen(true);
    setProgress({ completed: 0, total, label: '', percent: 0, elapsedMs: 0 });

    try {
      let rows;
      if (mode === 'ladder') {
        rows = await runHybridBenchmarkLadder({
          sizeOptions: selectedSizeOptions,
          pipelineId: normalizeVaultPipelineId(pipelineId),
          buildOptions: { compressBeforeEncrypt },
          publicKey,
          privateKey,
          ownerId: user.id,
          onProgress: ({ totalSizes, label, completed = 0 }) => {
            const elapsedMs = performance.now() - runStartedAt.current;
            const percent = totalSizes > 0 ? Math.round((completed / totalSizes) * 100) : 0;
            setProgress({
              completed,
              total: totalSizes,
              label,
              percent,
              elapsedMs,
            });
          },
        });
      } else {
        rows = await runHybridBenchmarkVault({
          payloadIds: [...selectedVaultIds],
          getPayload,
          ownerId: user.id,
          publicKey,
          privateKey,
          onProgress: ({ total: totalSizes, label, completed = 0 }) => {
            const elapsedMs = performance.now() - runStartedAt.current;
            const percent = totalSizes > 0 ? Math.round((completed / totalSizes) * 100) : 0;
            setProgress({
              completed,
              total: totalSizes,
              label,
              percent,
              elapsedMs,
            });
          },
        });
      }
      setResults(rows);
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      setProgress((prev) => ({
        ...prev,
        completed: total,
        percent: 100,
        elapsedMs: performance.now() - runStartedAt.current,
        label: '',
      }));
    } catch (err) {
      toastError(err?.message || 'Benchmark failed.');
      setModalOpen(false);
    } finally {
      setRunning(false);
    }
  }, [
    chachaVaultReady,
    mode,
    pipelineId,
    privateKey,
    publicKey,
    runDisabled,
    running,
    compressBeforeEncrypt,
    deflateReady,
    selectedSizeOptions,
    selectedVaultIds,
    user?.id,
    vaultChaChaSupportPending,
    vaultHasUnsupportedChaCha,
  ]);

  function handleCloseModal() {
    setModalOpen(false);
    if (results.length > 0) {
      requestAnimationFrame(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  const pageDescription =
    mode === 'ladder'
      ? 'Median hybrid encrypt and decrypt on a fixed payload ladder. Same crypto as Workspace; results stay in this browser.'
      : 'Time hybrid round-trips on envelopes you already stored in Vault. Downloads once per file; nothing is re-saved.';

  return (
    <>
      <PageHeader eyebrow="Evaluation" title="Benchmarks" description={pageDescription} />

      <CryptoAccessGate>
        <div className="grid gap-6 lg:grid-cols-2 lg:items-stretch">
          <HybridBenchmarkSetupCard
            mode={mode}
            onModeChange={handleModeChange}
            pipelineId={pipelineId}
            onPipelineChange={setPipelineId}
            pipelineOptions={pipelineOptions}
            pipelineDescription={selectedPipeline.description}
            sizeOptions={PAYLOAD_SIZE_OPTIONS}
            selectedLabels={selectedLabels}
            onToggleSize={toggleSize}
            onSelectAllSizes={() => setSelectedLabels(new Set(ALL_SIZE_LABELS))}
            onClearSizes={() => setSelectedLabels(new Set())}
            vaultItems={vaultItems}
            vaultLoading={vaultLoading}
            vaultLoadError={vaultLoadError}
            selectedVaultIds={selectedVaultIds}
            onToggleVault={toggleVault}
            onSelectAllVault={selectAllVault}
            onClearVault={() => setSelectedVaultIds(new Set())}
            running={running}
            runDisabled={runDisabled}
            onRun={handleRun}
            vaultChaChaBlocked={vaultHasUnsupportedChaCha}
            vaultChaChaPending={vaultChaChaSupportPending}
            compressBeforeEncrypt={compressBeforeEncrypt}
            onCompressBeforeEncryptChange={setCompressBeforeEncrypt}
            deflateReady={deflateReady}
          />
          <HybridBenchmarkAboutCard mode={mode} />
        </div>

        <div ref={resultsRef} className="mt-8">
          <HybridBenchmarkResultsSection
            results={results}
            onClear={() => setResults([])}
            running={running}
            resultsMode={results[0]?.source}
          />
        </div>

        <HybridBenchmarkRunModal
          open={modalOpen}
          running={running}
          percent={progress.percent}
          completed={progress.completed}
          total={progress.total}
          currentLabel={progress.label}
          elapsedMs={progress.elapsedMs}
          onClose={handleCloseModal}
        />
      </CryptoAccessGate>
    </>
  );
}