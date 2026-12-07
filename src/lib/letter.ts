import { COMPANY } from "./company";

export type DocType =
  | "internship-completion-certificate"
  | "internship-experience-certificate"
  | "experience-letter"
  | "relieving-letter";

export type Salutation = "Mr." | "Ms." | "Mrs." | "Mx.";

/** Everything a letter can contain. Each document type uses a subset. */
export interface LetterData {
  refNo: string;
  issueDate: string; // YYYY-MM-DD
  salutation: Salutation;
  fullName: string;
  employeeId: string;
  designation: string;
  department: string;
  address: string;
  startDate: string;
  endDate: string;
  resignationDate: string;
  /** Letter body: one entry per paragraph, written by the user. */
  paragraphs: string[];
  fontSize: number; // pt
}

/** Signatory details are shared by all four document types. */
export interface Signatory {
  name: string;
  designation: string;
  signature: string; // data URL or ""
  stamp: string; // data URL or ""
}

export interface DocConfig {
  slug: DocType;
  title: string;
  code: string;
  audience: "intern" | "employee";
  description: string;
}

export const DOCS: Record<DocType, DocConfig> = {
  "internship-completion-certificate": {
    slug: "internship-completion-certificate",
    title: "Internship Completion Certificate",
    code: "ICC",
    audience: "intern",
    description:
      "Certifies that an intern has successfully completed the internship programme.",
  },
  "internship-experience-certificate": {
    slug: "internship-experience-certificate",
    title: "Internship Experience Certificate",
    code: "IEC",
    audience: "intern",
    description:
      "Details the intern's role, responsibilities, skills gained and performance.",
  },
  "experience-letter": {
    slug: "experience-letter",
    title: "Experience Letter",
    code: "EXP",
    audience: "employee",
    description:
      "Confirms an employee's tenure, designation, responsibilities and conduct.",
  },
  "relieving-letter": {
    slug: "relieving-letter",
    title: "Relieving Letter",
    code: "REL",
    audience: "employee",
    description:
      "Formally accepts the resignation and relieves the employee from duties.",
  },
};

export const DOC_LIST = Object.values(DOCS);

export function isDocType(value: string): value is DocType {
  return value in DOCS;
}

export function todayISO(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export function defaultData(type: DocType): LetterData {
  return {
    refNo: `${COMPANY.code}/${DOCS[type].code}/${new Date().getFullYear()}/001`,
    issueDate: todayISO(),
    salutation: "Mr.",
    fullName: "",
    employeeId: "",
    designation: "",
    department: "",
    address: "",
    startDate: "",
    endDate: "",
    resignationDate: "",
    paragraphs: [""],
    fontSize: 10.5,
  };
}

export const DEFAULT_SIGNATORY: Signatory = {
  name: "",
  designation: "HR Manager",
  signature: "",
  stamp: "",
};

/** Sample form values (the sample paragraphs live in lib/body.ts). */
export function sampleData(type: DocType): Partial<LetterData> {
  if (DOCS[type].audience === "intern") {
    return {
      salutation: "Mr.",
      fullName: "Rahul Sharma",
      designation: "Full Stack Developer Intern",
      startDate: "2026-06-01",
      endDate: "2026-11-30",
    };
  }
  return {
    salutation: "Ms.",
    fullName: "Priya Mehta",
    employeeId: "NES-EMP-0142",
    designation: "Senior Software Engineer",
    department: "Engineering",
    address: "B-204, Green Residency, Adajan,\nSurat, Gujarat 395009",
    startDate: "2023-04-10",
    endDate: "2026-11-30",
    resignationDate: "2026-10-30",
  };
}
