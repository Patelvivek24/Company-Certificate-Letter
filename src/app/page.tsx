import Image from "next/image";
import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { DOC_LIST, type DocType } from "@/lib/letter";

const ICONS: Record<DocType, React.ReactNode> = {
  "internship-completion-certificate": (
    <path d="M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-3 1.5L8 22l4-2 4 2-1-5.5M5 3h14v4M5 3v4" />
  ),
  "internship-experience-certificate": (
    <path d="M4 5h16v12H4zM8 21h8M12 17v4M8 9h8M8 13h5" />
  ),
  "experience-letter": <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8M8 17h5" />,
  "relieving-letter": <path d="M4 6h16v12H4zM4 7l8 6 8-6M15 15l2 2 3-4" />,
};

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center px-6 py-4">
          <Image src={COMPANY.logoTrimmed} alt={COMPANY.name} width={864} height={212} className="h-14 w-auto" preload />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-teal-dark">HR Documents</p>
          <h1 className="mt-2 text-3xl font-semibold text-navy sm:text-4xl">Letter Generator</h1>
          <p className="mt-3 text-slate-600">
            Create certificates and letters on the official {COMPANY.name} letterhead. Fill in the details,
            check the live A4 preview, then download a print-ready PDF.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {DOC_LIST.map((doc) => (
            <Link
              key={doc.slug}
              href={`/create/${doc.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-teal hover:shadow-lg"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal to-navy opacity-0 transition group-hover:opacity-100" />
              <div className="flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal/15 to-navy/15 text-navy">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                    {ICONS[doc.slug]}
                  </svg>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-800">{doc.title}</h2>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {doc.audience}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{doc.description}</p>
                  <p className="mt-4 text-sm font-medium text-navy">
                    Create document <span className="inline-block transition group-hover:translate-x-1">→</span>
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        {COMPANY.name} · {COMPANY.address}
      </footer>
    </div>
  );
}
