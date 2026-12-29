import { useQuery } from "@tanstack/react-query"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useDeferredValue, useState } from "react"
import { Link, useSearchParams } from "react-router"
import { toast } from "sonner"

import { useLiberarVeiculo, veiculos as consulta } from "@/api/consultas"
import type { StatusVeiculo, Veiculo } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { Placa } from "@/components/Placa"
import { SituacaoVeiculo } from "@/components/Situacao"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { km, moeda } from "@/lib/formato"
import { contem } from "@/lib/busca"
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
        <div className="mt-4 rounded-md border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Placa</TableHead>
                <TableHead>Modelo</TableHead>
                <TableHead className="max-md:hidden">Situação</TableHead>
                <TableHead className="max-md:hidden">Cor</TableHead>
                <TableHead className="text-right max-md:hidden">Rodados</TableHead>
                <TableHead className="text-right max-md:hidden">Diária</TableHead>
                <TableHead className="pr-4"><span className="sr-only">Ações</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visiveis.map((v) => <Linha key={v.id} veiculo={v} podeGerir={podeGerir} aoEditar={() => setEditando(v)} />)}
            </TableBody>
          </Table>
        </div>
      )}

      <FormVeiculo veiculo={editando} aoFechar={() => setEditando(null)} />
    </>
  )
}

function Linha({ veiculo: v, podeGerir, aoEditar }: { veiculo: Veiculo; podeGerir: boolean; aoEditar: () => void }) {
  const liberar = useLiberarVeiculo()
  return (
    <TableRow>
      <TableCell className="pl-4"><Placa>{v.placa}</Placa></TableCell>
      <TableCell>
        <span className="block font-semibold max-md:max-w-28 max-md:truncate">{v.modelo?.nome}</span>
        <span className="text-sm text-muted-foreground max-md:hidden">
          {v.modelo?.marca?.nome} {v.modelo?.ano}
        </span>
        <span className="text-sm md:hidden"><SituacaoVeiculo status={v.status} /></span>
      </TableCell>
      <TableCell className="max-md:hidden"><SituacaoVeiculo status={v.status} /></TableCell>
      <TableCell className="max-md:hidden">{v.cor}</TableCell>
      <TableCell className="text-right tabular-nums max-md:hidden">{km(v.km ?? 0)}</TableCell>
      <TableCell className="text-right tabular-nums max-md:hidden">{moeda(v.modelo?.categoria?.valorLocacao ?? 0)}</TableCell>
      <TableCell className="pr-4">
        <div className="flex justify-end gap-1 max-md:flex-col max-md:items-end">
          {v.status === "DISPONIVEL" ? (
            <Button asChild variant="outline" size="sm"><Link to={`/locacao?veiculo=${v.id}`}>Alugar</Link></Button>
          ) : null}
          {podeGerir && v.status === "MANUTENCAO" ? (
            <Button
              variant="outline" size="sm" disabled={liberar.isPending}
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
          {podeGerir ? (
            <Button variant="ghost" size="sm" onClick={aoEditar}>Editar</Button>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  )
}
