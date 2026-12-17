"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GAME_NAME, GAMES } from "@/lib/format";

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Jogos"
      className="order-last -mx-3 grid h-11 w-[calc(100%+1.5rem)] grid-cols-3 border-t border-white/[0.07] sm:-mx-4 sm:w-[calc(100%+2rem)] md:order-none md:mx-0 md:ml-12 md:flex md:h-16 md:w-auto md:gap-8 md:border-t-0"
    >
      {GAMES.map((game) => {
        const active = pathname === `/${game}`;
        return (
          <Link
            key={game}
            href={`/${game}`}
            aria-current={active ? "page" : undefined}
            className={`relative flex items-center justify-center text-[15px] transition-colors duration-200 ${active ? "font-medium text-bone" : "text-mute hover:text-bone"}`}
          >
            {GAME_NAME[game]}
            <span
              aria-hidden
              className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-pink transition-opacity duration-200 ${active ? "opacity-100" : "opacity-0"}`}
            />
          </Link>
        );
      })}
    </nav>
  );
}
