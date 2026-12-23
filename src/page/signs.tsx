/** The small signs in the head's, the foot's and the home page's buttons and links, each a line drawing in 16 px. */
const SIGNS = {
  down: "M8 3.2v9.4M3.9 8.7 8 12.8l4.1-4.1",
  up: "M8 12.8V3.4M3.9 7.3 8 3.2l4.1 4.1",
  out: "M4.2 11.8l7.4-7.4M5.6 4.2h6.2v6.2",
  play: "M5.2 3.3v9.4l7.4-4.7Z",
  pause: "M5.4 3.5v9M10.6 3.5v9",
  close: "M4 4l8 8M12 4l-8 8",
  check: "M3.4 8.6l3.1 3.1 6.1-7.4",
  next: "M3.4 8h9.2M8.6 4l4 4-4 4",
  back: "M12.6 8H3.4M7.4 4l-4 4 4 4",
} as const;

export function Sign({ of }: { of: keyof typeof SIGNS }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={SIGNS[of]} />
    </svg>
  );
}
