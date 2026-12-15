type IconProps = { size?: number; className?: string };

/** Check fino, de línea. */
export function CheckIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3.5 10.5l4 4 9-9.5" />
    </svg>
  );
}

/** Equis fina, de línea. */
export function CrossIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

/** WhatsApp en línea (globo + auricular). */
export function WhatsAppIcon({ size = 26, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M3.5 20.5l1.3-4.1A8.6 8.6 0 1 1 8 19.4l-4.5 1.1z" />
      <path d="M9.2 7.6c.3-.3.8-.3 1 .1l.8 1.6c.1.3.1.6-.1.8l-.6.6a5.4 5.4 0 0 0 3 3l.6-.6c.2-.2.5-.3.8-.1l1.6.8c.4.2.4.7.1 1l-.7.7c-.6.6-1.5.7-2.3.4a9 9 0 0 1-4.9-4.9c-.3-.8-.2-1.7.4-2.3l.3-.4z" />
    </svg>
  );
}
