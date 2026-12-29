import { useQuery } from "@tanstack/react-query"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useDeferredValue, useState } from "react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"

import { useLiberarVeiculo, veiculos as consulta } from "@/api/consultas"
import type { StatusVeiculo, Veiculo } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { Carro } from "@/components/Carro"
import { Placa } from "@/components/Placa"
import { SituacaoVeiculo } from "@/components/Situacao"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { km, moeda } from "@/lib/formato"
import { contem } from "@/lib/busca"
import { porCategoria } from "@/lib/locacao"
import { usePodeGerir } from "@/sessao"
import { FormVeiculo } from "./FormVeiculo"

const FILTROS: { valor: StatusVeiculo | "TODOS"; texto: string }[] = [
  { valor: "TODOS", texto: "Todos" },
  { valor: "DISPONIVEL", texto: "Disponíveis" },
  { valor: "ALUGADO", texto: "Alugados" },
  { valor: "MANUTENCAO", texto: "Na oficina" },
]

export default function Frota() {
  const podeGerir = usePodeGerir()
  const [params, setParams] = useSearchParams()
  const { data, error, isPending, refetch } = useQuery(consulta)
  const [editando, setEditando] = useState<Veiculo | "novo" | null>(null)
  const filtro = params.get("situacao") ?? "TODOS"
  const busca = params.get("busca") ?? ""
  const buscaAdiada = useDeferredValue(busca)

  if (isPending) return <Carregando />
  if (error) return <Falhou erro={error} tentarDeNovo={() => void refetch()} />

  const mudar = (chave: string, valor: string) =>
    setParams((p) => {
      if (valor && valor !== "TODOS") p.set(chave, valor)
      else p.delete(chave)
      return p
    }, { replace: true })

  const visiveis = data
    .filter((v) => filtro === "TODOS" || v.status === filtro)
    .filter((v) => contem([v.placa, v.modelo?.nome, v.modelo?.marca?.nome, v.cor], buscaAdiada))
    .toSorted((a, b) => a.placa.localeCompare(b.placa))

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight">Frota</h1>
        {podeGerir ? (
          <Button onClick={() => setEditando("novo")}>
            <PlusIcon data-icon="inline-start" />
            Cadastrar veículo
          </Button>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <InputGroup className="w-full bg-card sm:w-72">
          <InputGroupInput
            type="search" name="busca" autoComplete="off" aria-label="Buscar veículo" placeholder="Placa, modelo ou cor…"
            value={busca} onChange={(e) => mudar("busca", e.target.value)}
          />
          <InputGroupAddon><SearchIcon /></InputGroupAddon>
        </InputGroup>
        <ToggleGroup
          type="single" variant="outline" aria-label="Situação" className="max-w-full overflow-x-auto bg-card"
          value={filtro} onValueChange={(v) => v && mudar("situacao", v)}
        >
          {FILTROS.map((f) => <ToggleGroupItem key={f.valor} value={f.valor}>{f.texto}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>

      {visiveis.length === 0 ? (
        <Empty className="mt-4 bg-card">
          <EmptyHeader>
            <EmptyTitle>Nenhum veículo encontrado</EmptyTitle>
            <EmptyDescription>
              {data.length === 0 ? "A frota está vazia." : "Mude a busca ou a situação para ver outros carros."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        porCategoria(visiveis).map(({ nome, diaria, carros }) => (
          <section key={nome} className="mt-8">
            <h2 className="flex flex-wrap items-baseline gap-x-3 text-xl font-bold">
              {nome}
              {diaria === null ? null : <span className="text-base font-normal text-muted-foreground">{moeda(diaria)} por dia</span>}
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {carros.map((v) => <Ficha key={v.id} veiculo={v} podeGerir={podeGerir} aoEditar={() => setEditando(v)} />)}
            </ul>
          </section>
        ))
      )}

      <FormVeiculo veiculo={editando} aoFechar={() => setEditando(null)} />
    </>
  )
}

function Ficha({ veiculo: v, podeGerir, aoEditar }: { veiculo: Veiculo; podeGerir: boolean; aoEditar: () => void }) {
  const liberar = useLiberarVeiculo()
  return (
    <li aria-label={v.placa} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-x-5 gap-y-4 rounded-xl bg-card p-5">
      <Carro veiculo={v} aceso={v.status === "ALUGADO"} />
      <div className="min-w-0">
        <p className="truncate text-lg leading-snug font-bold">{v.modelo?.nome}</p>
        <p className="text-sm text-muted-foreground">
          {v.modelo?.marca?.nome} {v.modelo?.ano}, {v.cor?.toLowerCase()}
        </p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">{km(v.km ?? 0)} rodados</p>
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Placa>{v.placa}</Placa>
        <span className="text-sm font-semibold"><SituacaoVeiculo status={v.status} /></span>
        <div className="ml-auto flex gap-1">
          {podeGerir ? <Button variant="ghost" size="sm" onClick={aoEditar}>Editar</Button> : null}
          {v.status === "DISPONIVEL" ? (
            <Button asChild variant="secondary" size="sm"><Link to={`/locacao?veiculo=${v.id}`}>Alugar</Link></Button>
          ) : null}
          {podeGerir && v.status === "MANUTENCAO" ? (
            <Button
              variant="secondary" size="sm" disabled={liberar.isPending}
              onClick={() =>
                liberar.mutate(v.id, {
                  onSuccess: () => toast.success(`${v.placa} liberado da oficina`),
                  onError: (e) => toast.error(e.message),
                })
              }
            >
              Liberar
            </Button>
          ) : null}
        </div>
      </div>
    </li>
  )
}
