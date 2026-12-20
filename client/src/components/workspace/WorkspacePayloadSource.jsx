import { useCallback, useEffect, useMemo, useState } from 'react';
import Button from '../common/Button';
import {
  MAX_VAULT_PLAINTEXT_BYTES,
  MAX_WORKSPACE_BULK_FILES,
  WORKSPACE_FILE_CATEGORIES,
  WORKSPACE_INPUT_MODES,
} from '../../constants/vaultFiles';
import {
  formatVaultByteSize,
  readFileAsUint8Array,
  validateWorkspaceFile,
} from '../../utils/vaultFile';
import { toastError } from '../../theme/toast';
import {
  isWorkspaceFileNameTaken,
  normalizeWorkspaceFileName,
  workspaceFileNameConflicts,
} from '../../utils/workspaceFileName';
import WorkspaceAllowedFormatsModal from './WorkspaceAllowedFormatsModal';
import WorkspaceFileDropzone from './WorkspaceFileDropzone';

const labelClass = 'mb-1 block text-xs font-medium text-subtle-foreground';

/**
 * @typedef {{ kind: 'text', text: string, fileName: string, mimeType: 'text/plain' }}
 * @typedef {{ kind: 'file', bytes: Uint8Array, fileName: string, mimeType: string }}
 * @typedef {{ kind: 'files', items: { bytes: Uint8Array, fileName: string, mimeType: string }[] }}
 * @typedef {WorkspaceTextPayload | WorkspaceFilePayload | WorkspaceFilesPayload} WorkspacePayload
 */

/** @typedef {{ name: string, size: number, mimeType: string, bytes: Uint8Array }} WorkspaceFileItem */

function buildTextPayload(text, fileName) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const name = (fileName || '').trim() || 'note.txt';
  return { kind: 'text', text: trimmed, fileName: name, mimeType: 'text/plain' };
}

function mergeFileItems(prev, incoming) {
  const byName = new Map(prev.map((item) => [item.name, item]));
  for (const item of incoming) {
    byName.set(item.name, item);
  }
  return [...byName.values()];
}

/**
 * @param {{
 *   takenFileNames?: Set<string>,
 *   disabled?: boolean,
 *   onPayloadChange: (payload: WorkspacePayload | null) => void,
 * }} props
 */
