/**
 * Letter body = the paragraphs the user writes, one text field per paragraph.
 *
 * Inside a paragraph:
 *   - **double asterisks** make text bold
 *   - {Field} placeholders are filled from the form, e.g. {Name}, {Start Date}
 *   - a line break inside the field becomes a line break in the paragraph
 */
import { COMPANY } from "./company";
import { formatDate, formatDuration } from "./format";
import { DOCS, type DocType, type LetterData } from "./letter";

/* ------------------------------------------------------------------ */
/* Placeholders                                                        */
/* ------------------------------------------------------------------ */

export interface TokenDef {
  token: string;
  /** Form fields the value comes from (used for "required" checks). */
  fields: (keyof LetterData)[];
  value: (d: LetterData) => string;
  /** Limit the token to some document types. */
  only?: (type: DocType) => boolean;
}

const isEmployee = (t: DocType) => DOCS[t].audience === "employee";

const TOKEN_DEFS: TokenDef[] = [
  { token: "Title", fields: ["salutation"], value: (d) => d.salutation },
  { token: "Name", fields: ["fullName"], value: (d) => d.fullName.trim() },
  { token: "Designation", fields: ["designation"], value: (d) => d.designation.trim() },
  { token: "Department", fields: ["department"], value: (d) => d.department.trim(), only: isEmployee },
  { token: "Employee ID", fields: ["employeeId"], value: (d) => d.employeeId.trim(), only: isEmployee },
  { token: "Start Date", fields: ["startDate"], value: (d) => formatDate(d.startDate) },
  { token: "End Date", fields: ["endDate"], value: (d) => formatDate(d.endDate) },
  {
    token: "Duration",
    fields: ["startDate", "endDate"],
    value: (d) => formatDuration(d.startDate, d.endDate),
  },
  {
    token: "Resignation Date",
    fields: ["resignationDate"],
    value: (d) => formatDate(d.resignationDate),
    only: (t) => t === "relieving-letter",
  },
  { token: "Company", fields: [], value: () => COMPANY.name },
];

export function tokensFor(type: DocType): TokenDef[] {
  return TOKEN_DEFS.filter((t) => !t.only || t.only(type));
}

function tokenMap(type: DocType): Map<string, TokenDef> {
  return new Map(tokensFor(type).map((t) => [t.token.toLowerCase(), t]));
}

const TOKEN_RE = /\{([A-Za-z][A-Za-z ]*)\}/g;

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

/** A run of text: plain, bold, or a placeholder that is still empty. */
export interface Run {
  text: string;
  bold?: boolean;
  missing?: boolean;
}

/** Paragraphs that have some text (empty fields are skipped). */
export function filledParagraphs(d: LetterData): string[] {
  return (Array.isArray(d.paragraphs) ? d.paragraphs : []).filter((p) => p.trim());
}

function parseLine(line: string, type: DocType, d: LetterData): Run[] {
  const map = tokenMap(type);
  const runs: Run[] = [];
  // Split on **bold** first, then fill placeholders inside each piece.
  line.split(/(\*\*[^*]+\*\*)/g).forEach((piece) => {
    if (!piece) return;
    const bold = piece.startsWith("**") && piece.endsWith("**") && piece.length > 4;
    const text = bold ? piece.slice(2, -2) : piece;
    let last = 0;
    for (const m of text.matchAll(TOKEN_RE)) {
      const def = map.get(m[1].trim().toLowerCase());
      if (!def) continue; // unknown {word}: keep it as typed
      if (m.index > last) runs.push({ text: text.slice(last, m.index), bold });
      const value = def.value(d);
      runs.push(value ? { text: value, bold } : { text: `[${def.token}]`, bold, missing: true });
      last = m.index + m[0].length;
    }
    if (last < text.length) runs.push({ text: text.slice(last), bold });
  });
  return runs;
}

/** One paragraph → its lines (line breaks typed inside the field are kept). */
export function parseParagraph(text: string, type: DocType, d: LetterData): Run[][] {
  return text
    .trim()
    .split(/\r?\n/)
    .map((line) => parseLine(line.trim(), type, d));
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** Fields that must be filled before the document can be printed / downloaded. */
export function requiredFields(type: DocType, d: LetterData): (keyof LetterData)[] {
  // Fields printed in the fixed header of each document.
  const header: (keyof LetterData)[] =
    type === "relieving-letter"
      ? ["refNo", "issueDate", "fullName", "designation"]
      : DOCS[type].audience === "intern"
        ? ["issueDate"]
        : ["refNo", "issueDate"];

  // Plus every field the paragraphs refer to through a {Field} placeholder.
  const map = tokenMap(type);
  const used = new Set<keyof LetterData>();
  for (const m of filledParagraphs(d).join("\n").matchAll(TOKEN_RE)) {
    map.get(m[1].trim().toLowerCase())?.fields.forEach((f) => used.add(f));
  }
  used.delete("salutation");
  return [...new Set([...header, ...used])];
}

/* ------------------------------------------------------------------ */
/* Sample paragraphs ("Fill sample data")                              */
/* ------------------------------------------------------------------ */

export const SAMPLE_PARAGRAPHS: Record<DocType, string[]> = {
  "internship-completion-certificate": [
    "This is to certify that **{Title} {Name}** has successfully completed his internship at **{Company}** as a **{Designation}** from **{Start Date}** to **{End Date}** ({Duration}).",
    "During the internship, he worked on live client projects, building responsive web pages with React and Next.js and integrating REST APIs.",
    "Throughout the internship, his performance was found to be **excellent**. He was sincere, punctual and eager to learn.",
    "We wish him all the very best for his future endeavours.",
  ],
  "internship-experience-certificate": [
    "This is to certify that **{Title} {Name}** was associated with **{Company}** as a **{Designation}** from **{Start Date}** to **{End Date}**, for a period of {Duration}.",
    "During his internship tenure, he was responsible for developing UI components, integrating APIs and fixing reported bugs. He gained valuable hands-on experience in **React, Next.js, Node.js and Git**.",
    "His overall performance during the internship was **excellent**, and his conduct was professional throughout.",
    "We wish him every success in his future career.",
  ],
  "experience-letter": [
    "This is to certify that **{Title} {Name}** (Employee ID: {Employee ID}) was employed with **{Company}** from **{Start Date}** to **{End Date}**, a total tenure of {Duration}. At the time of leaving the organization, she held the position of **{Designation}** in the **{Department}** department.",
    "During her tenure, she designed and developed scalable web applications, led a team of four developers and coordinated closely with clients.",
    "We found her to be a sincere, hardworking and result-oriented professional. Her performance and conduct were **excellent**.",
    "We wish her every success in her future endeavours.",
  ],
  "relieving-letter": [
    "Dear {Title} {Name},",
    "This is with reference to your resignation letter dated **{Resignation Date}**. We would like to inform you that your resignation has been accepted, and you are relieved from your duties at **{Company}** with effect from the close of working hours on **{End Date}**.",
    "We confirm that you were associated with the organization as **{Designation}** in the **{Department}** department from **{Start Date}** to **{End Date}**. Your full and final settlement has been completed and there are no dues pending.",
    "We appreciate your contributions and wish you all the very best in your future endeavours.",
  ],
};
