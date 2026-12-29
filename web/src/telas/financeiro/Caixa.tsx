import { useState } from "react"
import { useSearchParams } from "react-router"

import type { Contrato, ResumoFinanceiro } from "@/api/tipos"
import { Carro } from "@/components/Carro"
import { aReceber, compararComMesAnterior, marcas, mesCurto, nomeDoMes } from "@/lib/financeiro"
import { moeda, PAGAMENTO, plural, reais } from "@/lib/formato"
import { estaAtrasado, prazo, previstaDe, valorNaDevolucao, veiculoDe } from "@/lib/locacao"
import { cn } from "@/lib/utils"
import { FichaDoContrato } from "../FichaDoContrato"
import { Legenda } from "./Legenda"

export function Caixa({ resumo, contratos }: { resumo: ResumoFinanceiro; contratos: Contrato[] }) {
  const [params, setParams] = useSearchParams()
  const agora = new Date()
  const atual = resumo.meses.at(-1)!
  const abertos = contratos
    .filter((c) => c.status === "ABERTO")
    .toSorted((a, b) => previstaDe(a).getTime() - previstaDe(b).getTime())

  const abrir = (id: number | null) =>
    setParams((p) => {
      if (id === null) p.delete("contrato")
      else p.set("contrato", String(id))
      return p
    })

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
        {atual.recebido > 0 ? `${moeda(atual.recebido)} recebidos em ${nomeDoMes(atual.mes)}` : `Nada recebido em ${nomeDoMes(atual.mes)} ainda`}
      </h1>
      <p className="mt-1 text-lg text-muted-foreground">{compararComMesAnterior(resumo, agora)}</p>

      <Meses key={resumo.meses.length} meses={resumo.meses} />

      <div className="mt-10 grid gap-x-10 gap-y-10 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="receber">
          <h2 id="receber" className="flex flex-wrap items-baseline gap-x-3 text-xl font-bold">
            A receber
            {abertos.length > 0 ? <span className="text-base font-normal text-muted-foreground">{moeda(aReceber(abertos, agora))} dos carros na rua</span> : null}
          </h2>
          {abertos.length === 0 ? <p className="mt-2 text-muted-foreground">Nenhum carro na rua.</p> : (
            <ul className="mt-3 flex flex-col gap-2">
              {abertos.map((c) => <Aberto key={c.id} contrato={c} agora={agora} aoAbrir={() => abrir(c.id)} />)}
            </ul>
          )}
        </section>
        <Formas formas={resumo.formas} />
      </div>

      <FichaDoContrato contrato={contratos.find((c) => String(c.id) === params.get("contrato"))} aoFechar={() => abrir(null)} />
    </>
  )
}

