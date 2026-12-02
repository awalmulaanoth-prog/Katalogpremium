import Link from "next/link";
import { buttonCls } from "@/components/ui";
import { getDict } from "@/lib/i18n/server";

export default async function NotFound() {
  const { dict } = await getDict();
  return (
    <div className="grid min-h-[70dvh] place-items-center px-4 text-center">
      <div>
        <p className="bg-brand-gradient bg-clip-text text-7xl font-black text-transparent">404</p>
        <p className="mt-3 text-lg text-muted">{dict.common.notFound}</p>
        <Link href="/" className={buttonCls("primary", "md", "mt-6")}>{dict.common.backHome}</Link>
      </div>
    </div>
  );
}
