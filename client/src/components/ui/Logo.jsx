import { Link } from 'react-router';
import { cn } from '@/lib/cn.js';

/**
 * Displays the Capacity Connect brand logo using CSS crop framing over
 * /brand/new-capacity-connect-logo.png without modifying the source asset.
 */
export function Logo({
  variant = 'full',
  height,
  to,
  padded = false,
  className,
  ...rest
}) {
  const variantClass =
    variant === 'mark'
      ? 'logo--mark'
      : variant === 'responsive'
        ? 'logo--responsive'
        : 'logo--full';

  const style = height
    ? { '--logo-h': typeof height === 'number' ? `${height}px` : height }
    : undefined;

  const frame = (
    <span className={cn('logo', variantClass, className)} style={style}>
      <img src="/brand/new-capacity-connect-logo.png" alt="Capacity Connect" decoding="async" />
    </span>
  );

  const content = padded ? (
    <span className="inline-flex items-center rounded-[10px] bg-white p-1.5 shadow-xs">
      {frame}
    </span>
  ) : (
    frame
  );

  if (to) {
    return (
      <Link
        to={to}
        aria-label="Capacity Connect"
        className="inline-flex shrink-0 items-center rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trainee-primary"
        {...rest}
      >
        {content}
      </Link>
    );
  }

  return content;
}
