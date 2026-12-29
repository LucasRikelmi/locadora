import { useQuery } from "@tanstack/react-query"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useMemo, type CSSProperties } from "react"
import { Link, useSearchParams } from "react-router"

import { contratos as consultaContratos, veiculos as consultaVeiculos } from "@/api/consultas"
import type { Contrato, Veiculo } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { Placa } from "@/components/Placa"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { diaEHora, inicioDoDia, isoDia, plural, somarDias } from "@/lib/formato"
import { barrasDaAgenda, estaAtrasado, type Barra } from "@/lib/locacao"
import { cn } from "@/lib/utils"
import { FichaDoContrato } from "./FichaDoContrato"

const DIAS = 14
const DIAS_ANTES = 3
const DIA_DE_HOJE = "[aria-current=date]"
const SEMANA = new Intl.DateTimeFormat("pt-BR", { weekday: "short" })
const MES = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" })

const COR: Record<Barra["tipo"], string> = {
  aberto: "bg-primary text-primary-foreground",
  atrasado: "bg-destructive text-white dark:text-[#2b0400]",
  encerrado: "bg-encerrado text-encerrado-texto",
}

export default function Agenda() {
  const [params, setParams] = useSearchParams()
  const frota = useQuery(consultaVeiculos)
  const contratos = useQuery(consultaContratos)

  const agora = new Date()
  const pedido = params.get("inicio")
  const inicio = lerDia(pedido) ?? somarDias(inicioDoDia(agora), -DIAS_ANTES)

  if (frota.isPending || contratos.isPending) return <Carregando />
  if (frota.isError || contratos.isError) {
    const erro = frota.error ?? contratos.error!
    return <Falhou erro={erro} tentarDeNovo={() => void Promise.all([frota.refetch(), contratos.refetch()])} />
  }

  const mudar = (chave: string, valor: string | null) =>
    setParams((p) => {
      if (valor === null) p.delete(chave)
      else p.set(chave, valor)
      return p
    })

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight">Agenda da frota</h1>
          <Resumo frota={frota.data} contratos={contratos.data} agora={agora} />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Semana anterior" onClick={() => mudar("inicio", isoDia(somarDias(inicio, -7)))}>
            <ChevronLeftIcon />
          </Button>
          <Button variant="outline" onClick={() => mudar("inicio", null)} disabled={!pedido}>Hoje</Button>
          <Button variant="outline" size="icon" aria-label="Próxima semana" onClick={() => mudar("inicio", isoDia(somarDias(inicio, 7)))}>
            <ChevronRightIcon />
          </Button>
        </div>
      </div>

      {frota.data.length === 0 ? (
        <Empty className="mt-6 bg-card">
          <EmptyHeader>
            <EmptyTitle>Nenhum carro na frota</EmptyTitle>
            <EmptyDescription>Cadastre o primeiro veículo na tela <Link to="/frota">Frota</Link>.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Quadro frota={frota.data} contratos={contratos.data} inicio={inicio} agora={agora} aoAbrir={(id) => mudar("contrato", String(id))} />
      )}

      <FichaDoContrato
        contrato={contratos.data.find((c) => String(c.id) === params.get("contrato"))}
        aoFechar={() => mudar("contrato", null)}
      />
    </>
  )
}

function Resumo({ frota, contratos, agora }: { frota: Veiculo[]; contratos: Contrato[]; agora: Date }) {
  const conta = { DISPONIVEL: 0, ALUGADO: 0, MANUTENCAO: 0 }
  for (const v of frota) conta[v.status]++
  const atrasados = contratos.filter((c) => estaAtrasado(c, agora)).length
  return (
    <p className="text-muted-foreground">
      {plural(conta.DISPONIVEL, "carro disponível", "carros disponíveis")}, {plural(conta.ALUGADO, "alugado", "alugados")} e{" "}
      {conta.MANUTENCAO} na oficina.
      {atrasados > 0 ? (
        <strong className="font-bold text-destructive"> {plural(atrasados, "devolução atrasada", "devoluções atrasadas")}.</strong>
      ) : null}
    </p>
  )
}

interface QuadroProps {
  frota: Veiculo[]
  contratos: Contrato[]
  inicio: Date
  agora: Date
  aoAbrir: (id: number) => void
}

