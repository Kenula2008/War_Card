/** Two crossed cards: the WAR mark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="logo-back" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9d82ff" />
          <stop offset="1" stopColor="#4b2fd6" />
        </linearGradient>
        <linearGradient id="logo-front" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe2a0" />
          <stop offset="1" stopColor="#ffb938" />
        </linearGradient>
      </defs>
      <rect
        x="6"
        y="7"
        width="17"
        height="24"
        rx="3.5"
        transform="rotate(-14 14.5 19)"
        fill="url(#logo-back)"
      />
      <rect
        x="17"
        y="8"
        width="17"
        height="24"
        rx="3.5"
        transform="rotate(12 25.5 20)"
        fill="url(#logo-front)"
      />
      <path
        d="M25.6 14.8c-.3.3-4.3 3.4-5 5.4-.6 1.7.6 3.3 2.3 3.3 1 0 1.8-.5 2.3-1.2-.2 1.3-.7 2.3-1.7 3h4.4c-1-.7-1.5-1.7-1.7-3 .5.7 1.3 1.2 2.3 1.2 1.7 0 2.9-1.6 2.3-3.3-.7-2-4.7-5.1-5-5.4Z"
        fill="#1b1406"
        transform="rotate(12 25.5 20)"
      />
    </svg>
  );
}
