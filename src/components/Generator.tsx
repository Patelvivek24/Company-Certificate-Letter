"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import GeneratorSkeleton from "@/components/GeneratorSkeleton";
import LetterPage from "@/components/letters/LetterPage";
import { LetterContent } from "@/components/letters/Templates";
import { filledParagraphs, requiredFields, SAMPLE_PARAGRAPHS, tokensFor } from "@/lib/body";
import { COMPANY } from "@/lib/company";
import { parseISO } from "@/lib/format";
import {
  DEFAULT_SIGNATORY,
  DOC_LIST,
  DOCS,
  defaultData,
  sampleData,
  type DocType,
  type LetterData,
  type Signatory,
} from "@/lib/letter";

/* ------------------------------------------------------------------ */
/* Form definition                                                     */
/* ------------------------------------------------------------------ */

type Kind = "text" | "date" | "textarea" | "select";
interface FieldDef {
  key: keyof LetterData;
  label: string;
  kind: Kind;
  placeholder?: string;
  hint?: string;
  options?: { value: string; label: string }[];
  wide?: boolean;
}
interface Section {
  title: string;
  fields: FieldDef[];
}

const SALUTATIONS = ["Mr.", "Ms.", "Mrs.", "Mx."].map((v) => ({ value: v, label: v }));

function sectionsFor(type: DocType): Section[] {
  const intern = DOCS[type].audience === "intern";
  const relieving = type === "relieving-letter";

  const person: FieldDef[] = [
    { key: "salutation", label: "Title", kind: "select", options: SALUTATIONS },
    { key: "fullName", label: "Full Name", kind: "text", placeholder: intern ? "Rahul Sharma" : "Priya Mehta" },
  ];
  if (intern) {
    // Internship certificates have no reference no., intern ID or department.
    person.push({
      key: "designation",
      label: "Internship Role",
      kind: "text",
      placeholder: "Full Stack Developer Intern",
      wide: true,
    });
  } else {
    person.push(
      { key: "employeeId", label: "Employee ID (optional)", kind: "text", placeholder: "NES-EMP-0142" },
      { key: "designation", label: "Designation", kind: "text", placeholder: "Senior Software Engineer" },
      { key: "department", label: "Department (optional)", kind: "text", placeholder: "Engineering", wide: true },
    );
  }
  if (relieving) {
    person.push({
      key: "address",
      label: "Employee Address (optional)",
      kind: "textarea",
      placeholder: "B-204, Green Residency, Adajan,\nSurat, Gujarat 395009",
      wide: true,
    });
  }

  const tenure: FieldDef[] = [
    { key: "startDate", label: intern ? "Internship Start Date" : "Date of Joining", kind: "date" },
    {
      key: "endDate",
      label: intern ? "Internship End Date" : relieving ? "Last Working Day / Relieving Date" : "Last Working Day",
      kind: "date",
    },
  ];
  if (relieving) {
    tenure.push({ key: "resignationDate", label: "Resignation Letter Date", kind: "date" });
  }

  return [
    {
      title: "Document",
      fields: intern
        ? [{ key: "issueDate", label: "Issue Date", kind: "date" }]
        : [
            { key: "refNo", label: "Reference No.", kind: "text" },
            { key: "issueDate", label: "Issue Date", kind: "date" },
          ],
    },
    { title: intern ? "Intern Details" : "Employee Details", fields: person },
    { title: intern ? "Internship Period" : "Employment Period", fields: tenure },
  ];
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

const dataKey = (type: DocType) => `nes-letter:${type}`;
const SIGNATORY_KEY = "nes-letter:signatory";

function load<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full (large images) — ignore */
  }
}

/** The document title becomes the default file name in "Save as PDF". */
function printWithTitle(title: string) {
  const previous = document.title;
  document.title = title;
  window.print();
  document.title = previous;
}

const noopSubscribe = () => () => {};
function useIsClient() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const PAGE_WIDTH_PX = (210 / 25.4) * 96; // 793.7
const PAGE_HEIGHT_PX = (297 / 25.4) * 96; // 1122.5

