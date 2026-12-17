import Link from "next/link";
import { signOutAction } from "@/app/(auth)/actions";
import { buttonClass } from "@/components/ui/button";
import { getSessionUser } from "@/server/auth";

const quiet = buttonClass("quiet", "sm", "h-9 px-3 text-[15px]");

export async function HeaderAccount() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <>
        <Link href="/entrar" className={quiet}>
          Entrar
        </Link>
        <Link href="/criar-conta" className={buttonClass("primary", "sm")}>
          Criar conta
        </Link>
      </>
    );
  }
  return (
    <>
      <form action={signOutAction} className="hidden sm:block">
        <button type="submit" className={quiet}>
          Sair
        </button>
      </form>
      <Link href="/painel" className={buttonClass("primary", "sm")}>
        Meus pedidos
      </Link>
    </>
  );
}
