import { createPortal } from 'react-dom';
import { useId, useRef, useState } from 'react';

/**
 * Hover/focus tooltip for truncated values (renders in a portal so table scroll does not clip it).
 *
 * @param {object} props
 * @param {string | null | undefined} props.content Full value shown in the tooltip.
 * @param {import('react').ReactNode} [props.children] Visible trigger text (defaults to content).
 * @param {string} [props.className] Classes on the trigger (truncate-friendly).
 */
export default function Tooltip({ content, children, className = '' }) {
  const tooltipId = useId();
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  if (content == null || content === '') {
    return <span className={className}>{children}</span>;
  }

  function updatePosition() {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPosition({
      top: rect.bottom + 6,
      left: Math.min(rect.left, window.innerWidth - 320),
    });
  }

  function show() {
    updatePosition();
    setOpen(true);
  }

  function hide() {
    setOpen(false);
  }

  const triggerLabel = children ?? content;

  return (
    <>
      <span
        ref={triggerRef}
        className={`inline-block max-w-full min-w-0 cursor-default truncate ${className}`}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        tabIndex={0}
        aria-describedby={open ? tooltipId : undefined}
      >
        {triggerLabel}
      </span>
      {open
        ? createPortal(
            <div
              id={tooltipId}
              role="tooltip"
              style={{ top: position.top, left: position.left }}
              className="pointer-events-none fixed z-100 max-w-xs break-all rounded-md border border-border bg-card px-2 py-1.5 font-mono text-xs text-foreground shadow-flyout sm:max-w-sm"
            >
              {content}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}