/* eslint-disable @next/next/no-img-element */
import type { ReactNode, Ref } from "react";
import { COMPANY, LETTER_MARGINS_MM as M } from "@/lib/company";

interface Props {
  children: ReactNode;
  fontSize: number;
  /** Transparent layer holding only the text (captured for the PDF). */
  overlayRef?: Ref<HTMLDivElement>;
  /** Fixed-height text box, used to detect overflow. */
  bodyRef?: Ref<HTMLDivElement>;
  /** Natural-height content inside the text box. */
  contentRef?: Ref<HTMLDivElement>;
}

/**
 * A single A4 sheet (210 x 297 mm) on the Nextera Systems letterhead.
 * The letterhead image already contains the logo, the watermark and the
 * footer address; the letter text is laid out inside the safe area.
 */
export default function LetterPage({ children, fontSize, overlayRef, bodyRef, contentRef }: Props) {
  return (
    <div className="letter-page">
      <img src={COMPANY.letterhead} alt="" className="letter-bg" draggable={false} />
      <div ref={overlayRef} className="letter-overlay" style={{ fontSize: `${fontSize}pt` }}>
        <div
          ref={bodyRef}
          className="letter"
          style={{
            top: `${M.top}mm`,
            right: `${M.right}mm`,
            bottom: `${M.bottom}mm`,
            left: `${M.left}mm`,
          }}
        >
          <div ref={contentRef}>{children}</div>
        </div>
      </div>
    </div>
  );
}
