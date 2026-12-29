import { useQuery } from "@tanstack/react-query"
import { DownloadIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useSearchParams } from "react-router"

import { movimentos as consultaMovimentos } from "@/api/consultas"
import type { Contrato } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { BotaoImprimir, CabecalhoDoPapel, Papel } from "@/components/Papel"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { baixar, csv } from "@/lib/csv"
import { dataEHora, dia, isoDia, moeda, PAGAMENTO, plural } from "@/lib/formato"
import { contratosDoPeriodo, somar } from "@/lib/financeiro"
import { estaAtrasado } from "@/lib/locacao"

export function Relatorios({ contratos }: { contratos: Contrato[] }) {
  const [params, setParams] = useSearchParams()
  const hoje = new Date()
  const tipo = params.get("tipo") === "contratos" ? "contratos" : "financeiro"
  const de = params.get("de") ?? isoDia(new Date(hoje.getFullYear(), hoje.getMonth(), 1))
  const ate = params.get("ate") ?? isoDia(hoje)
  const invertido = ate < de

  // Campo de data apagado volta ao padrão.
  const mudar = (chave: string, valor: string) =>
    setParams((p) => {
      if (valor) p.set(chave, valor)
      else p.delete(chave)
      return p
    }, { replace: true })

  return (
    <>
      <div className="print:hidden">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Relatórios</h1>
        <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-3">
          <ToggleGroup type="single" variant="outline" aria-label="Relatório" className="bg-card" value={tipo} onValueChange={(v) => v && mudar("tipo", v)}>
            <ToggleGroupItem value="financeiro">Entradas e saídas</ToggleGroupItem>
            <ToggleGroupItem value="contratos">Contratos</ToggleGroupItem>
          </ToggleGroup>
          <Field className="w-40">
            <FieldLabel htmlFor="de">De</FieldLabel>
            <Input id="de" type="date" className="bg-card" max={ate} value={de} onChange={(e) => mudar("de", e.target.value)} />
          </Field>
          <Field className="w-40">
            <FieldLabel htmlFor="ate">Até</FieldLabel>
            <Input id="ate" type="date" className="bg-card" min={de} value={ate} onChange={(e) => mudar("ate", e.target.value)} />
          </Field>
        </div>
      </div>
      {invertido
        ? <p role="alert" className="mt-6 font-semibold text-destructive">A data final precisa ser igual ou depois da inicial.</p>
        : tipo === "contratos"
          ? <RelatorioDeContratos contratos={contratosDoPeriodo(contratos, de, ate)} de={de} ate={ate} agora={hoje} />
          : <RelatorioFinanceiro de={de} ate={ate} />}
    </>
  )
}

const periodo = (de: string, ate: string) => `${dia(de)} a ${dia(ate)}`

function RelatorioFinanceiro({ de, ate }: { de: string; ate: string }) {
  const { data, error, isPending, isPlaceholderData, refetch } = useQuery(consultaMovimentos(de, ate))
  if (isPending) return <div className="mt-6"><Carregando /></div>
  if (error) return <div className="mt-6"><Falhou erro={error} tentarDeNovo={() => void refetch()} /></div>

  const recebido = somar(data.filter((m) => m.valor > 0).map((m) => m.valor))
  const gasto = somar(data.filter((m) => m.valor < 0).map((m) => -m.valor))
  const arquivo = `financeiro-${de}-a-${ate}`
  const linhas = data.map((m) => ({
    ...m,
    oQue: m.origem === "CONTRATO" ? `Contrato ${m.contratoId}, ${m.descricao}` : `Oficina: ${m.descricao || "sem descrição"}`,
    formaEscrita: m.forma ? PAGAMENTO[m.forma] : "",
  }))

  return (
    <>
      <Acoes
        ocupado={isPlaceholderData}
        aoBaixar={() => baixar(`${arquivo}.csv`, csv([
          ["Dia", "Descrição", "Placa", "Forma de pagamento", "Valor"],
          ...linhas.map((l) => [dia(l.dia), l.oQue, l.placas, l.formaEscrita, l.valor]),
        ]))}
      />
      <Papel arquivo={arquivo}>
        <CabecalhoDoPapel titulo="Entradas e saídas" detalhe={`${periodo(de, ate)}. Emitido em ${dataEHora(new Date())}`} />
        <Totais itens={[["Recebido", moeda(recebido)], ["Oficina", moeda(gasto)], ["Saldo", moeda(somar([recebido, -gasto]))]]} />
        <Tabela vazio={linhas.length === 0} titulos={["Dia", "Descrição", "Placa", "Forma", "Valor"]}>
          {linhas.map((l, i) => (
            <Linha key={i} celulas={[dia(l.dia), l.oQue, l.placas, l.formaEscrita, moeda(l.valor)]} />
          ))}
        </Tabela>
      </Papel>
    </>
  )
}

