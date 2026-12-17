import Link from "next/link";
import { signOutAction } from "@/app/(auth)/actions";
import { buttonClass } from "@/components/ui/button";
import { getSessionUser } from "@/server/auth";

export async function HeaderAccount() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <>
        <Link href="/entrar" className={buttonClass("quiet", "sm", "hidden px-3 text-[15px] sm:inline-flex")}>
          Entrar
        </Link>
        <Link href="/criar-conta" className={buttonClass("primary", "sm", "h-11 px-5")}>
          Criar conta
        </Link>
      </>
    );
  }
  return (
    <>
      <form action={signOutAction} className="hidden sm:block">
        <button type="submit" className={buttonClass("quiet", "sm", "px-3 text-[15px]")}>
          Sair
        </button>
      </form>
      <Link href="/painel" className={buttonClass("primary", "sm", "h-11 px-5")}>
        Meus pedidos
      </Link>
    </>
  );
}
