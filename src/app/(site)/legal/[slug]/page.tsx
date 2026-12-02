import { notFound } from "next/navigation";
import { getDict } from "@/lib/i18n/server";

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { dict } = await getDict();
  if (slug !== "privacy" && slug !== "terms" && slug !== "disclaimer") notFound();
  const page = dict.legal[slug];
  return (
    <article className="mx-auto max-w-3xl px-4 pb-10 pt-32 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">{page.title}</h1>
      <p className="mt-5 leading-relaxed text-muted">{page.body}</p>
    </article>
  );
}
