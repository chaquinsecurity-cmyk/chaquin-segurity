type FlagProps = {
  className?: string;
};

export function FlagEs({ className = "" }: FlagProps) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="24" height="16" fill="#C60B1E" />
      <rect y="4" width="24" height="8" fill="#FFC400" />
    </svg>
  );
}

export function FlagEn({ className = "" }: FlagProps) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="24" height="16" fill="#B22234" />
      {Array.from({ length: 6 }, (_, i) => (
        <rect
          key={i}
          y={(i * 2 + 1) * (16 / 13)}
          width="24"
          height={16 / 13}
          fill="#fff"
        />
      ))}
      <rect width="10" height="8.6" fill="#3C3B6E" />
      {[0, 1, 2].map((row) =>
        Array.from({ length: row % 2 === 0 ? 3 : 2 }, (_, col) => (
          <circle
            key={`${row}-${col}`}
            cx={row % 2 === 0 ? 1.8 + col * 3.2 : 3.4 + col * 3.2}
            cy={1.5 + row * 2.3}
            r="0.55"
            fill="#fff"
          />
        )),
      )}
    </svg>
  );
}

export function FlagPt({ className = "" }: FlagProps) {
  return (
    <svg
      viewBox="0 0 24 16"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="24" height="16" fill="#009B3A" />
      <polygon points="12,2.2 21.2,8 12,13.8 2.8,8" fill="#FEDD00" />
      <circle cx="12" cy="8" r="3.15" fill="#002776" />
      <path
        d="M9.3 8.15c.7 1.15 2.05 1.85 3.5 1.55.7-.15 1.3-.5 1.75-.95"
        fill="none"
        stroke="#fff"
        strokeWidth="0.55"
      />
    </svg>
  );
}
