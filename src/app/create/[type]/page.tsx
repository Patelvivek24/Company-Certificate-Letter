import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Generator from "@/components/Generator";
import GeneratorSkeleton from "@/components/GeneratorSkeleton";
import { DOC_LIST, DOCS, isDocType } from "@/lib/letter";

export function generateStaticParams() {
  return DOC_LIST.map((d) => ({ type: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/create/[type]">): Promise<Metadata> {
  const { type } = await params;
  return { title: isDocType(type) ? `${DOCS[type].title} — Nextera Systems` : "Not found" };
}

// `params` is read inside <Suspense> so the route shell (the skeleton) is
// shared by all four document links and navigations stay instant.
export default function CreatePage({ params }: PageProps<"/create/[type]">) {
  return (
    <Suspense fallback={<GeneratorSkeleton />}>
      <TypedGenerator params={params} />
    </Suspense>
  );
}

async function TypedGenerator({ params }: Pick<PageProps<"/create/[type]">, "params">) {
  const { type } = await params;
  if (!isDocType(type)) notFound();
  return <Generator type={type} />;
}
