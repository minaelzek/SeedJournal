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
 * Canonical Seed Journal emblem: a cherry stone with one sakura bloom
 * opening from its crown. Shared by welcome, header, legal, 404, favicon,
 * install icons, and the Open Graph card.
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
      {tile ? <rect width="64" height="64" rx="14.5" fill="#f8f4ee" /> : null}
      <SeedJournalMarkGlyph />
    </svg>
  );
}

export function SeedJournalMarkGlyph() {
  return (
    <g>
      <ellipse cx="32" cy="51.6" rx="13.4" ry="2.7" fill="#d8cbb8" />
      <g transform="translate(32 38.4)">
        <path
          d="M0-16.8c-6.15 1.55-9.55 8.05-9.05 15.55.48 7.15 4.15 12.35 9.05 12.55 5.55.22 9.85-5.55 10.05-13.05.22-7.85-3.85-14.55-10.05-15.05Z"
          fill="#5b3d2d"
        />
        <path
          d="M-3.55-11.4c-1.55 3.55-1.85 8.15-1.15 12.55"
          fill="none"
          stroke="#c4a07a"
          strokeWidth="1.55"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M0.15-14.6c-.15 5.35.2 10.7-.05 16.4"
          fill="none"
          stroke="#3a261c"
          strokeWidth="1.05"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
      <g transform="translate(32 18.15)">
        <g fill="#e8a4b4">
          <path d="M0-8.15c1.55 0 2.85 1.35 2.85 3.15 0 2.05-1.35 3.45-2.85 4.35-1.5-.9-2.85-2.3-2.85-4.35 0-1.8 1.3-3.15 2.85-3.15Z" />
          <path
            d="M0-8.15c1.55 0 2.85 1.35 2.85 3.15 0 2.05-1.35 3.45-2.85 4.35-1.5-.9-2.85-2.3-2.85-4.35 0-1.8 1.3-3.15 2.85-3.15Z"
            transform="rotate(72)"
          />
          <path
            d="M0-8.15c1.55 0 2.85 1.35 2.85 3.15 0 2.05-1.35 3.45-2.85 4.35-1.5-.9-2.85-2.3-2.85-4.35 0-1.8 1.3-3.15 2.85-3.15Z"
            transform="rotate(144)"
          />
          <path
            d="M0-8.15c1.55 0 2.85 1.35 2.85 3.15 0 2.05-1.35 3.45-2.85 4.35-1.5-.9-2.85-2.3-2.85-4.35 0-1.8 1.3-3.15 2.85-3.15Z"
            transform="rotate(216)"
          />
          <path
            d="M0-8.15c1.55 0 2.85 1.35 2.85 3.15 0 2.05-1.35 3.45-2.85 4.35-1.5-.9-2.85-2.3-2.85-4.35 0-1.8 1.3-3.15 2.85-3.15Z"
            transform="rotate(288)"
          />
        </g>
        <circle r="1.85" fill="#c6a96f" />
      </g>
    </g>
  );
}
