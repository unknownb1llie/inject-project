import type { Metadata } from "next";
import type { SearchParams } from "@/lib/catalog-filters";
import { signUpAction } from "../actions";
import { AuthForm } from "../AuthForm";
import { AuthShell } from "../AuthShell";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false, follow: true } };

export default function SignUpPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    <AuthShell
      title="Criar conta"
      lead="Leva 20 segundos. É onde o login da conta comprada vai aparecer."
      switchText="Já tem conta?"
      switchLabel="Entrar"
      switchHref="/entrar"
      searchParams={searchParams}
      form={(next) => <AuthForm mode="sign-up" next={next} action={signUpAction} />}
    />
  );
}
