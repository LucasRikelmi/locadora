import { useQuery } from "@tanstack/react-query"
import { useState, type FormEvent } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { toast } from "sonner"

import { clientes as consultaClientes, useAbrirContrato, veiculos as consultaVeiculos } from "@/api/consultas"
import type { Cliente, Veiculo } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { Carro } from "@/components/Carro"
import { Placa } from "@/components/Placa"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { diaEHora, isoDia, isoLocal, moeda, plural, somarDias } from "@/lib/formato"
import { calcularDiarias, porCategoria } from "@/lib/locacao"
import { EscolherCliente } from "./EscolherCliente"

const DIAS_PADRAO = 3

export default function NovaLocacao() {
  const frota = useQuery(consultaVeiculos)
  const clientes = useQuery(consultaClientes)

  if (frota.isPending || clientes.isPending) return <Carregando />
  if (frota.isError || clientes.isError) {
    const erro = frota.error ?? clientes.error!
    return <Falhou erro={erro} tentarDeNovo={() => void Promise.all([frota.refetch(), clientes.refetch()])} />
  }

  const disponiveis = frota.data.filter((v) => v.status === "DISPONIVEL")
  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Nova locação</h1>
      {disponiveis.length === 0 ? (
        <Empty className="mt-6 bg-card">
          <EmptyHeader>
            <EmptyTitle>Nenhum carro disponível</EmptyTitle>
            <EmptyDescription>Registre uma devolução ou libere um carro da oficina.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Formulario disponiveis={disponiveis} clientes={clientes.data} />
      )}
    </>
  )
}

