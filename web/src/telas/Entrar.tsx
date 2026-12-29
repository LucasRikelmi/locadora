import { useMutation } from "@tanstack/react-query"
import type { FormEvent } from "react"

import { chamar, guardarSessao } from "@/api/cliente"
import type { Sessao } from "@/api/tipos"
import { EstradaNoturna } from "@/components/EstradaNoturna"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

// Só a versão pública é construída com VITE_DEMO: a senha dela é conhecida e o banco volta ao original todo dia.
const DEMO = import.meta.env.VITE_DEMO === "sim"

export function Entrar() {
  const entrar = useMutation({
    mutationFn: (credenciais: { login: string; senha: string }) => chamar<Sessao>("POST", "/auth/login", credenciais),
    onSuccess: guardarSessao,
  })

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const dados = new FormData(e.currentTarget)
    entrar.mutate({ login: String(dados.get("login")).trim(), senha: String(dados.get("senha")) })
  }

  return (
    <main className="dark relative isolate grid min-h-dvh items-end overflow-hidden bg-background text-foreground sm:items-center">
      <EstradaNoturna className="absolute inset-0 -z-10 size-full" />
      <div className="w-full p-4 sm:max-w-md sm:pl-10 lg:pl-16">
        <form onSubmit={enviar} className="rounded-xl border bg-card p-6 sm:p-8">
          <FieldGroup>
            <div className="flex items-center gap-4">
              <span aria-hidden="true" className="grid size-12 place-items-center rounded-lg bg-primary pt-1 text-xl font-extrabold text-primary-foreground">LV</span>
              <h1 className="pt-1 text-2xl leading-tight font-extrabold tracking-tight">Entrar na locadora</h1>
            </div>
            <Field>
              <FieldLabel htmlFor="login">Usuário</FieldLabel>
              <Input id="login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} defaultValue={DEMO ? "gestor" : undefined} required />
            </Field>
            <Field>
              <FieldLabel htmlFor="senha">Senha</FieldLabel>
              <Input id="senha" name="senha" type="password" autoComplete="current-password" defaultValue={DEMO ? "locadora-demo" : undefined} required />
            </Field>
            {entrar.error ? <FieldError>{entrar.error.message}</FieldError> : null}
            <Button type="submit" size="lg" disabled={entrar.isPending}>
              {entrar.isPending ? <Spinner data-icon="inline-start" /> : null}
              Entrar
            </Button>
            {DEMO ? (
              <p className="text-sm text-muted-foreground">
                Demonstração com dados fictícios, restaurados todo dia. Não digite dados reais. Para ver o acesso do balcão, troque o
                usuário por <strong className="text-foreground">operador</strong>.
              </p>
            ) : null}
          </FieldGroup>
        </form>
      </div>
    </main>
  )
}
