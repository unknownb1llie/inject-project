import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[1320px] px-3 pt-10 sm:px-4">
      <div className="card stage grid place-items-center gap-5 px-6 py-24 text-center">
        <p className="text-[clamp(4rem,12vw,9rem)] font-semibold leading-none tracking-[-0.06em]">404</p>
        <p className="max-w-sm text-lg text-white/80">Essa página não existe ou a conta já saiu do estoque.</p>
        <Link href="/" className={buttonClass("light", "md")}>
          Voltar para o início
        </Link>
      </div>
    </div>
  );
}
