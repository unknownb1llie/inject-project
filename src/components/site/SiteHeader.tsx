import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderAccount } from "./HeaderAccount";
import { NavLinks } from "./NavLinks";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.07] bg-ink/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center px-3 sm:px-4">
        <Link href="/" className="-ml-1 flex h-16 shrink-0 items-center gap-2.5 px-1" aria-label="Inject, página inicial">
          <Image src="/brand/mark.png" alt="" width={28} height={22} priority />
          <span className="text-lg font-semibold tracking-[-0.04em]">Inject</span>
        </Link>
        <Suspense fallback={<div className="order-last h-11 w-full md:order-none md:ml-12 md:h-16 md:w-[260px]" />}>
          <NavLinks />
        </Suspense>
        <div className="ml-auto flex items-center gap-1">
          <Suspense fallback={<span className="h-9 w-36 rounded-full bg-white/[0.04]" aria-hidden />}>
            <HeaderAccount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
