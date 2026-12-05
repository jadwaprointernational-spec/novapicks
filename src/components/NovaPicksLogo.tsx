interface NovaPicksLogoProps {
  className?: string;
}

export function NovaPicksLogo({ className = 'w-9 h-9' }: NovaPicksLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="#070E22"
        stroke="#D4AF37"
        strokeOpacity="0.55"
        strokeWidth="2.5"
      />
      <path
        d="M13 33C19.5 26 25.8 19.5 32 14.5C38.2 19.5 44.5 26 51 33"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21 36V45.5C21 47.433 22.567 49 24.5 49H39.5C41.433 49 43 47.433 43 45.5V36"
        stroke="#E5C158"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 25C33 30.8 35.2 33 41 34C35.2 35 33 37.2 32 43C31 37.2 28.8 35 23 34C28.8 33 31 30.8 32 25Z"
        fill="#FACC15"
      />
    </svg>
  );
}
