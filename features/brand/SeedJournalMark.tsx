import "./seed-journal-mark.css";

export type SeedJournalMarkSize = "sm" | "md" | "lg";

export interface SeedJournalMarkProps {
  size?: SeedJournalMarkSize;
  /** Paper tile behind the seed — favicon, 404, and legal headers. */
  tile?: boolean;
  className?: string;
  title?: string;
}

/**
 * Canonical Seed Journal emblem: a cherry stone resting in a soil nest,
 * with one five-petal sakura bloom. Used on welcome, header, legal, 404,
 * favicon, and the Open Graph card so every surface shares one mark.
 */
export function SeedJournalMark({
  size = "sm",
  tile = false,
  className,
  title,
}: SeedJournalMarkProps) {
  const classes = [
    "sj-mark",
    `sj-mark--${size}`,
    tile ? "sj-mark--tile" : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      className={classes}
      viewBox="0 0 64 64"
      role={title ? "img" : "presentation"}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {title ? <title>{title}</title> : null}
      {tile ? (
        <rect width="64" height="64" rx="16" fill="#f5f3ed" />
      ) : null}
      <ellipse cx="32" cy="50.4" rx="17.6" ry="4.8" fill="#d5c7b4" />
      <ellipse cx="32" cy="48.8" rx="11.6" ry="3.1" fill="#c4b09a" />
      <g transform="rotate(-18 30.2 36.2)">
        <path
          d="M30.2 23.4c-5.4 1.6-8.6 7.4-8.1 14.2.5 6.6 4.2 11.4 8.6 11.6 5.2.2 9.2-5.2 9.4-12.2.2-7.2-3.8-13.4-9.9-13.6Z"
          fill="#5b3d2d"
        />
        <ellipse
          cx="27.2"
          cy="31.6"
          rx="2.8"
          ry="4.2"
          fill="#a47b5d"
          opacity="0.7"
        />
        <path
          d="M31.1 25.2c-1.05 4.2.28 9.1-.2 14.6"
          fill="none"
          stroke="#35261f"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
      <g transform="translate(44.1 21.6)">
        <g fill="#e8a4b4">
          <ellipse cx="0" cy="-6.4" rx="3.25" ry="4.5" />
          <ellipse
            cx="6.05"
            cy="-2"
            rx="3.25"
            ry="4.5"
            transform="rotate(72 6.05 -2)"
          />
          <ellipse
            cx="3.75"
            cy="5.2"
            rx="3.25"
            ry="4.5"
            transform="rotate(144 3.75 5.2)"
          />
          <ellipse
            cx="-3.75"
            cy="5.2"
            rx="3.25"
            ry="4.5"
            transform="rotate(216 -3.75 5.2)"
          />
          <ellipse
            cx="-6.05"
            cy="-2"
            rx="3.25"
            ry="4.5"
            transform="rotate(288 -6.05 -2)"
          />
        </g>
        <circle r="1.9" fill="#c6a96f" />
      </g>
    </svg>
  );
}
