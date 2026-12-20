import { useEffect, useMemo, useState } from 'react';
import Alert from '../components/common/Alert';
import LabBarChart, { LabRunComparisonCharts } from '../components/crypto/LabBarChart';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import Select from '../components/common/Select';
import Spinner from '../components/common/Spinner';
import Tooltip from '../components/common/Tooltip';
import PageHeader from '../components/shared/PageHeader';
import { runLabComparison } from '../utils/crypto/labBenchmarks';
import { getAvailableLabAlgorithms } from '../utils/crypto/labCatalog';
import {
  createReferenceMessageRun,
  filterRunsForLabInput,
  LAB_COMPARE_MAX_RUNS,
  LAB_MESSAGE_MAX_CHARS,
  labMessageInputKey,
  listSavedLabInputs,
  runLiveMessageLab,
} from '../utils/crypto/labMessageRuns';
import { DEFAULT_LIVE_ALGORITHM_ID } from '../utils/crypto/labLiveAlgorithms';
import { appendLabRun, clearLabRuns, loadLabRuns, saveLabRuns } from '../utils/crypto/labSessionStorage';
import { PAYLOAD_SIZE_OPTIONS } from '../utils/crypto/payloadSizes';
import {
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/common/Table';
import {
  batchRepeatsForPlaintextBytes,
  formatLabDuration,
} from '../utils/crypto/formatLabDuration';
import { utf8ToBytes } from '../utils/crypto/encoding';
import { toastError, toastSuccess } from '../theme/toast';

function formatSeconds(value) {
  return formatLabDuration(value);
}

function formatMbps(value) {
  if (value == null) return 'N/A';
  return `${value.toFixed(2)} MB/s`;
}

function formatAead(value) {
  if (value == null) return 'N/A';
  return value ? 'Yes (AEAD)' : 'No';
}

export default function CryptoLabPage() {
  const [message, setMessage] = useState(
    'MixEncryption lab: same plaintext, different symmetric primitives.',
  );
  const [liveAlgorithmId, setLiveAlgorithmId] = useState(DEFAULT_LIVE_ALGORITHM_ID);
  const [referenceAlgorithmId, setReferenceAlgorithmId] = useState('aes-ccm');
  const [catalog, setCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [runs, setRuns] = useState(() => loadLabRuns());
  const [savedInputKey, setSavedInputKey] = useState('');
  const [compareIds, setCompareIds] = useState([]);
  const [runningMessage, setRunningMessage] = useState(false);

  const [throughputOpen, setThroughputOpen] = useState(false);
  const [sizeLabel, setSizeLabel] = useState('1 MB');
  const [throughputRunning, setThroughputRunning] = useState(false);
  const [throughputRows, setThroughputRows] = useState([]);
  const [throughputSelectedIds, setThroughputSelectedIds] = useState(() => new Set());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCatalogLoading(true);
      try {
        const items = await getAvailableLabAlgorithms();
        if (cancelled) return;
        setCatalog(items);
        const throughputLiveIds = items
          .filter(
            (item) =>
              item.kind === 'live' &&
              item.webCryptoAvailable !== false &&
              item.throughputEligible !== false,
          )
          .map((item) => item.id);
        setThroughputSelectedIds(new Set(throughputLiveIds));
        const live = items.filter((item) => item.kind === 'live');
        const currentLive = live.find((item) => item.id === liveAlgorithmId);
        if (
          !currentLive ||
          currentLive.webCryptoAvailable === false ||
          !live.some((item) => item.id === liveAlgorithmId)
        ) {
          const preferred =
            live.find((item) => item.id === DEFAULT_LIVE_ALGORITHM_ID && item.webCryptoAvailable !== false) ??
            live.find((item) => item.webCryptoAvailable !== false) ??
            live[0];
          if (preferred) setLiveAlgorithmId(preferred.id);
        }
        const refs = items.filter((item) => item.kind === 'reference');
        if (refs.length > 0) setReferenceAlgorithmId(refs[0].id);
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [liveAlgorithmId]);

  useEffect(() => {
    const inputs = listSavedLabInputs(runs);
    if (inputs.length === 0) {
      setSavedInputKey('');
      setCompareIds([]);
      return;
    }
    setSavedInputKey((prev) => {
      if (prev && inputs.some((item) => item.key === prev)) return prev;
      return inputs[0].key;
    });
  }, [runs]);

  const savedInputs = useMemo(() => listSavedLabInputs(runs), [runs]);
  const savedInput = useMemo(
    () => savedInputs.find((item) => item.key === savedInputKey) ?? null,
    [savedInputs, savedInputKey],
  );
  const runsForSavedInput = useMemo(
    () => filterRunsForLabInput(runs, savedInputKey),
    [runs, savedInputKey],
  );

  const plaintextByteSize = useMemo(() => utf8ToBytes(message).length, [message]);

  const liveOptions = useMemo(() => catalog.filter((item) => item.kind === 'live'), [catalog]);
  const liveSelectGroups = useMemo(() => {
    const prefix = (p) => liveOptions.filter((item) => item.id.startsWith(p));
    return [
      { label: 'AES-GCM (AEAD)', items: prefix('aes-gcm-') },
      { label: 'AES-CBC', items: prefix('aes-cbc-') },
      { label: 'AES-CTR', items: prefix('aes-ctr-') },
      { label: 'Hybrid (Vault)', items: liveOptions.filter((item) => item.id.startsWith('rsa-')) },
      { label: 'MAC', items: liveOptions.filter((item) => item.id.startsWith('hmac-')) },
      {
        label: 'Key derivation',
        items: liveOptions.filter((item) => item.id.startsWith('pbkdf2-')),
      },
      { label: 'Other AEAD', items: liveOptions.filter((item) => item.id === 'chacha') },
    ].filter((group) => group.items.length > 0);
  }, [liveOptions]);
  const liveAlgorithmSelectGroups = useMemo(
    () =>
      liveSelectGroups.map((group) => ({
        label: group.label,
        options: group.items.map((item) => ({
          value: item.id,
          label: `${item.name}${item.webCryptoAvailable === false ? ' (unavailable in this browser)' : ''}`,
          disabled: item.webCryptoAvailable === false,
        })),
      })),
    [liveSelectGroups],
  );
  const savedInputSelectOptions = useMemo(
    () =>
      savedInputs.map((item) => ({
        value: item.key,
        label: `${item.messagePreview || '(empty)'} · ${item.plaintextBytes} B · ${item.runCount} run${item.runCount === 1 ? '' : 's'}`,
        title: item.messageText,
      })),
    [savedInputs],
  );
  const throughputSizeOptions = useMemo(
    () => PAYLOAD_SIZE_OPTIONS.map((size) => ({ value: size.label, label: size.label })),
    [],
  );
  const labSelectLabelClass = 'mb-1 block text-xs font-medium text-subtle-foreground';
  const selectedLiveOption = useMemo(
    () => liveOptions.find((item) => item.id === liveAlgorithmId),
    [liveOptions, liveAlgorithmId],
  );
  const messageSampleRounds = selectedLiveOption?.messageSampleRounds ?? 20;
  const timingBatchRepeats = useMemo(() => {
    if (selectedLiveOption?.messageTimingRepeats != null) {
      return selectedLiveOption.messageTimingRepeats;
    }
    return batchRepeatsForPlaintextBytes(plaintextByteSize);
  }, [plaintextByteSize, selectedLiveOption]);
  const liveRunDisabled = selectedLiveOption?.webCryptoAvailable === false;
  const referenceOptions = useMemo(
    () => catalog.filter((item) => item.kind === 'reference'),
    [catalog],
  );
  const referenceSelectOptions = useMemo(
    () => referenceOptions.map((item) => ({ value: item.id, label: item.name })),
    [referenceOptions],
  );
  const throughputLiveOptions = useMemo(
    () =>
      catalog.filter(
        (item) =>
          item.kind === 'live' &&
          item.webCryptoAvailable !== false &&
          item.throughputEligible !== false,
      ),
    [catalog],
  );

  const compareSelection = useMemo(() => {
    if (compareIds.length < 2 || !savedInputKey) return null;
    const visibleIds = new Set(runsForSavedInput.map((run) => run.id));
    const selected = compareIds
      .filter((id) => visibleIds.has(id))
      .map((id) => runsForSavedInput.find((run) => run.id === id))
      .filter(Boolean);
    if (selected.length < 2) return null;
    return { runs: selected, savedInput };
  }, [compareIds, runsForSavedInput, savedInputKey, savedInput]);

  const throughputChart = useMemo(() => {
    const live = throughputRows.filter((row) => row.live && row.executionTimeSec != null);
    return {
      labels: live.map((row) =>
        row.name.replace(' (256-bit)', '').replace('ChaCha20-Poly1305', 'ChaCha20'),
      ),
      seconds: live.map((row) => row.executionTimeSec),
    };
  }, [throughputRows]);

  function handleSavedInputChange(key) {
    setSavedInputKey(key);
    setCompareIds([]);
  }

  function toggleCompareId(id) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= LAB_COMPARE_MAX_RUNS) {
        toastError(`Select at most ${LAB_COMPARE_MAX_RUNS} runs to compare.`);
        return prev;
      }
      if (!runsForSavedInput.some((run) => run.id === id)) return prev;
      return [...prev, id];
    });
  }

  function clearCompareSelection() {
    setCompareIds([]);
  }

  function selectAllCompareForInput() {
    const ids = runsForSavedInput.map((run) => run.id).slice(0, LAB_COMPARE_MAX_RUNS);
    setCompareIds(ids);
    if (runsForSavedInput.length > LAB_COMPARE_MAX_RUNS) {
      toastSuccess(`Selected ${LAB_COMPARE_MAX_RUNS} runs (compare limit).`);
    }
  }

  function loadSavedInputIntoMessage() {
    if (!savedInput) return;
    setMessage(savedInput.messageText);
  }

  function persistRuns(next) {
    setRuns(saveLabRuns(next));
  }

  async function handleRunMessage() {
    if (message.length > LAB_MESSAGE_MAX_CHARS) {
      toastError(`Message must be at most ${LAB_MESSAGE_MAX_CHARS} characters.`);
      return;
    }
    const option = liveOptions.find((item) => item.id === liveAlgorithmId);
    if (!option) {
      toastError('Select a live algorithm.');
      return;
    }
    if (option.webCryptoAvailable === false) {
      toastError('ChaCha20-Poly1305 is not available in this browser Web Crypto.');
      return;
    }
    setRunningMessage(true);
    try {
      const run = await runLiveMessageLab(liveAlgorithmId, message, option.name);
      const nextRuns = appendLabRun(run);
      persistRuns(nextRuns);
      setSavedInputKey(labMessageInputKey(message));
      toastSuccess(`${option.name}: encrypt+decrypt benchmark saved.`);
    } catch (err) {
      const hint =
        typeof crypto?.subtle === 'undefined'
          ? 'Web Crypto requires HTTPS (or localhost).'
          : err?.message || 'Lab run failed.';
      toastError(hint);
    } finally {
      setRunningMessage(false);
    }
  }

  function handleAddReference() {
    const option = referenceOptions.find((item) => item.id === referenceAlgorithmId);
    if (!option) return;
    try {
      const run = createReferenceMessageRun(referenceAlgorithmId, option.name, message);
      const nextRuns = appendLabRun(run);
      persistRuns(nextRuns);
      setSavedInputKey(labMessageInputKey(message));
      toastSuccess(`Added reference row for ${option.name}.`);
    } catch (err) {
      toastError(err?.message || 'Could not add reference row.');
    }
  }

  function handleDeleteRun(id) {
    persistRuns(runs.filter((run) => run.id !== id));
    setCompareIds((prev) => prev.filter((item) => item !== id));
  }

  function toggleThroughputAlgorithm(id, checked) {
    setThroughputSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleThroughputRun() {
    const option = PAYLOAD_SIZE_OPTIONS.find((item) => item.label === sizeLabel);
    if (!option) return;
    if (throughputSelectedIds.size === 0) {
      toastError('Select at least one algorithm.');
      return;
    }
    setThroughputRunning(true);
    try {
      const results = await runLabComparison(option.bytes, [...throughputSelectedIds]);
      setThroughputRows(results);
    } catch (err) {
      toastError(err?.message || 'Throughput benchmark failed.');
    } finally {
      setThroughputRunning(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Crypto lab"
        description="Benchmark symmetric ciphers on your plaintext in the browser. This is not Vault storage."
      />

      <Alert variant="info" title="What one lab run does" className="mb-6" bodyTone="muted">
        <p className="mb-2 text-sm text-muted-foreground">
          Each live run is a full benchmark operation, not “encrypt only” like Workspace:
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>
            Run the selected primitive on your UTF-8 message (AES: encrypt and decrypt with a fresh key
            and IV; HMAC: sign and verify; RSA-OAEP: wrap and unwrap a 32-byte key; PBKDF2: derive a key
            with the same iteration count as Vault unlock, message size ignored).
          </li>
          <li>Measure median time over multiple samples (fewer for slow rows like RSA and PBKDF2).</li>
          <li>
            Log IV or tag preview, output size, and timing. Plaintext stays visible so you can compare
            algorithms on the same input.
          </li>
        </ol>
        <p className="mt-3 text-sm text-muted-foreground">
          Nothing is sent to the server. There is no separate decrypt button; decryption already ran during the
          benchmark. Use Workspace and Vault to encrypt envelopes for storage.
        </p>
      </Alert>

      <div className="mb-6 grid gap-4 lg:grid-cols-3 lg:items-stretch">
        <Card title="Your message" className="flex h-full min-h-0 flex-col lg:col-span-2">
          <div className="mb-2 flex shrink-0 flex-wrap items-end justify-between gap-2">
            <label htmlFor="lab-message" className="text-xs font-medium text-subtle-foreground">
              Plaintext (UTF-8)
            </label>
            <div
              className="flex flex-wrap gap-2 text-xs"
              aria-live="polite"
              aria-atomic="true"
            >
              <span className="rounded-md border border-border bg-surface px-2 py-1 font-mono text-foreground">
                Chars{' '}
                <span className="text-accent">
                  {message.length.toLocaleString()}
                </span>
                <span className="text-muted-foreground">
                  {' '}
                  / {LAB_MESSAGE_MAX_CHARS.toLocaleString()}
                </span>
              </span>
              <span className="rounded-md border border-border bg-surface px-2 py-1 font-mono text-foreground">
                UTF-8{' '}
                <span className="text-accent">{plaintextByteSize.toLocaleString()}</span>
                <span className="text-muted-foreground"> B</span>
              </span>
            </div>
          </div>
          <div className="min-h-56 flex-1 lg:min-h-0">
            <textarea
              id="lab-message"
              rows={5}
              maxLength={LAB_MESSAGE_MAX_CHARS}
              className="box-border min-h-full w-full resize-y rounded-lg border border-input-border bg-input px-3 py-2 text-sm text-foreground"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
          <p className="mt-2 shrink-0 text-xs text-subtle-foreground">
            Median over {messageSampleRounds.toLocaleString()} samples (
            {timingBatchRepeats.toLocaleString()} operation loop
            {timingBatchRepeats === 1 ? '' : 's'} per sample at this size).
          </p>
        </Card>

        <Card title="Benchmark one algorithm" className="flex h-full flex-col">
          {catalogLoading ? (
            <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
              <Spinner />
              Loading…
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <Select
                id="lab-live-algo"
                label="Live (Web Crypto)"
                labelClassName={labSelectLabelClass}
                value={liveAlgorithmId}
                onChange={setLiveAlgorithmId}
                groups={liveAlgorithmSelectGroups}
                maxMenuHeight={320}
                placeholder="Choose a live algorithm…"
              />
              {selectedLiveOption?.hint ? (
                <p className="text-xs text-muted-foreground">{selectedLiveOption.hint}</p>
              ) : null}
              {liveRunDisabled ? (
                <p className="text-xs text-warning-foreground">
                  Try Chrome or Edge on a current version for live ChaCha benchmarks, or use AES-GCM/AES-CBC here.
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                Runs encrypt, decrypt, measure, then save one log row. Ciphertext is not stored for later
                decrypt in this lab.
              </p>
              <Button
                type="button"
                disabled={runningMessage || !message.trim() || liveRunDisabled}
                onClick={handleRunMessage}
              >
                {runningMessage ? 'Running benchmark…' : 'Run benchmark and save log'}
              </Button>

              <div className="border-t border-border pt-3">
                <Select
                  id="lab-ref-algo"
                  label="Reference (documented timing)"
                  labelClassName={labSelectLabelClass}
                  value={referenceAlgorithmId}
                  onChange={setReferenceAlgorithmId}
                  options={referenceSelectOptions}
                  maxMenuHeight={280}
                />
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  className="mt-2"
                  disabled={!message.trim()}
                  onClick={handleAddReference}
                >
                  Add reference row for message
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="mb-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">Saved lab runs</h2>
          <div className="flex flex-wrap items-center gap-2">
            {runsForSavedInput.length > 0 ? (
              <>
                {compareIds.length > 0 ? (
                  <span className="text-xs text-muted-foreground">
                    {compareIds.length} selected (max {LAB_COMPARE_MAX_RUNS})
                  </span>
                ) : null}
                <Button type="button" variant="ghost" size="sm" onClick={selectAllCompareForInput}>
                  Select all for this input
                </Button>
                {compareIds.length > 0 ? (
                  <Button type="button" variant="ghost" size="sm" onClick={clearCompareSelection}>
                    Clear selection
                  </Button>
                ) : null}
              </>
            ) : null}
            {runs.length > 0 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  clearLabRuns();
                  setRuns([]);
                  setSavedInputKey('');
                  setCompareIds([]);
                }}
              >
                Clear all
              </Button>
            ) : null}
          </div>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Pick a saved plaintext, then compare algorithms benchmarked on that exact input. Each row is encrypt,
          decrypt, and measure (not Vault storage).
        </p>
        {runs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No runs yet. Run a live benchmark (encrypt+decrypt+measure) to start.
          </p>
        ) : (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <Select
                id="lab-saved-input"
                label="Saved plaintext"
                labelClassName={labSelectLabelClass}
                value={savedInputKey}
                onChange={handleSavedInputChange}
                options={savedInputSelectOptions}
                maxMenuHeight={280}
              />
            </div>
            {savedInput ? (
              <Button type="button" variant="secondary" size="sm" onClick={loadSavedInputIntoMessage}>
                Load into message box
              </Button>
            ) : null}
          </div>
        )}
        {runs.length > 0 ? (
          <DataTable minWidth="36rem" maxBodyHeight="16rem" scrollAriaLabel="Runs for selected plaintext">
            <TableHeader sticky>
              <TableRow className="hover:bg-transparent">
                <TableHead>Compare</TableHead>
                <TableHead>Algorithm</TableHead>
                <TableHead>Round-trip time</TableHead>
                <TableHead>CT size</TableHead>
                <TableHead>IV (sample)</TableHead>
                <TableHead>Source</TableHead>
                <TableHead aria-label="Actions" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {runsForSavedInput.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} tone="muted" className="text-center">
                    No runs for this plaintext.
                  </TableCell>
                </TableRow>
              ) : (
                runsForSavedInput.map((run) => (
                  <TableRow key={run.id} interactive={false}>
                    <TableCell>
                      <input
                        type="checkbox"
                        className="accent-primary"
                        aria-label={`Compare ${run.algorithmName}`}
                        checked={compareIds.includes(run.id)}
                        onChange={() => toggleCompareId(run.id)}
                      />
                    </TableCell>
                    <TableCell tone="monoStrong">{run.algorithmName}</TableCell>
                    <TableCell tone="muted">{formatSeconds(run.medianRoundTripSec)}</TableCell>
                    <TableCell tone="muted">
                      {run.ciphertextBytes != null ? `${run.ciphertextBytes} B` : 'N/A'}
                    </TableCell>
                    <TableCell tone="mono" className="max-w-32 text-xs">
                      <Tooltip content={run.ivHex} className="font-mono">
                        {run.ivHex ?? '—'}
                      </Tooltip>
                    </TableCell>
                    <TableCell tone="subtle">{run.source}</TableCell>
                    <TableCell>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteRun(run.id)}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </DataTable>
        ) : null}
      </Card>

      {compareSelection ? (
        <Card title={`Compare ${compareSelection.runs.length} runs`} className="mb-6">
          <p className="mb-4 text-sm text-muted-foreground">
            Plaintext:{' '}
            <Tooltip
              content={compareSelection.savedInput?.messageText ?? compareSelection.runs[0].messageText}
              className="max-w-md font-mono text-foreground"
            >
              {compareSelection.savedInput?.messagePreview ?? compareSelection.runs[0].messagePreview}
            </Tooltip>{' '}
            ({compareSelection.savedInput?.plaintextBytes ?? compareSelection.runs[0].plaintextBytes} B)
          </p>
          {compareSelection.runs.length === 2 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {compareSelection.runs.map((run) => (
                <div
                  key={run.id}
                  className="rounded-lg border border-border bg-surface p-4 text-sm"
                >
                  <p className="font-medium text-foreground">{run.algorithmName}</p>
                  <dl className="mt-3 space-y-2 text-muted-foreground">
                    <div className="flex justify-between gap-2">
                      <dt>Median round-trip</dt>
                      <dd className="text-foreground">{formatSeconds(run.medianRoundTripSec)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Ciphertext size</dt>
                      <dd className="text-foreground">
                        {run.ciphertextBytes != null ? `${run.ciphertextBytes} B` : 'N/A'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>AEAD</dt>
                      <dd className="text-foreground">{formatAead(run.aead)}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle-foreground">IV (hex)</dt>
                      <dd className="mt-1 break-all font-mono text-xs text-foreground">
                        {run.ivHex ?? 'Not measured (reference row)'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-subtle-foreground">Ciphertext preview (hex)</dt>
                      <dd className="mt-1 break-all font-mono text-xs text-foreground">
                        {run.ciphertextPreviewHex ?? 'Not measured (reference row)'}
                      </dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          ) : (
            <DataTable minWidth="36rem" className="mb-4">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Algorithm</TableHead>
                  <TableHead>Round-trip time</TableHead>
                  <TableHead>CT size</TableHead>
                  <TableHead>AEAD</TableHead>
                  <TableHead>IV (sample)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {compareSelection.runs.map((run) => (
                  <TableRow key={run.id} interactive={false}>
                    <TableCell tone="monoStrong">{run.algorithmName}</TableCell>
                    <TableCell tone="muted">{formatSeconds(run.medianRoundTripSec)}</TableCell>
                    <TableCell tone="muted">
                      {run.ciphertextBytes != null ? `${run.ciphertextBytes} B` : 'N/A'}
                    </TableCell>
                    <TableCell tone="muted">{formatAead(run.aead)}</TableCell>
                    <TableCell tone="mono" className="max-w-40 text-xs">
                      <Tooltip content={run.ivHex} className="font-mono">
                        {run.ivHex ?? '—'}
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </DataTable>
          )}
          <LabRunComparisonCharts runs={compareSelection.runs} />
        </Card>
      ) : compareIds.length === 1 ? (
        <p className="mb-6 text-sm text-muted-foreground">
          Select at least one more run on the same plaintext to open the comparison panel.
        </p>
      ) : null}

      <Card title="Throughput mode (advanced)" className="mb-6">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mb-3"
          onClick={() => setThroughputOpen((open) => !open)}
        >
          {throughputOpen ? 'Hide' : 'Show'} fixed-size benchmarks
        </Button>
        {throughputOpen ? (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              Random payload ladder for report-style MB/s tables. Only Web Crypto algorithms that run in
              this browser (same live list as above). Reference ciphers stay in the message lab reference
              dropdown. Separate from saved message runs.
            </p>
            <div className="mb-4 grid gap-4 lg:grid-cols-3">
              <div>
                <Select
                  id="lab-throughput-size"
                  label="Payload size"
                  labelClassName={labSelectLabelClass}
                  value={sizeLabel}
                  onChange={setSizeLabel}
                  options={throughputSizeOptions}
                />
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  className="mt-3"
                  disabled={throughputRunning || throughputSelectedIds.size === 0}
                  onClick={handleThroughputRun}
                >
                  {throughputRunning ? 'Running…' : 'Run throughput comparison'}
                </Button>
              </div>
              <div className="lg:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {throughputLiveOptions.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-surface px-2 py-1 text-xs"
                    >
                      <input
                        type="checkbox"
                        className="accent-primary"
                        checked={throughputSelectedIds.has(item.id)}
                        onChange={(e) => toggleThroughputAlgorithm(item.id, e.target.checked)}
                      />
                      {item.name}
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <DataTable minWidth="32rem" maxBodyHeight="14rem" scrollAriaLabel="Throughput results">
              <TableHeader sticky>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Algorithm</TableHead>
                  <TableHead>Execution time</TableHead>
                  <TableHead>Throughput</TableHead>
                  <TableHead>Source</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {throughputRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} tone="muted" className="text-center">
                      Run throughput comparison to populate results.
                    </TableCell>
                  </TableRow>
                ) : (
                  throughputRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell tone="monoStrong">{row.name}</TableCell>
                      <TableCell tone="muted">{formatSeconds(row.executionTimeSec)}</TableCell>
                      <TableCell tone="muted">{formatMbps(row.throughputMbps)}</TableCell>
                      <TableCell tone="subtle">{row.source}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </DataTable>
            {throughputChart.labels.length > 0 ? (
              <div className="mt-4 rounded-lg border border-border bg-surface p-3">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-subtle-foreground">
                  Live algorithm throughput (execution time)
                </p>
                <LabBarChart
                  labels={throughputChart.labels}
                  values={throughputChart.seconds}
                  datasetLabel="Median round-trip"
                  yAxisTitle="Seconds"
                  formatValue={(seconds) => formatSeconds(seconds)}
                />
              </div>
            ) : null}
          </>
        ) : null}
      </Card>
    </>
  );
}