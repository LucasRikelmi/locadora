import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "react-router"

import { contratos as consulta } from "@/api/consultas"
import type { Contrato } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { Placa } from "@/components/Placa"
import { SituacaoContrato } from "@/components/Situacao"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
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
        <div className="mt-6 rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Veículo</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="max-md:hidden">Situação</TableHead>
                <TableHead className="max-md:hidden">Retirada</TableHead>
                <TableHead className="max-md:hidden">Devolução</TableHead>
                <TableHead className="text-right max-md:hidden">Valor</TableHead>
                <TableHead className="pr-4"><span className="sr-only">Ações</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>{visiveis.map((c) => <Linha key={c.id} contrato={c} aoAbrir={abrir} />)}</TableBody>
          </Table>
        </div>
      )}

      <FichaDoContrato contrato={data.find((c) => String(c.id) === params.get("contrato"))} aoFechar={() => abrir(null)} />
    </>
  )
}

function Linha({ contrato: c, aoAbrir }: { contrato: Contrato; aoAbrir: (id: number) => void }) {
  const locacao = c.listaLocacao[0]
  const tipo = c.status !== "ABERTO" ? "encerrado" : estaAtrasado(c, new Date()) ? "atrasado" : "aberto"
  return (
    <TableRow>
      <TableCell className="pl-4"><Placa>{veiculoDe(c)?.placa ?? "?"}</Placa></TableCell>
      <TableCell className="max-w-64 max-md:max-w-36">
        <span className="block truncate font-semibold">{c.cliente.nome}</span>
        <span className="text-sm md:hidden"><SituacaoContrato tipo={tipo} /></span>
      </TableCell>
      <TableCell className="max-md:hidden"><SituacaoContrato tipo={tipo} /></TableCell>
      <TableCell className="tabular-nums max-md:hidden">{diaEHora(locacao.dataRetirada)}</TableCell>
      <TableCell className="tabular-nums max-md:hidden">{diaEHora(c.dataDevolucaoReal ?? locacao.dataDevolucao)}</TableCell>
      <TableCell className="text-right tabular-nums max-md:hidden">{moeda(c.valorTotal)}</TableCell>
      <TableCell className="pr-4 text-right">
        <Button variant={c.status === "ABERTO" ? "outline" : "ghost"} size="sm" onClick={() => aoAbrir(c.id)}>
          {c.status === "ABERTO" ? "Devolver" : "Ver"}
          <span className="sr-only"> contrato {c.id}</span>
        </Button>
      </TableCell>
    </TableRow>
  )
}
