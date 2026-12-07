/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";
import { filledParagraphs, parseParagraph, type Run } from "@/lib/body";
import { COMPANY } from "@/lib/company";
import { formatDate, splitLines } from "@/lib/format";
import { DOCS, type DocType, type LetterData, type Signatory } from "@/lib/letter";

interface Props {
  type: DocType;
  data: LetterData;
  signatory: Signatory;
}

/* ---------- fixed parts: header and signature ---------- */

/** Shows the value, or a highlighted placeholder when it is still empty. */
function V({ v, ph }: { v: string; ph: string }) {
  return v.trim() ? <>{v.trim()}</> : <span className="letter-ph">[{ph}]</span>;
}

function D({ v, ph }: { v: string; ph: string }) {
  const f = formatDate(v);
  return f ? <>{f}</> : <span className="letter-ph">[{ph}]</span>;
}

/** Ref. No. on the left and date on the right; date only when `showRef` is false. */
function RefDate({ d, showRef = true }: { d: LetterData; showRef?: boolean }) {
  return (
    <div className="letter-refdate" style={showRef ? undefined : { justifyContent: "flex-end" }}>
      {showRef && (
        <div>
          <span className="font-semibold">Ref. No.:</span> <V v={d.refNo} ph="Ref. No." />
        </div>
      )}
      <div>
        <span className="font-semibold">Date:</span> <D v={d.issueDate} ph="Date" />
      </div>
    </div>
  );
}

function CertificateTitle({ children }: { children: ReactNode }) {
  return (
    <div className="letter-cert-title">
      <h1>{children}</h1>
      <div className="letter-rule" />
    </div>
  );
}

function LetterTitle({ children }: { children: ReactNode }) {
  return <h1 className="letter-title">{children}</h1>;
}

function Concern() {
  return <p className="letter-concern">TO WHOM IT MAY CONCERN</p>;
}

function RelievingAddress({ d }: { d: LetterData }) {
  return (
    <>
      <div className="letter-to">
        <p className="!mb-0">To,</p>
        <p className="!mb-0 font-semibold">
          {d.salutation} <V v={d.fullName} ph="Name" />
        </p>
        <p className="!mb-0">
          <V v={d.designation} ph="Designation" />
        </p>
        {d.employeeId.trim() && <p className="!mb-0">Employee ID: {d.employeeId.trim()}</p>}
        {splitLines(d.address).map((l, i) => (
          <p className="!mb-0" key={i}>
            {l}
          </p>
        ))}
      </div>
      <p className="letter-subject">Subject: Relieving Letter</p>
    </>
  );
}

function SignatureBlock({ s, closing }: { s: Signatory; closing?: string }) {
  return (
    <div className="letter-sign">
      {closing && <p className="!mb-1">{closing}</p>}
      <p className="!mb-0 font-semibold">For {COMPANY.name}</p>
      <div className="letter-sign-art">
        {s.signature && <img src={s.signature} alt="Signature" className="letter-sign-img" />}
        {s.stamp && <img src={s.stamp} alt="Company stamp" className="letter-stamp-img" />}
      </div>
      <p className="!mb-0 font-semibold text-navy">{s.name.trim() || "Authorized Signatory"}</p>
      {s.designation.trim() && <p className="!mb-0">{s.designation.trim()}</p>}
    </div>
  );
}

/* ---------- body: the user's paragraphs, one field = one paragraph ---------- */

function Runs({ runs }: { runs: Run[] }) {
  return (
    <>
      {runs.map((r, i) => {
        const content = r.missing ? <span className="letter-ph">{r.text}</span> : r.text;
        return r.bold ? <strong key={i}>{content}</strong> : <span key={i}>{content}</span>;
      })}
    </>
  );
}

function Body({ type, data }: { type: DocType; data: LetterData }) {
  const paragraphs = filledParagraphs(data);
  if (!paragraphs.length) {
    return (
      <p>
        <span className="letter-ph">[Your paragraphs will appear here]</span>
      </p>
    );
  }
  return (
    <>
      {paragraphs.map((text, i) => (
        <p key={i}>
          {parseParagraph(text, type, data).map((line, j) => (
            <span key={j}>
              {j > 0 && <br />}
              <Runs runs={line} />
            </span>
          ))}
        </p>
      ))}
    </>
  );
}

/* ---------- full documents ---------- */

export function LetterContent({ type, data, signatory }: Props) {
  const intern = DOCS[type].audience === "intern";
  return (
    <>
      <RefDate d={data} showRef={!intern} />
      {intern ? (
        <>
          <CertificateTitle>{DOCS[type].title}</CertificateTitle>
          <Concern />
        </>
      ) : type === "experience-letter" ? (
        <>
          <LetterTitle>{DOCS[type].title}</LetterTitle>
          <Concern />
        </>
      ) : (
        <RelievingAddress d={data} />
      )}
      <Body type={type} data={data} />
      <SignatureBlock s={signatory} closing={type === "relieving-letter" ? "Yours sincerely," : undefined} />
    </>
  );
}
