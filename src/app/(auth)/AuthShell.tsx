import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { safeNext } from "@/lib/safe-next";
import type { SearchParams } from "@/lib/catalog-filters";

type Props = {
  title: string;
  lead: string;
  switchText: string;
  switchLabel: string;
  switchHref: string;
  searchParams: Promise<SearchParams>;
  form: (next: string) => ReactNode;
};

async function WithNext({ searchParams, render }: { searchParams: Promise<SearchParams>; render: (next: string) => ReactNode }) {
  const raw = (await searchParams).next;
  return render(safeNext(Array.isArray(raw) ? raw[0] : raw));
}

export function AuthShell({ title, lead, switchText, switchLabel, switchHref, searchParams, form }: Props) {
  return (
    <div className="mx-auto max-w-[1100px] px-3 pt-6 sm:px-4">
      <div className="card grid gap-2 p-2 md:grid-cols-[1fr_1.1fr]">
        <div className="stage relative hidden min-h-[560px] overflow-hidden md:block">
          <Image src="/brand/agent.webp" alt="" fill sizes="520px" loading="eager" className="object-cover object-top [mask-image:linear-gradient(to_top,transparent,black_35%)]" />
          <p className="absolute bottom-8 left-8 right-8 text-3xl font-semibold leading-tight tracking-[-0.03em]">Sua próxima conta, entregue no painel.</p>
        </div>
        <div className="flex flex-col justify-center px-4 py-10 sm:px-10">
          <h1 className="text-4xl font-semibold leading-none">{title}</h1>
          <p className="mb-8 mt-3 text-mute">{lead}</p>
          <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-card-2" />}>
            <WithNext searchParams={searchParams} render={(next) => (
              <>
                {form(next)}
                <p className="mt-6 text-center text-sm text-mute">
                  {switchText}{" "}
                  <Link href={`${switchHref}?next=${encodeURIComponent(next)}`} className="font-medium text-pink-soft hover:underline">
                    {switchLabel}
                  </Link>
                </p>
              </>
            )} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
