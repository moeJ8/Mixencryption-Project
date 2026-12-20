import { useCallback, useEffect, useMemo, useState } from 'react';
import Alert from '../components/common/Alert';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import Spinner from '../components/common/Spinner';
import TypeToConfirmModal from '../components/common/TypeToConfirmModal';
import CryptoAccessGate from '../components/crypto/CryptoAccessGate';
import PageHeader from '../components/shared/PageHeader';
import {
  DataTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/common/Table';
import { useAuth } from '../context/AuthContext';
import { useCryptoSession } from '../context/CryptoSessionContext';
import {
  deletePayload,
  getPayload,
  listPayloads,
  recordCryptoEvent,
} from '../services/payloadService';
import VaultBulkDeleteModal from '../components/vault/VaultBulkDeleteModal';
import VaultBulkDecryptModal from '../components/vault/VaultBulkDecryptModal';
import VaultDecryptResultsList from '../components/vault/VaultDecryptResultsList';
import VaultEnvelopeSizeCell from '../components/vault/VaultEnvelopeSizeCell';
import { openEnvelopeWithTamperedCiphertext } from '../utils/crypto/envelope';
import { GENERIC_DECRYPT_MESSAGE } from '../utils/crypto/errors';
import { vaultPipelineShortLabel } from '../utils/crypto/pipelines';
import { vaultTypeLabel } from '../constants/vaultFiles';
import { decryptVaultEnvelopes } from '../utils/vaultBulkDecrypt';
import { toastError, toastSuccess } from '../theme/toast';

function formatWhen(value) {
  try {
    return new Date(value).toLocaleString();
  } catch {
    return '—';
  }
}

function toggleSetMember(prev, id) {
  const next = new Set(prev);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** 1-based row numbers in the current Vault table, in display order. */
function selectedListPositions(items, selectedIdSet) {
  const positions = [];
  items.forEach((row, index) => {
    if (selectedIdSet.has(row.id)) positions.push(index + 1);
  });
  return positions;
}

function vaultDeleteConfirmPhrase(items, selectedIdSet) {
  const count = selectedIdSet.size;
  if (count === 1) {
    const [only] = selectedListPositions(items, selectedIdSet);
    return `delete envelope ${only}`;
  }
  if (items.length > 0 && count === items.length) {
    return 'delete all envelopes';
  }
  return `delete ${count} envelopes`;
}

export default function VaultPage() {
  const { user } = useAuth();
  const { privateKey, isLocalCryptoReady } = useCryptoSession();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkResults, setBulkResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteProgressOpen, setDeleteProgressOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteProgress, setDeleteProgress] = useState({
    percent: 0,
    completed: 0,
    total: 0,
    currentFileName: '',
  });
  const [tamperMessage, setTamperMessage] = useState('');
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({
    percent: 0,
    completed: 0,
    total: 0,
    fileName: '',
    bytesDecryptedTotal: 0,
    elapsedMs: 0,
  });

  const selectedList = useMemo(() => [...selectedIds], [selectedIds]);
  const selectedRows = useMemo(
    () => items.filter((row) => selectedIds.has(row.id)),
    [items, selectedIds],
  );
  const deleteListPositions = useMemo(
    () => selectedListPositions(items, selectedIds),
    [items, selectedIds],
  );
  const deleteConfirmPhrase = useMemo(
    () => vaultDeleteConfirmPhrase(items, selectedIds),
    [items, selectedIds],
  );
  const allSelected = items.length > 0 && items.every((row) => selectedIds.has(row.id));
  const someSelected = selectedIds.size > 0;

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listPayloads();
      setItems(rows);
    } catch (err) {
      toastError(err.response?.data?.message || 'Could not load vault.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLocalCryptoReady) {
      loadList();
    }
  }, [isLocalCryptoReady, loadList]);

  useEffect(() => {
    setSelectedIds((prev) => {
      const ids = new Set(items.map((row) => row.id));
      const next = new Set();
      for (const id of prev) {
        if (ids.has(id)) next.add(id);
      }
      return next;
    });
  }, [items]);

  function aadForEnvelope(envelope) {
    return {
      ownerId: user.id,
      fileName: envelope.metadata.fileName,
      originalSize: envelope.metadata.originalSize,
    };
  }

  async function handleBulkDecrypt() {
    if (!privateKey || selectedList.length === 0) return;

    setBulkResults([]);
    setTamperMessage('');
    setBulkModalOpen(true);
    setBulkRunning(true);
    setBulkProgress({
      percent: 0,
      completed: 0,
      total: selectedList.length,
      fileName: '',
      bytesDecryptedTotal: 0,
      elapsedMs: 0,
    });

    try {
      const outcomes = await decryptVaultEnvelopes(selectedList, {
        privateKey,
        ownerId: user.id,
        getPayload,
        recordCryptoEvent,
        onProgress: (info) => {
          setBulkProgress({
            percent: info.percent,
            completed: info.completed,
            total: info.total,
            fileName: info.fileName,
            bytesDecryptedTotal: info.bytesDecryptedTotal,
            elapsedMs: info.elapsedMs,
          });
        },
      });
      setBulkResults(outcomes);
      const okCount = outcomes.filter((item) => item.status === 'ok').length;
      if (okCount === outcomes.length) {
        toastSuccess(
          okCount === 1 ? 'Decrypted in browser.' : `Decrypted ${okCount} envelopes in browser.`,
        );
      } else if (okCount > 0) {
        toastSuccess(`Decrypted ${okCount} of ${outcomes.length} envelopes.`);
      } else {
        toastError('None of the selected envelopes could be decrypted.');
      }
    } catch (err) {
      toastError(err?.message || 'Bulk decrypt failed.');
    } finally {
      setBulkRunning(false);
    }
  }

  function closeBulkModal() {
    setBulkModalOpen(false);
  }

  async function handleTamperDemo() {
    if (selectedIds.size !== 1 || !privateKey) return;
    const [onlyId] = selectedList;
    setBusy(true);
    setBulkResults([]);
    setTamperMessage('');
    try {
      const envelope = await getPayload(onlyId);
      await openEnvelopeWithTamperedCiphertext(
        envelope,
        privateKey,
        aadForEnvelope(envelope),
      );
      setTamperMessage('Unexpected success.');
    } catch {
      setTamperMessage(GENERIC_DECRYPT_MESSAGE);
      await recordCryptoEvent('TAMPER_DETECTED', 'FAILURE', `payloadId=${onlyId}`);
    } finally {
      setBusy(false);
    }
  }

  function openDeleteModal() {
    if (selectedList.length === 0) return;
    setDeleteModalOpen(true);
  }

  async function handleConfirmDelete() {
    if (selectedList.length === 0) return;

    const idsToDelete = [...selectedList];
    const total = idsToDelete.length;
    const nameById = new Map(items.map((row) => [row.id, row.metadata.fileName]));

    setDeleteModalOpen(false);
    setDeleteProgressOpen(true);
    setDeleteProgress({ percent: 0, completed: 0, total, currentFileName: '' });
    setDeleting(true);

    try {
      for (let index = 0; index < total; index += 1) {
        const id = idsToDelete[index];
        const currentFileName = nameById.get(id) || '';
        setDeleteProgress({
          percent: total > 0 ? Math.round((index / total) * 100) : 0,
          completed: index,
          total,
          currentFileName,
        });
        await deletePayload(id);
        setDeleteProgress({
          percent: total > 0 ? Math.round(((index + 1) / total) * 100) : 100,
          completed: index + 1,
          total,
          currentFileName,
        });
      }
      toastSuccess(
        total === 1 ? 'Envelope deleted.' : `Deleted ${total} envelopes.`,
      );
      setSelectedIds(new Set());
      setBulkResults([]);
      setTamperMessage('');
      await loadList();
    } catch (err) {
      toastError(err.response?.data?.message || 'Delete failed.');
      setDeleteProgressOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  function closeDeleteProgress() {
    setDeleteProgressOpen(false);
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((row) => row.id)));
    }
    setBulkResults([]);
    setTamperMessage('');
  }

  function toggleRow(id) {
    setSelectedIds((prev) => toggleSetMember(prev, id));
    setTamperMessage('');
  }

  return (
    <>
      <PageHeader
        title="Vault"
        description="Your encrypted envelopes. Select one or more items, decrypt in the browser, then preview and download each result."
      />
      <CryptoAccessGate>
        <VaultBulkDeleteModal
          open={deleteProgressOpen}
          running={deleting}
          percent={deleteProgress.percent}
          completed={deleteProgress.completed}
          total={deleteProgress.total}
          currentFileName={deleteProgress.currentFileName}
          onClose={closeDeleteProgress}
        />
        <TypeToConfirmModal
          open={deleteModalOpen}
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
          loading={false}
          title={
            selectedRows.length === 1
              ? `Delete envelope #${deleteListPositions[0]}?`
              : selectedRows.length === items.length && items.length > 0
                ? `Delete all ${selectedRows.length} envelopes?`
                : `Delete ${selectedRows.length} envelopes?`
          }
          confirmPhrase={deleteConfirmPhrase}
          confirmLabel={selectedRows.length === 1 ? 'Delete envelope' : 'Delete envelopes'}
        >
          {selectedRows.length === 1 ? (
            <p>
              This permanently removes list item{' '}
              <span className="font-semibold">#{deleteListPositions[0]}</span> (
              <span className="font-mono text-sm">{selectedRows[0].metadata.fileName}</span>) from the
              server. Ciphertext and metadata are deleted. This cannot be undone.
            </p>
          ) : (
            <div className="space-y-2">
              <p>
                This permanently removes{' '}
                <span className="font-semibold">{selectedRows.length} encrypted envelopes</span> from
                the server. This cannot be undone.
              </p>
              <ul className="list-inside list-disc text-sm">
                {items
                  .map((row, index) => ({ row, listNum: index + 1 }))
                  .filter(({ row }) => selectedIds.has(row.id))
                  .slice(0, 8)
                  .map(({ row, listNum }) => (
                    <li key={row.id} className="font-mono text-xs">
                      #{listNum} {row.metadata.fileName}
                    </li>
                  ))}
                {selectedRows.length > 8 ? (
                  <li className="text-subtle-foreground">and {selectedRows.length - 8} more…</li>
                ) : null}
              </ul>
            </div>
          )}
        </TypeToConfirmModal>
        <VaultBulkDecryptModal
          open={bulkModalOpen}
          running={bulkRunning}
          percent={bulkProgress.percent}
          completed={bulkProgress.completed}
          total={bulkProgress.total}
          currentFileName={bulkProgress.fileName}
          bytesDecryptedTotal={bulkProgress.bytesDecryptedTotal}
          elapsedMs={bulkProgress.elapsedMs}
          onClose={closeBulkModal}
        />
        <Card title="Envelopes">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-muted-foreground">
              <Spinner />
              <span className="text-sm">Loading…</span>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-12 text-center">
              <p className="text-sm text-muted-foreground">No envelopes yet.</p>
              <p className="mt-1 text-xs text-subtle-foreground">
                Encrypted items from Workspace will appear here.
              </p>
            </div>
          ) : (
            <DataTable minWidth="48rem" maxBodyHeight="16rem" scrollAriaLabel="Vault envelopes">
              <TableHeader sticky>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-10">
                    <input
                      type="checkbox"
                      className="accent-primary"
                      aria-label={allSelected ? 'Deselect all envelopes' : 'Select all envelopes'}
                      checked={allSelected}
                      onChange={toggleAll}
                    />
                  </TableHead>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Pipeline</TableHead>
                  <TableHead className="min-w-36">Size</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((row, rowIndex) => {
                  const selected = selectedIds.has(row.id);
                  const listNumber = rowIndex + 1;
                  return (
                    <TableRow
                      key={row.id}
                      interactive
                      className={selected ? 'bg-surface' : ''}
                      onClick={() => toggleRow(row.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleRow(row.id);
                        }
                      }}
                    >
                      <TableCell>
                        <input
                          type="checkbox"
                          className="accent-primary"
                          aria-label={`Select ${row.metadata.fileName}`}
                          checked={selected}
                          onClick={(e) => e.stopPropagation()}
                          onChange={() => toggleRow(row.id)}
                        />
                      </TableCell>
                      <TableCell tone="muted" className="tabular-nums">
                        {listNumber}
                      </TableCell>
                      <TableCell tone="monoStrong">{row.metadata.fileName}</TableCell>
                      <TableCell tone="muted">{vaultTypeLabel(row.metadata.mimeType)}</TableCell>
                      <TableCell tone="muted">{vaultPipelineShortLabel(row.pipeline)}</TableCell>
                      <TableCell>
                        <VaultEnvelopeSizeCell metadata={row.metadata} />
                      </TableCell>
                      <TableCell tone="subtle">{formatWhen(row.createdAt)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </DataTable>
          )}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button
              type="button"
              variant="secondary"
              disabled={!someSelected || busy || bulkRunning}
              onClick={handleBulkDecrypt}
            >
              {bulkRunning
                ? 'Decrypting…'
                : `Decrypt selected${someSelected ? ` (${selectedIds.size})` : ''}`}
            </Button>
            <Button
              type="button"
              variant="secondary"
              disabled={selectedIds.size !== 1 || busy || bulkRunning}
              onClick={handleTamperDemo}
            >
              Bit-flip tamper demo
            </Button>
            <Button
              type="button"
              variant="ghost"
              disabled={!someSelected || busy || bulkRunning || deleting}
              onClick={openDeleteModal}
            >
              Delete selected
            </Button>
            {someSelected ? (
              <span className="text-xs text-muted-foreground">{selectedIds.size} selected</span>
            ) : null}
          </div>
          <aside className="mt-3 rounded-lg border border-border bg-surface p-3 text-sm leading-relaxed text-muted-foreground">
            <p className="text-xs font-medium uppercase tracking-wide text-subtle-foreground">
              note: bit-flip demo
            </p>
            <p className="mt-2">
              Your saved file is still intact on the server. This button only changes one tiny piece of the
              encrypted copy in your browser (like scratching a single letter on a sealed package), then
              tries to open it.
            </p>
            <p className="mt-2">
              AES-GCM includes a seal (authentication tag). If anything in the ciphertext was altered, decrypt
              refuses and you see &ldquo;Decryption failed.&rdquo; That failure is the point: tampering is
              caught instead of showing garbage or the wrong message. Use{' '}
              <span className="font-medium text-foreground">Decrypt selected</span> to read the real envelope.
            </p>
          </aside>
          <VaultDecryptResultsList results={bulkResults} onClear={() => setBulkResults([])} />
          {tamperMessage ? (
            <Alert variant="failure" title="Tamper check" className="mt-4">
              {tamperMessage}
            </Alert>
          ) : null}
        </Card>
      </CryptoAccessGate>
    </>
  );
}