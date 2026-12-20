import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { dropdownMenuPositionClass, useDropdownFlip } from '../../hooks/useDropdownFlip';
import { useAnimatedOpen } from '../../hooks/useAnimatedOpen';
import AnimatedDropdown from '../shared/AnimatedDropdown';
import Label from './Label';
import ScrollArea from './ScrollArea';

const triggerBase =
  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border bg-input px-3 text-left text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/50 disabled:cursor-not-allowed disabled:opacity-50';

const sizeClasses = {
  sm: 'h-8 text-xs',
  md: 'h-9 text-sm',
  lg: 'min-h-9 py-2 text-sm',
};

const ITEM_HEIGHT = {
  sm: 32,
  md: 36,
  lg: 36,
};

const GROUP_HEADER_HEIGHT = 28;

/**
 * @typedef {object} SelectOption
 * @property {string} value
 * @property {string} label
 * @property {boolean} [disabled]
 * @property {string} [title] Native title on the menu row (full text for truncated labels).
 */

/**
 * @typedef {object} SelectOptionGroup
 * @property {string} label
 * @property {SelectOption[]} options
 */

function flattenOptions(options, groups) {
  if (groups?.length) {
    return groups.flatMap((group) => group.options);
  }
  return options;
}

function optionButtonClass(isSelected, disabled) {
  return `flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
    isSelected ? 'bg-surface text-accent' : 'text-foreground hover:bg-surface hover:text-accent'
  } ${disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'}`;
}

/**
 * Compact themed select (custom listbox, not native &lt;select&gt;).
 *
 * @param {object} props
 * @param {string} [props.id]
 * @param {string} [props.label]
 * @param {boolean} [props.required]
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {SelectOption[]} [props.options]
 * @param {SelectOptionGroup[]} [props.groups]
 * @param {string} [props.placeholder]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.invalid]
 * @param {'sm' | 'md' | 'lg'} [props.size]
 * @param {string} [props.className]
 * @param {number} [props.maxMenuHeight]
 * @param {string} [props.labelClassName] Override default Label styles (e.g. compact lab labels).
 */
export default function Select({
  id: idProp,
  label,
  labelClassName = '',
  required,
  value,
  onChange,
  options = [],
  groups = null,
  placeholder = 'Select…',
  disabled = false,
  invalid = false,
  size = 'md',
  className = '',
  maxMenuHeight = 240,
}) {
  const generatedId = useId();
  const id = idProp || generatedId;
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [open, setOpen] = useState(false);
  const flyout = useAnimatedOpen(open);

  const flatOptions = useMemo(() => flattenOptions(options, groups), [options, groups]);
  const itemHeight = ITEM_HEIGHT[size] || ITEM_HEIGHT.md;
  const groupCount = groups?.length ?? 0;
  const estimatedMenuHeight = Math.min(
    maxMenuHeight,
    flatOptions.length * itemHeight + groupCount * GROUP_HEADER_HEIGHT + 8,
  );

  const { openUpward, shouldPortal, portalStyle, isPositioned } = useDropdownFlip(triggerRef, open, {
    menuRef,
    optionCount: flatOptions.length || 1,
    itemHeight,
    maxMenuHeight: estimatedMenuHeight,
    portalMenu: true,
  });

  const selected = flatOptions.find((option) => option.value === value);
  const listboxId = `${id}-listbox`;

  useEffect(() => {
    if (!open) return undefined;

    function onDocumentClick(event) {
      const inTrigger = rootRef.current?.contains(event.target);
      const inMenu = menuRef.current?.contains(event.target);
      if (!inTrigger && !inMenu) {
        setOpen(false);
      }
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', onDocumentClick, true);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocumentClick, true);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function renderOption(option) {
    const isSelected = option.value === value;
    return (
      <button
        key={option.value}
        type="button"
        role="option"
        aria-selected={isSelected}
        title={option.title}
        disabled={option.disabled}
        onClick={() => {
          if (option.disabled) return;
          onChange(option.value);
          setOpen(false);
        }}
        className={optionButtonClass(isSelected, option.disabled)}
      >
        <span className="min-w-0 truncate">{option.label}</span>
        {isSelected ? <Check className="size-3.5 shrink-0 text-accent" aria-hidden /> : null}
      </button>
    );
  }

  const menuBody = groups?.length ? (
    <div className="py-0.5">
      {groups.map((group, index) => (
        <div
          key={group.label}
          className={index > 0 ? 'mt-1 border-t border-border pt-1' : ''}
          role="presentation"
        >
          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-subtle-foreground">
            {group.label}
          </p>
          {group.options.map((option) => renderOption(option))}
        </div>
      ))}
    </div>
  ) : (
    <div className="py-0.5">{options.map((option) => renderOption(option))}</div>
  );

  const menuShellClass = `overflow-hidden rounded-lg border border-border bg-card shadow-flyout ${
    shouldPortal ? '' : `absolute left-0 right-0 z-50 ${dropdownMenuPositionClass(openUpward)}`
  }`;

  const menuNode =
    flyout.shouldRender && isPositioned ? (
      <AnimatedDropdown
        ref={menuRef}
        shouldRender
        isShown={flyout.isShown}
        id={listboxId}
        role="listbox"
        aria-labelledby={id}
        className={menuShellClass}
        style={shouldPortal ? portalStyle : undefined}
      >
        <ScrollArea maxHeight={maxMenuHeight} ariaLabel="Options">
          {menuBody}
        </ScrollArea>
      </AnimatedDropdown>
    ) : null;

  return (
    <div
      className={`relative ${className} ${open && !shouldPortal ? 'z-50' : ''}`}
      ref={rootRef}
      {...(open && !shouldPortal ? { 'data-dropdown-open': '' } : {})}
    >
      {label ? (
        labelClassName ? (
          <label htmlFor={id} className={labelClassName}>
            {label}
            {required ? <span className="text-subtle-foreground"> (required)</span> : null}
          </label>
        ) : (
          <Label htmlFor={id} required={required}>
            {label}
          </Label>
        )
      ) : null}

      <div ref={triggerRef}>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-invalid={invalid ? 'true' : undefined}
          className={`${triggerBase} ${sizeClasses[size] || sizeClasses.md} ${
            invalid ? 'border-danger focus-visible:ring-danger/40' : 'border-input-border'
          } ${open ? 'border-primary/50 ring-2 ring-focus/40' : 'hover:border-border'}`}
          onClick={() => setOpen((current) => !current)}
        >
          <span className={`min-w-0 truncate ${selected ? 'text-foreground' : 'text-muted-foreground'}`}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronDown
            className={`size-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden
          />
        </button>
      </div>

      {shouldPortal && menuNode ? createPortal(menuNode, document.body) : menuNode}
    </div>
  );
}