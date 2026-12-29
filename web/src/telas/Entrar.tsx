import { useMutation } from "@tanstack/react-query"
import type { FormEvent } from "react"

import { chamar, guardarSessao } from "@/api/cliente"
import type { Sessao } from "@/api/tipos"
import { Placa } from "@/components/Placa"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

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
    <main className="grid min-h-dvh bg-primary p-1.5 md:grid-cols-[3fr_2fr]">
      <div className="flex flex-col justify-between gap-10 rounded-lg border-2 border-primary-foreground p-6 text-primary-foreground sm:p-10">
        <Placa grande>LOC4D0R</Placa>
        <h1 className="max-w-[14ch] text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">
          Quem sai, quem volta e quem atrasou
        </h1>
      </div>
      <div className="mt-1.5 flex items-center rounded-lg bg-card p-6 sm:p-10 md:mt-0 md:ml-1.5">
        <form onSubmit={enviar} className="w-full max-w-sm">
          <FieldGroup>
            <h2 className="text-2xl font-bold">Entrar na locadora</h2>
            <Field>
              <FieldLabel htmlFor="login">Usuário</FieldLabel>
              <Input id="login" name="login" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
            </Field>
            <Field>
              <FieldLabel htmlFor="senha">Senha</FieldLabel>
              <Input id="senha" name="senha" type="password" autoComplete="current-password" required />
            </Field>
            {entrar.error ? <FieldError>{entrar.error.message}</FieldError> : null}
            <Button type="submit" size="lg" disabled={entrar.isPending}>
              {entrar.isPending ? <Spinner data-icon="inline-start" /> : null}
              Entrar
            </Button>
          </FieldGroup>
        </form>
      </div>
    </main>
  )
}
