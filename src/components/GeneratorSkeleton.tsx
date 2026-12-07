import Image from "next/image";
import Link from "next/link";
import { COMPANY } from "@/lib/company";
import { DOC_LIST } from "@/lib/letter";

/**
 * Static placeholder with the same layout as the generator. Used as the
 * Suspense fallback (part of the shared, prefetched route shell) and while
 * the client-only generator mounts, so nothing shifts when it appears.
 */
export default function GeneratorSkeleton() {
  return (
    <div className="flex flex-1 flex-col" aria-busy="true">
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
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                {d.title}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1500px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(360px,520px)_1fr]">
        <section className="space-y-5 animate-pulse">
          <div className="h-8 w-2/3 rounded bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-200" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl border border-slate-200 bg-white" />
          ))}
        </section>
        <section className="animate-pulse">
          <div className="mb-3 h-10 rounded bg-slate-200" />
          <div className="mx-auto aspect-[210/297] w-full rounded-sm bg-white ring-1 ring-slate-200" />
        </section>
      </main>
    </div>
  );
}
