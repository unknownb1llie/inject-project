import type { Metadata } from "next";
import type { SearchParams } from "@/lib/catalog-filters";
import { signInAction } from "../actions";
import { AuthForm } from "../AuthForm";
import { AuthShell } from "../AuthShell";

export const metadata: Metadata = { title: "Entrar", robots: { index: false, follow: true } };

export default function SignInPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <AuthShell
      title="Entrar"
      lead="Acesse seus pedidos e os logins das contas que você comprou."
      switchText="Ainda não tem conta?"
      switchLabel="Criar conta"
      switchHref="/criar-conta"
      searchParams={searchParams}
      form={(next) => <AuthForm mode="sign-in" next={next} action={signInAction} />}
    />
  );
}
