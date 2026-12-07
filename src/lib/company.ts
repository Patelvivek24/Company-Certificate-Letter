/**
 * Company profile used on every generated letter.
 * Update these values in one place if any company detail changes.
 */
export const COMPANY = {
  name: "Nextera Systems",
  code: "NES",
  address:
    "121, Zenon, Ring Rd, opp. Unique Hospital, Khatodra Wadi, Surat, Gujarat 395002",
  /** Full-page A4 letterhead (2480 x 3508 px, 300 dpi) incl. logo, watermark and footer. */
  letterhead: "/letterhead.jpg",
  logo: "/logo.png",
  /** Same logo with the surrounding whitespace trimmed, for app headers. */
  logoTrimmed: "/logo-trimmed.png",
} as const;

/**
 * Printable area on the letterhead, in millimetres from each page edge.
 * The logo ends ~28 mm from the top and the footer address starts ~280 mm
 * from the top, so the body text is kept safely between them.
 */
export const LETTER_MARGINS_MM = {
  top: 42,
  right: 20,
  bottom: 30,
  left: 20,
} as const;