function Formulario({ disponiveis, clientes }: { disponiveis: Veiculo[]; clientes: Cliente[] }) {
  const [params] = useSearchParams()
  const navegar = useNavigate()
  const abrir = useAbrirContrato()
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [semCliente, setSemCliente] = useState(false)
  const [veiculoId, setVeiculoId] = useState(params.get("veiculo") ?? "")
  const [periodo, setPeriodo] = useState(() => periodoInicial(params.get("retirada")))
  const [caucao, setCaucao] = useState("500")

  const veiculo = disponiveis.find((v) => String(v.id) === veiculoId)
  const retirada = new Date(periodo.retirada)
  const devolucao = new Date(periodo.devolucao)
  const periodoValido = devolucao > retirada

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!cliente) {
      setSemCliente(true)
      document.getElementById("cliente")?.focus()
      return
    }
    if (!veiculo || !periodoValido) return
    abrir.mutate(
      {
        cliente: { id: cliente.id },
        valorCaucao: Number(caucao),
        listaLocacao: [{ veiculo: { id: veiculo.id }, dataRetirada: periodo.retirada, dataDevolucao: periodo.devolucao }],
      },
      {
        onSuccess: (c) => {
          toast.success(`Contrato ${c.id} aberto por ${moeda(c.valorTotal)}`)
          void navegar(`/?contrato=${c.id}`)
        },
      },
    )
  }

  return (
    <form onSubmit={enviar} autoComplete="off" className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <FieldGroup className="rounded-xl bg-card p-5 sm:p-7">
        <Field data-invalid={semCliente && !cliente}>
          <FieldLabel htmlFor="cliente">Cliente</FieldLabel>
          <EscolherCliente clientes={clientes} escolhido={cliente} aoEscolher={setCliente} invalido={semCliente && !cliente} />
          {semCliente && !cliente ? <FieldError>Escolha quem vai alugar o carro.</FieldError> : null}
        </Field>
        <FieldSet>
          <FieldLegend variant="label">Veículo</FieldLegend>
          <div className="grid gap-2 sm:grid-cols-2">
            {porCategoria(disponiveis).flatMap(({ diaria, carros }) =>
              carros.map((v) => (
                <label
                  key={v.id}
                  className="grid cursor-pointer grid-cols-[6rem_minmax(0,1fr)] items-center gap-4 rounded-lg bg-muted px-4 py-3 hover:bg-accent has-checked:bg-accent has-checked:outline-2 has-checked:outline-primary has-focus-visible:outline-3 has-focus-visible:outline-ring"
                >
                  <input
                    type="radio" name="veiculo" className="sr-only" value={v.id} required
                    checked={v.id === veiculo?.id} onChange={() => setVeiculoId(String(v.id))}
                  />
                  <Carro veiculo={v} aceso={v.id === veiculo?.id} />
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{v.modelo?.nome}</span>
                    <span className="block text-sm text-muted-foreground">{v.placa}, {moeda(diaria ?? 0)}</span>
                  </span>
                </label>
              )),
            )}
          </div>
        </FieldSet>
        <div className="grid gap-7 sm:grid-cols-2 sm:gap-4">
          <Field>
            <FieldLabel htmlFor="retirada">Retirada</FieldLabel>
            <Input
              id="retirada" type="datetime-local" required value={periodo.retirada}
              onChange={(e) => setPeriodo((p) => ({ ...p, retirada: e.target.value }))}
            />
          </Field>
          <Field data-invalid={!periodoValido}>
            <FieldLabel htmlFor="devolucao">Devolução prevista</FieldLabel>
            <Input
              id="devolucao" type="datetime-local" required min={periodo.retirada} value={periodo.devolucao} aria-invalid={!periodoValido}
              onChange={(e) => setPeriodo((p) => ({ ...p, devolucao: e.target.value }))}
            />
            {periodoValido ? null : <FieldError>A devolução precisa ser depois da retirada.</FieldError>}
          </Field>
        </div>
        <Field className="sm:max-w-48">
          <FieldLabel htmlFor="caucao">Caução, em reais</FieldLabel>
          <Input id="caucao" type="number" inputMode="decimal" min={0} step="0.01" required value={caucao} onChange={(e) => setCaucao(e.target.value)} />
        </Field>
      </FieldGroup>

      <section aria-label="Resumo do contrato" className="flex flex-col gap-5 rounded-xl bg-card p-6 lg:sticky lg:top-7">
        {veiculo ? (
          <Resumo veiculo={veiculo} retirada={retirada} devolucao={devolucao} valido={periodoValido} />
        ) : (
          <p className="text-muted-foreground">Escolha o carro para ver o preço.</p>
        )}
        {abrir.error ? <FieldError>{abrir.error.message}</FieldError> : null}
        <Button type="submit" size="lg" disabled={abrir.isPending}>
          {abrir.isPending ? <Spinner data-icon="inline-start" /> : null}
          Abrir contrato
        </Button>
      </section>
    </form>
  )
}

function Resumo({ veiculo, retirada, devolucao, valido }: { veiculo: Veiculo; retirada: Date; devolucao: Date; valido: boolean }) {
  const diaria = veiculo.modelo?.categoria?.valorLocacao ?? 0
  const diarias = valido ? calcularDiarias(retirada, devolucao) : 0
  return (
    <>
      <Carro veiculo={veiculo} aceso className="max-w-64" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{veiculo.modelo?.marca?.nome} {veiculo.modelo?.nome}</p>
        <Placa>{veiculo.placa}</Placa>
      </div>
      {valido ? (
        <div aria-live="polite">
          <p className="text-4xl font-extrabold tracking-tight tabular-nums">{moeda(diaria * diarias)}</p>
          <p className="text-muted-foreground">
            {plural(diarias, "diária", "diárias")} de {moeda(diaria)}
          </p>
          <p className="mt-3">Volta em {diaEHora(devolucao)}.</p>
        </div>
      ) : null}
    </>
  )
}

function periodoInicial(dia: string | null) {
  const agora = new Date()
  // Vindo da agenda em um dia futuro, começa às 9h; hoje, começa agora.
  const futuro = dia !== null && dia > isoDia(agora) ? new Date(`${dia}T09:00`) : null
  const retirada = futuro && !Number.isNaN(futuro.getTime()) ? futuro : agora
  return { retirada: isoLocal(retirada), devolucao: isoLocal(somarDias(retirada, DIAS_PADRAO)) }
}
