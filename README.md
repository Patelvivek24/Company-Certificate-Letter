# Nextera Systems — HR Letter Generator

Generates HR documents on the official Nextera Systems A4 letterhead:

| Document | Route |
| --- | --- |
| Internship Completion Certificate | `/create/internship-completion-certificate` |
| Internship Experience Certificate | `/create/internship-experience-certificate` |
| Experience Letter | `/create/experience-letter` |
| Relieving Letter | `/create/relieving-letter` |

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Features

- Live, true-scale A4 preview on the letterhead (`public/letterhead.jpg`, 300 dpi).
- **Download PDF** — the original letterhead image plus a ~300 dpi text layer, saved as one A4 page.
- **Print / Save as PDF** — browser print with selectable text (A4, no margins).
- Wording adapts to the person's title (Mr. / Ms. / Mrs. / Mx.), duration is calculated automatically,
  and optional fields (ID, department, responsibilities, skills, notes) are left out when empty.
- **Letter Paragraphs** — nothing is pre-written. Each text box is one paragraph; use **+ Add paragraph**
  to add more, and the ↑ ↓ ✕ buttons to reorder or delete. `{Name}`, `{Designation}`, `{Start Date}`,
  `{End Date}`, `{Duration}`, `{Company}` etc. fill in from the form and `**text**` makes it bold.
  The date, title and signature stay fixed. Saved per document.
- Signatory name, designation, signature image and company stamp are saved in the browser and shared by all documents.
- Form data is saved per document in `localStorage`. Required fields are checked before export.
- Warns when the content no longer fits above the footer (use the text-size slider).

## Where to change things

- Company name, address, assets: `src/lib/company.ts`
- Safe text area on the letterhead (mm): `LETTER_MARGINS_MM` in `src/lib/company.ts`
- Letter wording: `src/components/letters/Templates.tsx`
- Document list, reference-number codes, defaults: `src/lib/letter.ts`
- Letter typography: `src/app/globals.css` (`.letter*` classes)
