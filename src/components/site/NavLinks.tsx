"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GAME_NAME, GAMES } from "@/lib/format";

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Jogos" className="mx-auto hidden items-center gap-0.5 md:flex">
      {GAMES.map((game) => {
        const active = pathname === `/${game}`;
        return (
          <Link
            key={game}
            href={`/${game}`}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-4 py-2 text-[15px] transition-colors ${active ? "bg-white/[0.08] text-bone" : "text-mute hover:text-bone"}`}
          >
            {GAME_NAME[game]}
          </Link>
        );
      })}
    </nav>
  );
}
