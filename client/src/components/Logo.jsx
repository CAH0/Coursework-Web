export default function Logo({ variant = 'dark' }) {
  const light = variant === 'light';
  const square = light ? '#ffffff' : '#1e293b';
  const line = light ? '#1e293b' : '#ffffff';

  return (
    <span className={`logo${light ? ' logo--light' : ''}`}>
      <svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
        <rect width="36" height="36" rx="10" fill={square} />
        <path
          d="M9 23h18M11 23l2.3-6c.6-1.6 2-2.7 3.7-2.8l6.9-.5c1.7-.1 3.2.8 4 2.2L29 23"
          fill="none"
          stroke={line}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M17 13.6v5M22 13.3v4.9"
          fill="none"
          stroke={line}
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.7"
        />
        <circle cx="14.5" cy="25.5" r="2.3" fill={square} stroke={line} strokeWidth="1.4" />
        <circle cx="24.5" cy="25.5" r="2.3" fill={square} stroke={line} strokeWidth="1.4" />
        <circle cx="14.5" cy="25.5" r="0.9" fill="#3b82f6" />
        <circle cx="24.5" cy="25.5" r="0.9" fill="#3b82f6" />
      </svg>
      <span className="logo__wordmark">Автопаспорт</span>
    </span>
  );
}
