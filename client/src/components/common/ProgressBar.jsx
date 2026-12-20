/**
 * @param {{
 *   value: number,
 *   max?: number,
 *   label?: string,
 *   className?: string,
 *   striped?: boolean,
 *   animated?: boolean,
 * }} props
 */
export default function ProgressBar({
  value,
  max = 100,
  label,
  className = '',
  striped = false,
  animated = false,
}) {
  const clamped = Math.min(max, Math.max(0, value));
  const percent = max > 0 ? Math.round((clamped / max) * 100) : 0;

  const fillClass = [
    'progress-bar-fill h-full min-w-0 rounded-full transition-[width] duration-200 ease-out',
    striped ? 'progress-bar-fill-striped' : 'bg-primary',
    animated && striped ? 'progress-bar-fill-animated' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={className}>
      <div
        className="progress-bar-track h-3 w-full overflow-hidden rounded-full border border-border bg-surface"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-label={label || 'Progress'}
      >
        <div className={fillClass} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}