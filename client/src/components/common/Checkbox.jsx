import { Check } from 'lucide-react';

/**
 * @param {{
 *   id?: string,
 *   checked: boolean,
 *   onChange: (checked: boolean) => void,
 *   disabled?: boolean,
 *   className?: string,
 *   'aria-label'?: string,
 *   'aria-describedby'?: string,
 * }} props
 */
export default function Checkbox({
  id,
  checked,
  onChange,
  disabled = false,
  className = '',
  'aria-label': ariaLabel,
  'aria-describedby': ariaDescribedBy,
}) {
  return (
    <span className={`relative inline-flex shrink-0 ${className}`.trim()}>
      <input
        id={id}
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span
        className="flex size-5 items-center justify-center rounded-md border border-input-border bg-input shadow-sm transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-focus peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-checked:border-primary peer-checked:bg-primary"
        aria-hidden
      >
        <Check
          className={`size-3.5 stroke-[2.5] text-primary-foreground transition-opacity ${
            checked ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden
        />
      </span>
    </span>
  );
}

/**
 * @param {{
 *   id?: string,
 *   checked: boolean,
 *   onChange: (checked: boolean) => void,
 *   disabled?: boolean,
 *   label: string,
 *   description?: string,
 *   className?: string,
 * }} props
 */
export function CheckboxField({
  id,
  checked,
  onChange,
  disabled = false,
  label,
  description,
  className = '',
}) {
  const descriptionId = description && id ? `${id}-description` : undefined;

  return (
    <label
      className={`flex items-start gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
      } ${className}`.trim()}
    >
      <Checkbox
        id={id}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="mt-0.5"
        aria-describedby={descriptionId}
      />
      <span className="min-w-0 text-sm text-foreground">
        <span className="font-medium">{label}</span>
        {description ? (
          <span id={descriptionId} className="mt-0.5 block text-xs font-normal text-muted-foreground">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}