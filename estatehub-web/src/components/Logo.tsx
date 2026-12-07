interface Props {
  variant?: 'compact' | 'full'; // compact = navbar, full = with tagline
  theme?: 'dark' | 'light'; // dark = on the navy navbar, light = on white cards
  height?: number;
}

export default function Logo({ variant = 'compact', theme = 'dark', height }: Props) {
  const full = variant === 'full';
  const h = height ?? (full ? 72 : 38);

  return (
    <svg
      className={theme === 'light' ? 'logo logo-light' : 'logo'}
      viewBox={`0 0 240 ${full ? 78 : 48}`}
      height={h}
      role="img"
      aria-label="EstateHub"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        x="2"
        y="2"
        width="236"
        height="44"
        rx="8"
        fill="none"
        stroke="var(--logo-accent)"
        strokeWidth="3"
      />

      <text
        x="120"
        y="33"
        textAnchor="middle"
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
        fontSize="25"
        fontWeight="800"
        letterSpacing="2"
        fill="var(--logo-text)"
      >
        ESTATE
        <tspan dx="8" fill="var(--logo-accent)">
          HUB
        </tspan>
      </text>

      {full && (
        <text
          x="120"
          y="68"
          textAnchor="middle"
          textLength="224"
          lengthAdjust="spacing"
          fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif"
          fontSize="9"
          fontWeight="600"
          fill="var(--logo-tag)"
        >
          ENTHUSIASM FOR REAL DEVELOPMENT
        </text>
      )}
    </svg>
  );
}