function Quadro({ frota, contratos, inicio, agora, aoAbrir }: QuadroProps) {
  const hoje = isoDia(agora)
  const dias = Array.from({ length: DIAS }, (_, i) => somarDias(inicio, i))
  const ordenada = useMemo(() => frota.toSorted((a, b) => nomeDo(a).localeCompare(nomeDo(b), "pt-BR")), [frota])
  const posicaoDeHoje = dias.findIndex((d) => isoDia(d) === hoje)
  const colunas = { "--dias": DIAS } as CSSProperties

  return (
    <div className="mt-6 rounded-xl bg-card [clip-path:inset(0_round_18px)]">
    <div ref={mostrarHoje} className="overflow-x-auto bg-card" tabIndex={0} role="region" aria-label="Quadro de locações por dia">
      <table className="w-full min-w-[68rem] table-fixed border-collapse" style={colunas}>
        <caption className="pt-3 pb-1 text-left font-semibold">
          <span className="sticky left-0 inline-block px-4 first-letter:uppercase">
            {MES.formatRange(inicio, somarDias(inicio, DIAS - 1))}
          </span>
        </caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-32 bg-card px-4 text-left align-bottom text-sm font-semibold sm:w-64">
              <span className="sr-only sm:not-sr-only">Veículo</span>
            </th>
            {dias.map((d) => {
              const eHoje = isoDia(d) === hoje
              return (
                <th
                  key={isoDia(d)}
                  scope="col"
                  aria-current={eHoje ? "date" : undefined}
                  className={cn("pt-2 pb-1 text-center font-normal", eHoje && "text-farol")}
                >
                  <span className="block text-xs">{eHoje ? "hoje" : SEMANA.format(d).replace(".", "")}</span>
                  <span className="block text-xl leading-tight font-bold tabular-nums">{d.getDate()}</span>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {ordenada.map((v) => (
            <Linha
              key={v.id}
              veiculo={v}
              dias={dias}
              hoje={posicaoDeHoje}
              barras={barrasDaAgenda(contratos, v, inicio, DIAS, agora)}
              agora={agora}
              aoAbrir={aoAbrir}
            />
          ))}
        </tbody>
      </table>
    </div>
    </div>
  )
}

interface LinhaProps {
  veiculo: Veiculo
  dias: Date[]
  hoje: number
  barras: Barra[]
  agora: Date
  aoAbrir: (id: number) => void
}

function Linha({ veiculo, dias, hoje, barras, agora, aoAbrir }: LinhaProps) {
  const primeiroLivre = hoje >= 0 ? hoje : dias[0] > agora ? 0 : DIAS
  const largura = 100 / DIAS
  return (
    <tr className="border-t">
      <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-normal sm:px-4">
        <span className="flex items-center gap-3">
          <Placa>{veiculo.placa}</Placa>
          <span className="hidden min-w-0 sm:block">
            <span className="block truncate font-semibold">{nomeDo(veiculo)}</span>
            <span className="block truncate text-sm text-muted-foreground">{veiculo.modelo?.categoria?.nome}</span>
          </span>
        </span>
      </th>
      <td colSpan={DIAS} className="relative h-14 p-0">
        <div aria-hidden="true" className="absolute inset-0 grid grid-cols-[repeat(var(--dias),minmax(0,1fr))]">
          {dias.map((d, i) => (
            <span key={isoDia(d)} className={cn(i === hoje ? "bg-accent" : fimDeSemana(d) && "bg-muted/60")} />
          ))}
        </div>

        {veiculo.status === "DISPONIVEL"
          ? dias.slice(primeiroLivre).map((d, i) => (
              <Link
                key={isoDia(d)}
                to={`/locacao?veiculo=${veiculo.id}&retirada=${isoDia(d)}`}
                aria-label={`Alugar ${veiculo.placa} a partir de ${d.toLocaleDateString("pt-BR")}`}
                tabIndex={i === 0 ? 0 : -1}
                data-primeiro={i === 0 ? "" : undefined}
                style={{ left: `${(primeiroLivre + i) * largura}%`, width: `${largura}%` }}
                className="group absolute inset-y-0 grid place-items-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
              >
                <span className="rounded-md bg-primary px-1.5 pt-1 pb-0.5 text-xs font-semibold text-primary-foreground opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:group-data-primeiro:opacity-100">
                  Alugar
                </span>
              </Link>
            ))
          : null}

        {veiculo.status === "MANUTENCAO" && primeiroLivre < DIAS ? (
          <span
            style={{ left: `${primeiroLivre * largura}%` }}
            className="faixa-oficina absolute inset-y-2.5 right-0 flex items-center rounded-l-full px-2.5"
          >
            <span className="rounded-full bg-[#1c2536] px-2.5 pt-1 pb-0.5 text-sm font-semibold text-[#ffd27a]">Na oficina</span>
          </span>
        ) : null}

        {barras.map(({ contrato, inicio, largura: w, tipo }) => (
          <button
            key={contrato.id}
            type="button"
            onClick={() => aoAbrir(contrato.id)}
            title={descrever(contrato, tipo)}
            aria-label={descrever(contrato, tipo)}
            style={{ left: `${inicio}%`, width: `${w}%` }}
            className={cn(
              "absolute inset-y-2.5 flex items-center overflow-clip rounded-full px-3.5 pt-0.5 text-left text-sm font-semibold hover:brightness-90 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-ring",
              COR[tipo],
            )}
          >
            {/* Ao rolar no celular, o nome para ao lado da coluna de placas. */}
            <span className="sticky left-34 max-w-full truncate sm:left-66">{contrato.cliente.nome}</span>
          </button>
        ))}
      </td>
    </tr>
  )
}

/** No celular o quadro rola: começa com o dia de hoje à vista, logo depois da placa. */
function mostrarHoje(quadro: HTMLDivElement | null) {
  const hoje = quadro?.querySelector<HTMLElement>(DIA_DE_HOJE)
  const placas = quadro?.querySelector<HTMLElement>("thead th")
  if (quadro && hoje && placas) quadro.scrollLeft = hoje.offsetLeft - placas.offsetWidth
}

const nomeDo = (v: Veiculo) => v.modelo?.nome ?? "Modelo não informado"
const fimDeSemana = (d: Date) => d.getDay() === 0 || d.getDay() === 6

function descrever(c: Contrato, tipo: Barra["tipo"]) {
  const l = c.listaLocacao[0]
  if (tipo === "encerrado") return `${c.cliente.nome}, contrato ${c.id}, encerrado`
  return `${c.cliente.nome}, contrato ${c.id}, ${tipo === "atrasado" ? "deveria voltar" : "volta"} em ${diaEHora(l.dataDevolucao)}`
}

function lerDia(texto: string | null) {
  if (!texto || !/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null
  const d = new Date(`${texto}T00:00`)
  return Number.isNaN(d.getTime()) ? null : d
}
