/**
 * Crafted welcome seed mark — shown before WebGL mounts and whenever
 * the living canvas is unavailable. Reads as a cherry stone + sakura bloom
 * on a Zen soil mound, never an empty glow.
 */
export function WelcomeSeedFallback({
  reason,
}: {
  reason: "pending" | "seed";
}) {
  return (
    <div
      className="sj-welcome__garden-fallback"
      aria-hidden="true"
      data-welcome-garden={reason}
    >
      <svg
        className="sj-welcome__seed-scene"
        viewBox="0 0 640 640"
        role="presentation"
      >
        <defs>
          <radialGradient id="sj-welcome-sky" cx="50%" cy="28%" r="62%">
            <stop offset="0" stopColor="#fff8f3" />
            <stop offset="1" stopColor="#f2e8dc" />
          </radialGradient>
          <radialGradient id="sj-welcome-soil" cx="42%" cy="32%" r="70%">
            <stop offset="0" stopColor="#c4a07a" />
            <stop offset="0.55" stopColor="#8d684c" />
            <stop offset="1" stopColor="#6a4a36" />
          </radialGradient>
          <radialGradient id="sj-welcome-stone" cx="34%" cy="28%" r="72%">
            <stop offset="0" stopColor="#c49a74" />
            <stop offset="0.45" stopColor="#7a5340" />
            <stop offset="1" stopColor="#4a3024" />
          </radialGradient>
          <linearGradient id="sj-welcome-gravel" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#e7d8c6" stopOpacity="0" />
            <stop offset="0.35" stopColor="#dccbb6" stopOpacity="0.72" />
            <stop offset="1" stopColor="#f2e8dc" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="640" height="640" fill="url(#sj-welcome-sky)" />
        <ellipse
          cx="320"
          cy="392"
          rx="248"
          ry="78"
          fill="url(#sj-welcome-gravel)"
        />
        <ellipse cx="320" cy="368" rx="118" ry="36" fill="#cbb79f" />
        <ellipse
          cx="320"
          cy="352"
          rx="86"
          ry="34"
          fill="url(#sj-welcome-soil)"
        />
        <ellipse cx="320" cy="338" rx="34" ry="12" fill="#5a3d2c" opacity="0.35" />
        <g transform="rotate(-18 312 318)">
          <path
            d="M312 262c-28 8-44 38-41 72 3 33 22 57 44 58 26 1 46-26 47-61 1-36-19-67-50-69Z"
            fill="url(#sj-welcome-stone)"
          />
          <ellipse
            cx="296"
            cy="300"
            rx="12"
            ry="16"
            fill="#d7b08a"
            opacity="0.55"
          />
          <path
            d="M316 274c-5 18 1.5 38-1 62"
            fill="none"
            stroke="#35261f"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
        <g transform="translate(392 268)">
          <g fill="#e8a4b4">
            <ellipse cx="0" cy="-22" rx="12" ry="16.5" />
            <ellipse
              cx="21"
              cy="-7"
              rx="12"
              ry="16.5"
              transform="rotate(72 21 -7)"
            />
            <ellipse
              cx="13"
              cy="18"
              rx="12"
              ry="16.5"
              transform="rotate(144 13 18)"
            />
            <ellipse
              cx="-13"
              cy="18"
              rx="12"
              ry="16.5"
              transform="rotate(216 -13 18)"
            />
            <ellipse
              cx="-21"
              cy="-7"
              rx="12"
              ry="16.5"
              transform="rotate(288 -21 -7)"
            />
          </g>
          <circle r="6.4" fill="#c6a96f" />
        </g>
      </svg>
    </div>
  );
}
