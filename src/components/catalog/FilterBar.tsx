import Link from "next/link";
import { filterHref, type SearchParams } from "@/lib/catalog-filters";
import type { GameSlug } from "@/lib/format";

type Option = { label: string; value: string | null };
type Group = { key: string; label: string; options: Option[] };

const SORT: Group = {
  key: "sort",
  label: "Ordenar",
  options: [
    { label: "Mais recentes", value: null },
    { label: "Menor preço", value: "price_asc" },
    { label: "Maior preço", value: "price_desc" },
  ],
};

const PRICE: Group = {
  key: "max",
  label: "Preço",
  options: [{ label: "Qualquer", value: null }, ...[50, 100, 200, 500].map((v) => ({ label: `Até R$ ${v}`, value: String(v) }))],
};

const atLeast = (key: string, label: string, unit: string, steps: number[]): Group => ({
  key,
  label,
  options: [{ label: "Todas", value: null }, ...steps.map((v) => ({ label: `${v.toLocaleString("pt-BR")}+ ${unit}`, value: String(v) }))],
});

function groupsFor(game: GameSlug, regions: string[]): Group[] {
  switch (game) {
    case "valorant":
      return [
        SORT,
        PRICE,
        atLeast("skins", "Skins", "skins", [10, 25, 50, 100]),
        { key: "region", label: "Região", options: [{ label: "Todas", value: null }, ...regions.map((r) => ({ label: r, value: r }))] },
      ];
    case "steam":
      return [SORT, PRICE, atLeast("games", "Jogos", "jogos", [10, 25, 50, 100])];
    case "fortnite":
      return [SORT, PRICE, atLeast("skins", "Skins", "skins", [10, 50, 100, 200]), atLeast("vbucks", "V-Bucks", "V-Bucks", [1000, 2500, 5000])];
  }
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export function FilterBar({ game, params, regions }: { game: GameSlug; params: SearchParams; regions: string[] }) {
  const path = `/${game}`;
  const groups = groupsFor(game, regions);
  const active = groups.some((g) => g.key !== "sort" && first(params[g.key]) !== null);
  return (
    <div className="card p-2">
      {groups.map((group) => {
        const current = first(params[group.key]);
        return (
          <div key={group.key} role="group" aria-label={group.label} className="flex flex-wrap gap-1.5 px-3 py-3 [&+&]:border-t [&+&]:border-white/[0.05]">
            <span className="mb-1 w-full text-sm text-mute">{group.label}</span>
            {group.options.map((opt) => {
              const selected = current === opt.value;
              return (
                <Link
                  key={opt.label}
                  href={filterHref(path, params, { [group.key]: opt.value })}
                  scroll={false}
                  aria-current={selected ? "true" : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${selected ? "bg-bone font-medium text-ink" : "bg-white/[0.04] text-bone/80 hover:bg-white/[0.09] hover:text-bone"}`}
                >
                  {opt.label}
                </Link>
              );
            })}
          </div>
        );
      })}
      {active && (
        <div className="border-t border-white/[0.05] px-3 py-3">
          <Link href={filterHref(path, {}, params.sort ? { sort: first(params.sort) } : {})} scroll={false} className="text-sm text-pink-soft hover:underline">
            Limpar filtros
          </Link>
        </div>
      )}
    </div>
  );
}
