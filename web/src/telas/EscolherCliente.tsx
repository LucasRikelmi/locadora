import { ChevronsUpDownIcon, PlusIcon } from "lucide-react"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { useSalvarCliente } from "@/api/consultas"
import type { Cliente } from "@/api/tipos"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"
import { contem } from "@/lib/busca"

interface Props {
  clientes: Cliente[]
  escolhido: Cliente | null
  aoEscolher: (c: Cliente) => void
  invalido: boolean
}

export function EscolherCliente({ clientes, escolhido, aoEscolher, invalido }: Props) {
  const [aberto, setAberto] = useState(false)
  const [cadastrando, setCadastrando] = useState(false)

  return (
    <>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button id="cliente" type="button" variant="outline" role="combobox" aria-expanded={aberto} aria-invalid={invalido} className="justify-between border-input font-normal">
            <span className="truncate">{escolhido ? `${escolhido.nome}, CPF ${escolhido.cpf}` : "Buscar por nome ou CPF"}</span>
            <ChevronsUpDownIcon data-icon="inline-end" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
          <Command filter={(_, busca, palavras) => (contem(palavras ?? [], busca) ? 1 : 0)}>
            <CommandInput placeholder="Nome ou CPF…" />
            <CommandList>
              <CommandEmpty>Ninguém com esse nome ou CPF.</CommandEmpty>
              <CommandGroup>
                {clientes.map((c) => (
                  <CommandItem
                    key={c.id} value={String(c.id)} keywords={[c.nome, c.cpf ?? "", (c.cpf ?? "").replace(/\D/g, "")]}
                    onSelect={() => { aoEscolher(c); setAberto(false) }}
                  >
                    <span className="truncate font-semibold">{c.nome}</span>
                    <span className="ml-auto text-muted-foreground tabular-nums">{c.cpf}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
            <CommandSeparator />
            <div className="p-1">
              <Button type="button" variant="ghost" className="w-full justify-start" onClick={() => { setAberto(false); setCadastrando(true) }}>
                <PlusIcon data-icon="inline-start" />
                Cadastrar cliente
              </Button>
            </div>
          </Command>
        </PopoverContent>
      </Popover>

      <Dialog open={cadastrando} onOpenChange={setCadastrando}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cadastrar cliente</DialogTitle>
            <DialogDescription>O básico para abrir o contrato agora.</DialogDescription>
          </DialogHeader>
          <NovoCliente aoSalvar={(c) => { aoEscolher(c); setCadastrando(false) }} />
        </DialogContent>
      </Dialog>
    </>
  )
}

function NovoCliente({ aoSalvar }: { aoSalvar: (c: Cliente) => void }) {
  const salvar = useSalvarCliente()

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    // O diálogo está dentro do formulário da locação na árvore do React:
    // sem isto, salvar o cliente também abriria o contrato.
    e.stopPropagation()
    const dados = new FormData(e.currentTarget)
    const texto = (campo: string) => String(dados.get(campo) ?? "").trim()
    salvar.mutate(
      {
        nome: texto("nome"),
        cpf: texto("cpf").replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4"),
        cnh: texto("cnh"),
        contato: { celular: texto("celular"), email: texto("email") },
      },
      {
        onSuccess: (c) => {
          toast.success(`${c.nome} cadastrado`)
          aoSalvar(c)
        },
      },
    )
  }

  return (
    <form onSubmit={enviar} autoComplete="off">
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor="nome">Nome completo</FieldLabel>
          <Input id="nome" name="nome" maxLength={120} required />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <Field>
            <FieldLabel htmlFor="cpf">CPF</FieldLabel>
            <Input id="cpf" name="cpf" inputMode="numeric" pattern="[0-9]{3}\.?[0-9]{3}\.?[0-9]{3}-?[0-9]{2}" title="Os 11 números do CPF" maxLength={14} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="cnh">CNH</FieldLabel>
            <Input id="cnh" name="cnh" inputMode="numeric" pattern="[0-9]{11}" title="Os 11 números do registro da CNH" maxLength={11} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="celular">Celular</FieldLabel>
            <Input id="celular" name="celular" type="tel" maxLength={20} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="email">E-mail</FieldLabel>
            <Input id="email" name="email" type="email" spellCheck={false} maxLength={120} />
          </Field>
        </div>
        {salvar.error ? <FieldError>{salvar.error.message}</FieldError> : null}
        <Button type="submit" size="lg" disabled={salvar.isPending}>
          {salvar.isPending ? <Spinner data-icon="inline-start" /> : null}
          Cadastrar cliente
        </Button>
      </FieldGroup>
    </form>
  )
}
