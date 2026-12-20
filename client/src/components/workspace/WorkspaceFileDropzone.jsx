import { useCallback, useId, useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';
import Button from '../common/Button';
import ScrollArea from '../common/ScrollArea';
import { formatVaultByteSize, resolveFileMime } from '../../utils/vaultFile';

/**
 * @typedef {{ name: string, size: number, mimeType: string }} WorkspaceFileMeta
 */

/**
 * @param {{
 *   accept: string,
 *   disabled?: boolean,
 *   files: WorkspaceFileMeta[],
 *   onFilesPick: (files: File[]) => void | Promise<void>,
 *   onClear: () => void,
 *   onRemoveAt?: (index: number) => void,
 * }} props
 */
export default function WorkspaceFileDropzone({
  accept,
  disabled = false,
  files,
  onFilesPick,
  onClear,
  onRemoveAt,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const hasFiles = files.length > 0;

  const pickFiles = useCallback(
    async (list) => {
      if (!list?.length || disabled) return;
      await onFilesPick([...list]);
      if (inputRef.current) inputRef.current.value = '';
    },
    [disabled, onFilesPick],
  );

  function onInputChange(event) {
    const list = event.target.files;
    if (list?.length) pickFiles(list);
  }

  function onDragEnter(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) setDragOver(true);
  }

  function onDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) setDragOver(true);
  }

  function onDragLeave(event) {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget === event.target) setDragOver(false);
  }

  function onDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    setDragOver(false);
    if (disabled) return;
    const list = event.dataTransfer?.files;
    if (list?.length) pickFiles(list);
  }

  const zoneClass = [
    'relative rounded-xl border border-dashed px-4 py-8 text-center transition-colors',
    dragOver ? 'border-primary bg-primary/10' : 'border-border bg-surface',
    disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-primary/40',
  ].join(' ');

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple
        className="sr-only"
        disabled={disabled}
        onChange={onInputChange}
      />
      <div
        className={zoneClass}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (disabled) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-label={hasFiles ? 'Add more files' : 'Drop files here or browse'}
      >
        <Upload className="mx-auto size-8 text-muted-foreground" aria-hidden />
        {hasFiles ? (
          <p className="mt-3 text-sm text-foreground">
            {files.length} file{files.length === 1 ? '' : 's'} queued
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm text-foreground">Drop files here</p>
            <p className="mt-1 text-xs text-muted-foreground">or click to browse (multiple allowed)</p>
          </>
        )}
      </div>

      {hasFiles ? (
        <ScrollArea
          maxHeight="10rem"
          className="rounded-lg border border-border bg-surface p-2"
          ariaLabel="Queued files"
        >
          <ul className="space-y-2 pr-1">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-start gap-2 rounded-md border border-border bg-card px-2 py-1.5 text-left"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs font-medium text-foreground" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatVaultByteSize(file.size)} ·{' '}
                    {file.mimeType || resolveFileMime({ name: file.name, type: '' })}
                  </p>
                </div>
                {onRemoveAt && !disabled ? (
                  <button
                    type="button"
                    className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted-surface hover:text-foreground"
                    aria-label={`Remove ${file.name}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onRemoveAt(index);
                    }}
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </ScrollArea>
      ) : null}

      {hasFiles ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={disabled}
            onClick={(event) => {
              event.stopPropagation();
              inputRef.current?.click();
            }}
          >
            Add files
          </Button>
          <Button type="button" size="sm" variant="ghost" disabled={disabled} onClick={onClear}>
            Clear all
          </Button>
        </div>
      ) : null}
    </div>
  );
}