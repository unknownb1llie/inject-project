import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { HeaderAccount } from "./HeaderAccount";
import { NavLinks } from "./NavLinks";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-3 z-40 px-3 sm:top-4">
      <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-2 rounded-full bg-[#1a1a1a]/75 pl-4 pr-1.5 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08),0_12px_40px_-12px_rgb(0_0_0/0.8)] backdrop-blur-xl sm:pl-5">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Inject, página inicial">
          <Image src="/brand/butterfly.png" alt="" width={28} height={21} priority />
          <span className="text-[17px] font-semibold tracking-[-0.03em]">Inject</span>
        </Link>
        <Suspense fallback={<div className="mx-auto hidden md:block" />}>
          <NavLinks />
        </Suspense>
        <div className="ml-auto flex items-center gap-1.5">
          <Suspense fallback={<span className="h-10 w-28 rounded-full bg-white/[0.04]" aria-hidden />}>
            <HeaderAccount />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