export default function Generator({ type }: { type: DocType }) {
  const isClient = useIsClient();
  if (!isClient) return <GeneratorSkeleton />;
  // `key` resets all state when switching between document types.
  return <GeneratorInner key={type} type={type} />;
}

function GeneratorInner({ type }: { type: DocType }) {
  const doc = DOCS[type];
  const sections = sectionsFor(type);
  const labelOf = (k: keyof LetterData) =>
    sections.flatMap((s) => s.fields).find((f) => f.key === k)?.label ?? k;

  const [data, setData] = useState<LetterData>(() => load(dataKey(type), defaultData(type)));
  const [signatory, setSignatory] = useState<Signatory>(() => load(SIGNATORY_KEY, DEFAULT_SIGNATORY));
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [scale, setScale] = useState(0.6);
  const [overflow, setOverflow] = useState(false);
  const required = requiredFields(type, data);

  const previewBoxRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => save(dataKey(type), data), [type, data]);
  useEffect(() => save(SIGNATORY_KEY, signatory), [signatory]);

  // Fit the A4 page to the preview column.
  useEffect(() => {
    const box = previewBoxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) => {
      setScale(Math.min(1.25, entry.contentRect.width / PAGE_WIDTH_PX));
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  // Warn when the text no longer fits above the letterhead footer.
  useEffect(() => {
    const body = bodyRef.current;
    const content = contentRef.current;
    if (!body || !content) return;
    const ro = new ResizeObserver(() => {
      setOverflow(content.scrollHeight > body.clientHeight + 1);
    });
    ro.observe(content);
    ro.observe(body);
    return () => ro.disconnect();
  }, []);

  const update = <K extends keyof LetterData>(key: K, value: LetterData[K]) => {
    setData((d) => ({ ...d, [key]: value }));
    setErrors([]);
  };

  function validate(): string[] {
    const missing = required.filter((k) => !String(data[k] ?? "").trim()).map(labelOf);
    if (!filledParagraphs(data).length) missing.push("Write at least one paragraph");
    const s = parseISO(data.startDate);
    const e = parseISO(data.endDate);
    if (s && e && e < s) missing.push("End date must be on or after the start date");
    if (type === "relieving-letter") {
      const r = parseISO(data.resignationDate);
      if (r && e && r > e) missing.push("Resignation date must be on or before the last working day");
    }
    setErrors(missing);
    return missing;
  }

  const fileName = `${doc.title.replace(/\s+/g, "_")}_${(data.fullName.trim() || "Draft").replace(/\s+/g, "_")}.pdf`;

  function handlePrint() {
    if (validate().length) return;
    printWithTitle(fileName.replace(/\.pdf$/, ""));
  }

  async function handleDownload() {
    if (validate().length || !overlayRef.current) return;
    setBusy(true);
    try {
      const [{ toPng }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      await document.fonts.ready;

      // Text layer rendered at ~300 dpi on a transparent background.
      const textLayer = await toPng(overlayRef.current, { pixelRatio: 3.125 });
      // Original 300 dpi letterhead as the page background.
      const letterhead = new Uint8Array(await (await fetch(COMPANY.letterhead)).arrayBuffer());

      const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
      pdf.addImage(letterhead, "JPEG", 0, 0, 210, 297, "letterhead", "FAST");
      pdf.addImage(textLayer, "PNG", 0, 0, 210, 297, "text", "FAST");
      pdf.setProperties({ title: `${doc.title} — ${data.fullName}`, author: COMPANY.name, creator: COMPANY.name });
      pdf.save(fileName);
    } catch (err) {
      console.error(err);
      setErrors(["Could not generate the PDF. Please try “Print / Save as PDF” instead."]);
    } finally {
      setBusy(false);
    }
  }

  function fillSample() {
    setData((d) => ({
      ...d,
      ...sampleData(type),
      // Never overwrite paragraphs the user has already written.
      paragraphs: filledParagraphs(d).length ? d.paragraphs : [...SAMPLE_PARAGRAPHS[type]],
    }));
    setErrors([]);
  }

  function resetForm() {
    if (!confirm("Clear all fields for this document?")) return;
    setData(defaultData(type));
    setErrors([]);
  }

  function onImage(key: "signature" | "stamp") {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => setSignatory((s) => ({ ...s, [key]: String(reader.result) }));
      reader.readAsDataURL(file);
    };
  }

  const missingKeys = new Set(errors.length ? required.filter((k) => !String(data[k] ?? "").trim()) : []);

  const letter = <LetterContent type={type} data={data} signatory={signatory} />;

  return (
    <>
      <div className="app-shell flex flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-[1500px] items-center gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex shrink-0 items-center" aria-label="Home">
              <Image src={COMPANY.logoTrimmed} alt={COMPANY.name} width={864} height={212} className="h-10 w-auto" preload />
            </Link>
            <nav className="flex flex-1 gap-1 overflow-x-auto">
              {DOC_LIST.map((d) => (
                <Link
                  key={d.slug}
                  href={`/create/${d.slug}`}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                    d.slug === type ? "bg-navy text-white" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {d.title}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        <main className="mx-auto grid w-full max-w-[1500px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(360px,520px)_1fr]">
          {/* Form */}
          <section className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold text-navy">{doc.title}</h1>
              <p className="mt-1 text-sm text-slate-500">{doc.description}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={fillSample} className="btn-secondary">
                Fill sample data
              </button>
              <button type="button" onClick={resetForm} className="btn-secondary">
                Reset
              </button>
            </div>

            {sections.map((section) => (
              <fieldset key={section.title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-teal-dark">
                  {section.title}
                </legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {section.fields.map((f) => (
                    <Field
                      key={f.key}
                      def={f}
                      value={String(data[f.key] ?? "")}
                      required={required.includes(f.key)}
                      invalid={missingKeys.has(f.key)}
                      onChange={(v) => update(f.key, v as never)}
                    />
                  ))}
                </div>
              </fieldset>
            ))}

            <ParagraphsEditor
              type={type}
              paragraphs={Array.isArray(data.paragraphs) && data.paragraphs.length ? data.paragraphs : [""]}
              invalid={errors.length > 0 && !filledParagraphs(data).length}
              onChange={(p) => update("paragraphs", p)}
            />

            {/* Signatory */}
            <fieldset className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-teal-dark">
                Authorized Signatory
              </legend>
              <p className="mb-3 text-xs text-slate-500">Saved in this browser and shared by all four documents.</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Signatory Name</span>
                  <input
                    className="field-input"
                    value={signatory.name}
                    placeholder="Authorized Signatory"
                    onChange={(e) => setSignatory((s) => ({ ...s, name: e.target.value }))}
                  />
                </label>
                <label className="block">
                  <span className="field-label">Signatory Designation</span>
                  <input
                    className="field-input"
                    value={signatory.designation}
                    placeholder="HR Manager"
                    onChange={(e) => setSignatory((s) => ({ ...s, designation: e.target.value }))}
                  />
                </label>
                <ImagePicker
                  label="Signature image (optional)"
                  value={signatory.signature}
                  onPick={onImage("signature")}
                  onClear={() => setSignatory((s) => ({ ...s, signature: "" }))}
                />
                <ImagePicker
                  label="Company stamp (optional)"
                  value={signatory.stamp}
                  onPick={onImage("stamp")}
                  onClear={() => setSignatory((s) => ({ ...s, stamp: "" }))}
                />
              </div>
              <p className="mt-2 text-xs text-slate-500">Tip: use a PNG with a transparent background.</p>
            </fieldset>
          </section>

          {/* Preview */}
          <section className="lg:sticky lg:top-[84px] lg:self-start">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <h2 className="mr-auto text-sm font-semibold uppercase tracking-wider text-slate-500">Live preview (A4)</h2>
              <label className="flex items-center gap-2 text-xs text-slate-600">
                Text size
                <input
                  type="range"
                  min={9}
                  max={12}
                  step={0.25}
                  value={data.fontSize}
                  onChange={(e) => update("fontSize", Number(e.target.value))}
                  className="accent-navy"
                />
                <span className="w-10 tabular-nums">{data.fontSize}pt</span>
              </label>
              <button type="button" onClick={handlePrint} className="btn-secondary">
                Print / Save as PDF
              </button>
              <button type="button" onClick={handleDownload} disabled={busy} className="btn-primary">
                {busy ? "Generating…" : "Download PDF"}
              </button>
            </div>

            {errors.length > 0 && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <p className="font-medium">Please complete the following:</p>
                <ul className="mt-1 list-disc pl-5">
                  {errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
            {overflow && (
              <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                The content is longer than one page and is being cut off above the footer. Reduce the text
                size or shorten the content.
              </div>
            )}

            <div ref={previewBoxRef} className="w-full">
              <div
                className="mx-auto overflow-hidden rounded-sm shadow-[0_10px_40px_-10px_rgba(30,41,59,0.35)] ring-1 ring-slate-200"
                style={{ width: PAGE_WIDTH_PX * scale, height: PAGE_HEIGHT_PX * scale }}
              >
                <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
                  <LetterPage
                    fontSize={data.fontSize}
                    overlayRef={overlayRef}
                    bodyRef={bodyRef}
                    contentRef={contentRef}
                  >
                    {letter}
                  </LetterPage>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* Unscaled copy used only when printing */}
      {createPortal(
        <div className="print-only">
          <LetterPage fontSize={data.fontSize}>{letter}</LetterPage>
        </div>,
        document.body,
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Form controls                                                       */
/* ------------------------------------------------------------------ */

function Field({
  def,
  value,
  required,
  invalid,
  onChange,
}: {
  def: FieldDef;
  value: string;
  required: boolean;
  invalid: boolean;
  onChange: (v: string) => void;
}) {
  const cls = `field-input ${invalid ? "!border-red-400 !ring-red-100" : ""}`;
  return (
    <label className={`block ${def.wide ? "sm:col-span-2" : ""}`}>
      <span className="field-label">
        {def.label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {def.kind === "textarea" ? (
        <textarea
          className={`${cls} min-h-[96px] resize-y`}
          value={value}
          placeholder={def.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : def.kind === "select" ? (
        <select className={cls} value={value} onChange={(e) => onChange(e.target.value)}>
          {def.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={def.kind}
          className={cls}
          value={value}
          placeholder={def.placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {def.hint && <span className="mt-1 block text-xs text-slate-400">{def.hint}</span>}
    </label>
  );
}

function ImagePicker({
  label,
  value,
  onPick,
  onClear,
}: {
  label: string;
  value: string;
  onPick: (e: ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
}) {
  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="flex h-[72px] items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-12 max-w-[110px] object-contain" />
        ) : (
          <span className="text-xs text-slate-400">No image</span>
        )}
        <div className="ml-auto flex gap-2">
          <label className="cursor-pointer text-xs font-medium text-navy hover:underline">
            {value ? "Change" : "Upload"}
            <input type="file" accept="image/*" className="hidden" onChange={onPick} />
          </label>
          {value && (
            <button type="button" onClick={onClear} className="text-xs font-medium text-red-600 hover:underline">
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Paragraphs: one text field = one paragraph in the letter            */
/* ------------------------------------------------------------------ */

const iconBtn =
  "grid h-7 w-7 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-navy disabled:pointer-events-none disabled:opacity-30";

function ParagraphsEditor({
  type,
  paragraphs,
  invalid,
  onChange,
}: {
  type: DocType;
  paragraphs: string[];
  invalid: boolean;
  onChange: (p: string[]) => void;
}) {
  const refs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const current = Math.min(active, paragraphs.length - 1);

  const focus = (i: number, select?: [number, number]) =>
    requestAnimationFrame(() => {
      const el = refs.current[i];
      if (!el) return;
      el.focus();
      if (select) el.setSelectionRange(...select);
    });

  const setOne = (i: number, value: string) => onChange(paragraphs.map((p, j) => (j === i ? value : p)));

  function add() {
    const next = [...paragraphs, ""];
    onChange(next);
    setActive(next.length - 1);
    requestAnimationFrame(() => {
      const el = refs.current[next.length - 1];
      el?.focus();
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
    });
  }

  function remove(i: number) {
    if (paragraphs[i].trim() && !confirm(`Delete paragraph ${i + 1}?`)) return;
    const next = paragraphs.length === 1 ? [""] : paragraphs.filter((_, j) => j !== i);
    onChange(next);
    setActive(Math.max(0, Math.min(i, next.length - 1)));
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= paragraphs.length) return;
    const next = [...paragraphs];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setActive(j);
    focus(j);
  }

  /** Replaces the selection in the current paragraph, e.g. to insert {Name}. */
  function insert(make: (selected: string) => string, selectInner = false) {
    const el = refs.current[current];
    const value = paragraphs[current] ?? "";
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const selected = value.slice(start, end);
    const text = make(selected);
    setOne(current, value.slice(0, start) + text + value.slice(end));
    focus(
      current,
      selectInner && selected
        ? [start + 2, start + 2 + selected.length]
        : [start + text.length, start + text.length],
    );
  }

  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-teal-dark">
        Letter Paragraphs
      </legend>

      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Each box is printed as one paragraph, in this order.</p>
        <button type="button" onClick={add} className="btn-primary shrink-0 !px-3 !py-1.5 text-xs">
          + Add paragraph
        </button>
      </div>

      <div className="mb-3 rounded-lg bg-slate-50 p-2.5">
        <div className="mb-1.5 flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Insert into paragraph {current + 1}:</span>
          <button
            type="button"
            onClick={() => insert((s) => `**${s || "bold text"}**`, true)}
            className="ml-auto rounded-md border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 hover:border-navy hover:text-navy"
            title="Make the selected text bold"
          >
            B
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {tokensFor(type).map((t) => (
            <button
              key={t.token}
              type="button"
              onClick={() => insert(() => `{${t.token}}`)}
              title="Filled in automatically from the form"
              className="rounded-full bg-teal/15 px-2.5 py-1 text-xs font-medium text-teal-dark hover:bg-teal/25"
            >
              {`{${t.token}}`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {paragraphs.map((p, i) => (
          <div
            key={i}
            className={`rounded-lg border p-2.5 transition ${
              i === current ? "border-teal bg-teal/5" : "border-slate-200"
            }`}
          >
            <div className="mb-1.5 flex items-center gap-1">
              <span className="mr-auto text-xs font-semibold text-slate-600">Paragraph {i + 1}</span>
              <button type="button" className={iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up" title="Move up">
                ↑
              </button>
              <button
                type="button"
                className={iconBtn}
                onClick={() => move(i, 1)}
                disabled={i === paragraphs.length - 1}
                aria-label="Move down"
                title="Move down"
              >
                ↓
              </button>
              <button
                type="button"
                className={`${iconBtn} hover:!text-red-600`}
                onClick={() => remove(i)}
                disabled={paragraphs.length === 1 && !p}
                aria-label="Delete paragraph"
                title="Delete paragraph"
              >
                ✕
              </button>
            </div>
            <textarea
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={`field-input min-h-[88px] resize-y leading-relaxed ${
                invalid && i === 0 ? "!border-red-400 !ring-red-100" : ""
              }`}
              value={p}
              placeholder={
                i === 0
                  ? "e.g. This is to certify that **{Title} {Name}** has successfully completed…"
                  : "Write this paragraph…"
              }
              onFocus={() => setActive(i)}
              onChange={(e) => setOne(i, e.target.value)}
            />
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Field chips like <code className="rounded bg-slate-100 px-1">{"{Name}"}</code> fill in from the form.
        Wrap words in <code className="rounded bg-slate-100 px-1">**double asterisks**</code> for bold. Empty
        boxes are skipped.
      </p>
    </fieldset>
  );
}