export default function WorkspacePayloadSource({ takenFileNames, disabled = false, onPayloadChange }) {
  const [mode, setMode] = useState('text');
  const [fileCategory, setFileCategory] = useState('all');
  const [formatsOpen, setFormatsOpen] = useState(false);
  const [plaintext, setPlaintext] = useState('');
  const [fileName, setFileName] = useState('note.txt');
  const [fileItems, setFileItems] = useState(/** @type {WorkspaceFileItem[]} */ ([]));

  const category = useMemo(
    () => WORKSPACE_FILE_CATEGORIES.find((item) => item.id === fileCategory) ?? WORKSPACE_FILE_CATEGORIES[0],
    [fileCategory],
  );

  const singleFileItem = fileItems.length === 1 ? fileItems[0] : null;

  const resolvedFileName =
    mode === 'file' && singleFileItem
      ? normalizeWorkspaceFileName(fileName) || singleFileItem.name
      : normalizeWorkspaceFileName(fileName) || 'note.txt';

  const fileNameConflicts = useMemo(() => {
    const taken = takenFileNames ?? [];
    if (mode === 'text') {
      const name = normalizeWorkspaceFileName(fileName) || 'note.txt';
      return isWorkspaceFileNameTaken(name, taken) ? [name] : [];
    }
    if (fileItems.length === 0) return [];
    const names =
      fileItems.length === 1 ? [resolvedFileName] : fileItems.map((item) => item.name);
    return workspaceFileNameConflicts(names, taken);
  }, [mode, fileItems, resolvedFileName, fileName, takenFileNames]);

  const fileNameTaken = fileNameConflicts.length > 0;

  const emitPayload = useCallback(
    (nextMode, text, name, items, nameTaken) => {
      if (nameTaken) {
        onPayloadChange(null);
        return;
      }
      if (nextMode === 'text') {
        onPayloadChange(buildTextPayload(text, name));
        return;
      }
      if (items.length === 0) {
        onPayloadChange(null);
        return;
      }
      if (items.length === 1) {
        const item = items[0];
        onPayloadChange({
          kind: 'file',
          bytes: item.bytes,
          fileName: normalizeWorkspaceFileName(name) || item.name,
          mimeType: item.mimeType,
        });
        return;
      }
      onPayloadChange({
        kind: 'files',
        items: items.map((item) => ({
          bytes: item.bytes,
          fileName: item.name,
          mimeType: item.mimeType,
        })),
      });
    },
    [onPayloadChange],
  );

  useEffect(() => {
    if (mode === 'text') {
      emitPayload('text', plaintext, fileName, [], fileNameTaken);
    } else {
      emitPayload('file', '', fileName, fileItems, fileNameTaken);
    }
  }, [mode, plaintext, fileName, fileItems, fileNameTaken, emitPayload]);

  function switchMode(next) {
    if (next === mode) return;
    setMode(next);
    if (next === 'text') {
      setFileItems([]);
      setFileCategory('all');
    } else {
      setPlaintext('');
    }
  }

  const processFiles = useCallback(
    async (files) => {
      const incoming = [];
      for (const file of files) {
        try {
          const mimeType = validateWorkspaceFile(file, fileCategory);
          const bytes = await readFileAsUint8Array(file);
          incoming.push({ name: file.name, size: file.size, mimeType, bytes });
        } catch (err) {
          toastError(
            files.length === 1
              ? err?.message || 'Could not use that file.'
              : `${file.name}: ${err?.message || 'skipped'}`,
          );
        }
      }
      if (!incoming.length) return;

      setFileItems((prev) => {
        const merged = mergeFileItems(prev, incoming);
        if (merged.length > MAX_WORKSPACE_BULK_FILES) {
          toastError(`You can queue at most ${MAX_WORKSPACE_BULK_FILES} files per batch.`);
          return merged.slice(0, MAX_WORKSPACE_BULK_FILES);
        }
        return merged;
      });
      if (incoming.length === 1) {
        setFileName(incoming[0].name);
      }
    },
    [fileCategory],
  );

  function clearFiles() {
    setFileItems([]);
  }

  function removeFileAt(index) {
    setFileItems((prev) => prev.filter((_, i) => i !== index));
  }

  function onCategoryChange(nextId) {
    setFileCategory(nextId);
    if (fileItems.length) clearFiles();
  }

  const dropzoneMetas = useMemo(
    () => fileItems.map(({ name, size, mimeType }) => ({ name, size, mimeType })),
    [fileItems],
  );

  const showFileNameField = mode === 'text' || (mode === 'file' && fileItems.length <= 1);

  return (
    <div className="flex flex-col gap-3">
      <WorkspaceAllowedFormatsModal open={formatsOpen} onClose={() => setFormatsOpen(false)} />

      <div>
        <p className={labelClass}>Input type</p>
        <div className="flex flex-wrap gap-2">
          {WORKSPACE_INPUT_MODES.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={mode === item.id ? 'primary' : 'secondary'}
              disabled={disabled}
              onClick={() => switchMode(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {WORKSPACE_INPUT_MODES.find((item) => item.id === mode)?.description}
        </p>
      </div>

      {showFileNameField ? (
        <>
          <label className={labelClass} htmlFor="ws-filename">
            File name (metadata)
          </label>
          <input
            id="ws-filename"
            type="text"
            value={fileName}
            disabled={disabled}
            onChange={(e) => setFileName(e.target.value)}
            aria-invalid={fileNameTaken || undefined}
            aria-describedby={fileNameTaken ? 'ws-filename-error' : undefined}
            className={`w-full rounded-lg border bg-input px-3 py-2 text-sm text-foreground ${
              fileNameTaken ? 'border-danger' : 'border-input-border'
            }`}
          />
          {fileNameTaken ? (
            <p id="ws-filename-error" className="text-xs text-danger">
              Name conflict: {fileNameConflicts.join(', ')}. Pick unique names or remove duplicates.
            </p>
          ) : (
            <p className="text-xs text-subtle-foreground">Each Vault item needs a unique file name.</p>
          )}
        </>
      ) : (
        <p className="text-xs text-subtle-foreground">
          Bulk upload uses each file&apos;s original name in Vault metadata. Names must be unique in your Vault
          and in this queue.
          {fileNameTaken ? (
            <span className="mt-1 block text-danger">Conflict: {fileNameConflicts.join(', ')}</span>
          ) : null}
        </p>
      )}

      {mode === 'text' ? (
        <textarea
          id="ws-plaintext"
          rows={8}
          value={plaintext}
          disabled={disabled}
          onChange={(e) => setPlaintext(e.target.value)}
          aria-label="Plaintext to encrypt"
          placeholder="Enter a message to encrypt locally…"
          className="w-full resize-y rounded-lg border border-input-border bg-input px-3 py-2 text-sm text-foreground"
        />
      ) : (
        <div className="space-y-3">
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className={labelClass}>File category</p>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={disabled}
                onClick={() => setFormatsOpen(true)}
              >
                Allowed formats
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {WORKSPACE_FILE_CATEGORIES.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={fileCategory === item.id ? 'secondary' : 'ghost'}
                  className={fileCategory === item.id ? 'border-primary/50' : ''}
                  disabled={disabled}
                  onClick={() => onCategoryChange(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <WorkspaceFileDropzone
            accept={category.accept}
            disabled={disabled}
            files={dropzoneMetas}
            onFilesPick={processFiles}
            onClear={clearFiles}
            onRemoveAt={removeFileAt}
          />

          <p className="text-xs text-subtle-foreground">
            Max {formatVaultByteSize(MAX_VAULT_PLAINTEXT_BYTES)} per file, up to {MAX_WORKSPACE_BULK_FILES}{' '}
            files per run. Encrypt processes the queue one file at a time.
          </p>
        </div>
      )}
    </div>
  );
}