function RelatorioDeContratos({ contratos, de, ate, agora }: { contratos: Contrato[]; de: string; ate: string; agora: Date }) {
  const arquivo = `contratos-${de}-a-${ate}`
  const linhas = contratos.map((c) => ({
    id: c.id,
    cliente: c.cliente.nome,
    placas: c.listaLocacao.map((l) => l.veiculo.placa).join(", "),
    modelos: c.listaLocacao.map((l) => l.veiculo.modelo?.nome).join(", "),
    retirada: dataEHora(c.listaLocacao[0].dataRetirada),
    prevista: dataEHora(c.listaLocacao[0].dataDevolucao),
    devolvido: c.dataDevolucaoReal ? dataEHora(c.dataDevolucaoReal) : "",
    situacao: c.status === "FECHADO" ? "Encerrado" : c.status === "CANCELADO" ? "Cancelado" : estaAtrasado(c, agora) ? "Atrasado" : "Em andamento",
    valor: c.valorTotal,
  }))
  const validos = contratos.filter((c) => c.status !== "CANCELADO")

  return (
    <>
      <Acoes
        aoBaixar={() => baixar(`${arquivo}.csv`, csv([
          ["Contrato", "Cliente", "Placa", "Modelo", "Retirada", "Devolução prevista", "Devolvido em", "Situação", "Valor"],
          ...linhas.map((l) => [String(l.id), l.cliente, l.placas, l.modelos, l.retirada, l.prevista, l.devolvido, l.situacao, l.valor]),
        ]))}
      />
      <Papel arquivo={arquivo}>
        <CabecalhoDoPapel titulo="Contratos" detalhe={`Retiradas de ${periodo(de, ate)}. Emitido em ${dataEHora(new Date())}`} />
        <Totais
          itens={[
            ["Contratos", String(contratos.length)],
            ["Em andamento", String(contratos.filter((c) => c.status === "ABERTO").length)],
            ["Valor total", moeda(somar(validos.map((c) => c.valorTotal)))],
          ]}
        />
        <Tabela vazio={linhas.length === 0} titulos={["Nº", "Cliente", "Carro", "Retirada", "Devolução", "Situação", "Valor"]}>
          {linhas.map((l) => (
            <Linha key={l.id} celulas={[l.id, l.cliente, <>{l.modelos}<br />{l.placas}</>, l.retirada, l.devolvido || l.prevista, l.situacao, moeda(l.valor)]} />
          ))}
        </Tabela>
        <p className="mt-4 text-xs text-[#4a5b75]">{plural(linhas.length, "contrato", "contratos")}. Em andamento e atrasados mostram a devolução prevista.</p>
      </Papel>
    </>
  )
}

function Acoes({ aoBaixar, ocupado }: { aoBaixar: () => void; ocupado?: boolean }) {
  return (
    <div className="mt-5 flex flex-wrap gap-2 print:hidden">
      <BotaoImprimir disabled={ocupado} />
      <Button variant="secondary" onClick={aoBaixar} disabled={ocupado}>
        <DownloadIcon data-icon="inline-start" />
        Baixar CSV
      </Button>
    </div>
  )
}

function Totais({ itens }: { itens: [string, string][] }) {
  return (
    <dl className="my-6 flex flex-wrap gap-x-12 gap-y-3">
      {itens.map(([nome, valor]) => (
        <div key={nome}>
          <dt className="text-xs text-[#4a5b75]">{nome}</dt>
          <dd className="text-lg font-bold tabular-nums">{valor}</dd>
        </div>
      ))}
    </dl>
  )
}

function Tabela({ titulos, vazio, children }: { titulos: string[]; vazio: boolean; children: ReactNode }) {
  if (vazio) return <p className="text-sm">Nada neste período.</p>
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table className="w-full text-left text-sm tabular-nums print:text-xs [&_td:last-child]:text-right [&_td:last-child]:whitespace-nowrap [&_th:last-child]:text-right">
        <thead className="border-b border-[#101b2d]">
          <tr>{titulos.map((t) => <th key={t} scope="col" className="py-2 pr-4 font-bold last:pr-0">{t}</th>)}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Linha({ celulas }: { celulas: ReactNode[] }) {
  return (
    <tr className="break-inside-avoid border-b border-[#ccd7e5]">
      {celulas.map((c, i) => <td key={i} className="py-2 pr-4 align-top last:pr-0">{c}</td>)}
    </tr>
  )
}
