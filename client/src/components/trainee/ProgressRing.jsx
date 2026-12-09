export function ProgressRing({
  value = 0,
  max = 100,
  size = 56,
  strokeWidth = 5,
  color = 'primary',
  label,
  displayText,
}) {
  const safeMax = max > 0 ? max : 100;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const strokeColor = color === 'success' ? '#16a34a' : '#283987';

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div
        role="progressbar"
        aria-label={label || 'Progress'}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="relative inline-flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E3E8F0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute text-xs font-semibold text-trainee-ink">
          {displayText !== undefined ? displayText : `${pct}%`}
        </span>
      </div>
      {label && <span className="text-xs font-medium text-trainee-muted text-center">{label}</span>}
    </div>
  );
}
