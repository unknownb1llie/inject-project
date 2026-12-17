import Link from "next/link";

const TABS = [
  { id: "contas", href: "/valorant", label: "Contas" },
  { id: "gift-card", href: "/valorant/gift-card", label: "Valorant Points" },
] as const;

/** Switches between Valorant accounts and VP gift cards. */
export function ValorantTabs({ active }: { active: (typeof TABS)[number]["id"] }) {
  return (
    <nav aria-label="O que comprar" className="mb-6 inline-flex gap-1 rounded-full bg-card p-1 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]">
      {TABS.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={tab.id === active ? "page" : undefined}
          className={`rounded-full px-5 py-2.5 text-[15px] font-medium transition-colors ${tab.id === active ? "bg-bone text-ink" : "text-mute hover:text-bone"}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