/** Um par de barras por mês. O mês escolhido acende e mostra os valores em cima. */
function Meses({ meses }: { meses: ResumoFinanceiro["meses"] }) {
  const [indice, setIndice] = useState(meses.length - 1)
  const eixo = marcas(Math.max(...meses.flatMap((m) => [m.recebido, m.oficina])))
  const topo = eixo.at(-1) || 1
  const mes = meses[indice]

  return (
    <section aria-label="Recebido e gasto por mês" className="mt-6 rounded-xl bg-asfalto p-4 text-white sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <p aria-live="polite" className="min-w-0">
          <span className="block text-lg leading-snug font-bold first-letter:uppercase">{nomeDoMes(mes.mes)} de {mes.mes.slice(0, 4)}</span>
          <span className="block text-sm text-[#a9bad3] tabular-nums">
            {moeda(mes.recebido)} recebidos, {moeda(mes.oficina)} na oficina
          </span>
        </p>
        <Legenda azul="Recebido" ambar="Gasto na oficina" />
      </div>

      <div className="mt-6 flex gap-3">
        <div aria-hidden="true" className="relative h-52 w-14 shrink-0 text-right text-xs text-[#a9bad3] tabular-nums sm:w-16">
          {eixo.map((v) => <span key={v} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${(v / topo) * 100}%` }}>{reais(v)}</span>)}
        </div>
        <div className="relative min-w-0 flex-1">
          <div aria-hidden="true" className="absolute inset-x-0 top-0 h-52">
            {eixo.slice(1).map((v) => <span key={v} className="absolute inset-x-0 h-px bg-white/10" style={{ bottom: `${(v / topo) * 100}%` }} />)}
          </div>
          <span aria-hidden="true" className="absolute inset-x-0 top-52 h-[3px] faixa-pista" />
          <ul className="relative grid auto-cols-fr grid-flow-col">
            {meses.map((m, i) => (
              <li key={m.mes}>
                <button
                  type="button" aria-pressed={i === indice}
                  aria-label={`${nomeDoMes(m.mes)}: ${moeda(m.recebido)} recebidos, ${moeda(m.oficina)} na oficina`}
                  onClick={() => setIndice(i)} onPointerEnter={() => setIndice(i)} onFocus={() => setIndice(i)}
                  className="group block w-full rounded-md focus-visible:outline-3 focus-visible:outline-[#5eb0ff]"
                >
                  <span className={cn("flex h-52 items-end justify-center gap-0.5", i !== indice && "opacity-60")}>
                    <Coluna fracao={m.recebido / topo} className="bg-entrou" />
                    <Coluna fracao={m.oficina / topo} className="bg-gasto" />
                  </span>
                  <span className={cn("block pt-3 pb-1 text-sm", i === indice ? "font-bold" : "text-[#a9bad3]", meses.length > 6 && (meses.length - 1 - i) % 3 !== 0 && "max-sm:invisible")}>
                    {mesCurto(m.mes)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

function Coluna({ fracao, className }: { fracao: number; className: string }) {
  return <span className={cn("w-[38%] max-w-6 rounded-t-[4px]", className)} style={{ height: `${fracao * 100}%`, minHeight: fracao > 0 ? 2 : 0 }} />
}

function Aberto({ contrato: c, agora, aoAbrir }: { contrato: Contrato; agora: Date; aoAbrir: () => void }) {
  const veiculo = veiculoDe(c)
  const atrasado = estaAtrasado(c, agora)
  return (
    <li>
      <button
        type="button" onClick={aoAbrir}
        className="grid w-full grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-x-4 rounded-xl bg-card px-4 py-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
      >
        {veiculo ? <Carro veiculo={veiculo} aceso /> : <span />}
        <span className="min-w-0">
          <span className="block truncate text-lg leading-snug font-bold">{c.cliente.nome}</span>
          <span className="block truncate text-sm text-muted-foreground">{veiculo?.modelo?.nome}</span>
        </span>
        <span className="text-right">
          <span className="block font-bold tabular-nums">{moeda(valorNaDevolucao(c, agora))}</span>
          <span className={cn("block text-sm", atrasado ? "font-semibold text-destructive" : "text-muted-foreground")}>{prazo(previstaDe(c), agora)}</span>
        </span>
      </button>
    </li>
  )
}

function Formas({ formas }: { formas: ResumoFinanceiro["formas"] }) {
  const total = formas.reduce((soma, f) => soma + f.valor, 0)
  const maior = Math.max(...formas.map((f) => f.valor))
  return (
    <section aria-labelledby="formas">
      <h2 id="formas" className="text-xl font-bold">Como pagaram</h2>
      {total === 0 ? <p className="mt-2 text-muted-foreground">Nenhum pagamento no período.</p> : (
        <ul className="mt-3 flex flex-col gap-5 rounded-xl bg-card p-5">
          {formas.map((f) => (
            <li key={f.tipo}>
              <p className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">{PAGAMENTO[f.tipo]}</span>
                <span className="font-bold tabular-nums">{Math.round((f.valor / total) * 100)}%</span>
              </p>
              <span aria-hidden="true" className="my-1.5 block h-2 rounded-r-[4px] bg-farol" style={{ width: `${(f.valor / maior) * 100}%` }} />
              <p className="text-sm text-muted-foreground tabular-nums">{moeda(f.valor)} em {plural(f.contratos, "contrato", "contratos")}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
