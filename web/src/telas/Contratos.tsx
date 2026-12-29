import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router"

import { contratos as consulta } from "@/api/consultas"
import type { Contrato } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { Carro } from "@/components/Carro"
import { Placa } from "@/components/Placa"
import { SituacaoContrato } from "@/components/Situacao"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { diaEHora, moeda } from "@/lib/formato"
import { estaAtrasado, previstaDe, veiculoDe } from "@/lib/locacao"
import { FichaDoContrato } from "./FichaDoContrato"

const FILTROS = [
  { valor: "abertos", texto: "Em andamento" },
  { valor: "encerrados", texto: "Encerrados" },
  { valor: "todos", texto: "Todos" },
]

export default function Contratos() {
  const [params, setParams] = useSearchParams()
  const { data, error, isPending, refetch } = useQuery(consulta)
  const filtro = params.get("mostrar") ?? "abertos"

  if (isPending) return <Carregando />
  if (error) return <Falhou erro={error} tentarDeNovo={() => void refetch()} />

  const abrir = (id: number | null) =>
    setParams((p) => {
      if (id === null) p.delete("contrato")
      else p.set("contrato", String(id))
      return p
    })
  const visiveis = data
    .filter((c) => filtro === "todos" || (c.status === "ABERTO") === (filtro === "abertos"))
    // Em andamento: quem volta primeiro no topo. Nos demais, o mais recente.
    .toSorted((a, b) => (filtro === "abertos" ? previstaDe(a).getTime() - previstaDe(b).getTime() : b.id - a.id))

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight">Contratos</h1>
        <ToggleGroup
          type="single" variant="outline" aria-label="Mostrar contratos" className="bg-card"
          value={filtro} onValueChange={(v) => v && setParams({ mostrar: v })}
        >
          {FILTROS.map((f) => <ToggleGroupItem key={f.valor} value={f.valor}>{f.texto}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>

      {visiveis.length === 0 ? (
        <Empty className="mt-6 bg-card">
          <EmptyHeader>
            <EmptyTitle>Nenhum contrato aqui</EmptyTitle>
            <EmptyDescription>Abra um pela agenda, no dia em que o carro sai, ou em Nova locação.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="mt-6 flex flex-col gap-2">
          {visiveis.map((c) => <Linha key={c.id} contrato={c} aoAbrir={abrir} />)}
        </ul>
      )}

      <FichaDoContrato contrato={data.find((c) => String(c.id) === params.get("contrato"))} aoFechar={() => abrir(null)} />
    </>
  )
}

function Linha({ contrato: c, aoAbrir }: { contrato: Contrato; aoAbrir: (id: number) => void }) {
  const locacao = c.listaLocacao[0]
  const veiculo = veiculoDe(c)
  const tipo = c.status !== "ABERTO" ? "encerrado" : estaAtrasado(c, new Date()) ? "atrasado" : "aberto"
  return (
    <li className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-xl bg-card px-4 py-4 sm:px-5 lg:grid-cols-[6rem_minmax(0,1.2fr)_minmax(0,1.5fr)_7rem_6rem] lg:gap-x-6">
      {veiculo ? <Carro veiculo={veiculo} aceso={c.status === "ABERTO"} /> : <span />}
      <div className="min-w-0 max-lg:col-span-2">
        <p className="truncate text-lg leading-snug font-bold">{c.cliente.nome}</p>
        <p className="truncate text-sm text-muted-foreground">{veiculo?.modelo?.nome}, contrato {c.id}</p>
      </div>
      <div className="col-span-2 col-start-1 row-start-2 text-sm lg:col-span-1 lg:col-start-auto lg:row-start-auto">
        <p className="font-semibold"><SituacaoContrato tipo={tipo} /></p>
        <p className="text-muted-foreground tabular-nums">
          De {diaEHora(locacao.dataRetirada)} <span className="whitespace-nowrap">a {diaEHora(c.dataDevolucaoReal ?? locacao.dataDevolucao)}</span>
        </p>
        <p className="mt-1 font-semibold tabular-nums lg:hidden">{moeda(c.valorTotal)}</p>
      </div>
      <div className="flex flex-col items-end gap-1 max-lg:hidden">
        <span className="font-bold tabular-nums">{moeda(c.valorTotal)}</span>
        <Placa>{veiculo?.placa ?? "?"}</Placa>
      </div>
      <Button className="max-lg:col-start-3 max-lg:row-start-2" variant={c.status === "ABERTO" ? "secondary" : "ghost"} size="sm" onClick={() => aoAbrir(c.id)}>
        {c.status === "ABERTO" ? "Devolver" : "Ver"}
        <span className="sr-only"> contrato {c.id}</span>
      </Button>
    </li>
  )
}
