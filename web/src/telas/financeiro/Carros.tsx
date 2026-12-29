import type { ResumoFinanceiro, Veiculo } from "@/api/tipos"
import { Carro } from "@/components/Carro"
import { Placa } from "@/components/Placa"
import { rendaDaFrota, type RendaDoCarro } from "@/lib/financeiro"
import { moeda } from "@/lib/formato"
import { cn } from "@/lib/utils"
import { Legenda } from "./Legenda"

/** A partir daqui o gasto na oficina vira aviso no topo da tela. */
const GASTO_ALTO = 0.25

const nome = ({ veiculo: v }: RendaDoCarro) => [v.modelo?.nome, v.cor?.toLowerCase()].filter(Boolean).join(" ") || v.placa

export function Carros({ resumo, frota }: { resumo: ResumoFinanceiro; frota: Veiculo[] }) {
  const renda = rendaDaFrota(frota, resumo.carros)
  const primeiro = renda[0]
  const teve = primeiro !== undefined && renda.some((r) => r.recebido > 0 || r.oficina > 0)
  const maior = Math.max(1, ...renda.map((r) => Math.max(r.recebido, r.oficina)))
  const pesado = renda
    .filter((r) => r.oficina > 0 && r.oficina >= r.recebido * GASTO_ALTO)
    .toSorted((a, b) => b.oficina / (b.recebido || 1) - a.oficina / (a.recebido || 1))[0]

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
        {teve ? `${nome(primeiro)} é o carro que mais rende` : "Nenhum carro rendeu ainda"}
      </h1>
      <p className="mt-1 text-lg text-muted-foreground">
        {pesado
          ? pesado.oficina > pesado.recebido
            ? `${nome(pesado)} gastou na oficina mais do que rendeu nos últimos ${resumo.meses.length} meses.`
            : `A oficina levou ${Math.round((pesado.oficina / pesado.recebido) * 100)}% do que ${nome(pesado)} rendeu nos últimos ${resumo.meses.length} meses.`
          : `Recebido menos oficina, nos últimos ${resumo.meses.length} meses.`}
      </p>

      {renda.length > 0 ? (
        <section aria-label="Quanto cada carro rendeu" className="mt-6 overflow-hidden rounded-xl bg-asfalto text-white">
          <div className="px-4 pt-4 pb-2 sm:px-6"><Legenda azul="Sobrou" ambar="Foi para a oficina" /></div>
          <ul>{renda.map((r) => <Pista key={r.veiculo.id} renda={r} maior={maior} />)}</ul>
        </section>
      ) : null}
    </>
  )
}

/** O carro para no total recebido. O trecho azul é o que sobrou e define a ordem das pistas. */
function Pista({ renda: r, maior }: { renda: RendaDoCarro; maior: number }) {
  const andou = Math.max(r.recebido, r.oficina) / maior
  const naOficina = r.oficina / Math.max(r.recebido, r.oficina, 1)
  return (
    <li
      aria-label={`${nome(r)}, ${r.veiculo.placa}`}
      className="relative grid gap-x-6 gap-y-2 px-4 py-4 not-first:before:absolute not-first:before:inset-x-0 not-first:before:top-0 not-first:before:h-[3px] not-first:before:faixa-pista sm:px-6 md:grid-cols-[11rem_minmax(0,1fr)_14rem] md:items-center"
    >
      <div className="flex min-w-0 items-center justify-between gap-3 md:flex-col md:items-start md:gap-1.5">
        <p className="max-w-full truncate text-lg leading-snug font-bold">{r.veiculo.modelo?.nome}</p>
        <Placa>{r.veiculo.placa}</Placa>
      </div>

      <div aria-hidden="true" className="relative h-13">
        <span className="absolute inset-x-0 bottom-0 h-px bg-white/15" />
        {andou > 0 ? (
          <span className="absolute bottom-3 left-0 flex h-1.5 gap-0.5" style={{ width: `calc(${andou} * (100% - 7.5rem))` }}>
            {naOficina < 1 ? <span className="flex-1 bg-entrou" /> : null}
            {naOficina > 0 ? <span className="bg-gasto" style={{ width: `${naOficina * 100}%` }} /> : null}
          </span>
        ) : null}
        <span className="absolute bottom-0 w-30" style={{ left: `calc(${andou} * (100% - 7.5rem))` }}>
          <Carro veiculo={r.veiculo} aceso={andou > 0} />
        </span>
      </div>

      <p className="tabular-nums max-md:flex max-md:flex-wrap max-md:items-baseline max-md:justify-between max-md:gap-x-3 md:text-right">
        <span className={cn("block text-lg leading-snug font-bold", r.saldo < 0 && "text-[#ff8a7d]")}>{moeda(r.saldo)}</span>
        <span className="block text-sm whitespace-nowrap text-[#a9bad3]">
          {r.oficina > 0 ? `${moeda(r.recebido)} menos ${moeda(r.oficina)}` : r.recebido > 0 ? "Sem gasto na oficina" : "Sem locação no período"}
        </span>
      </p>
    </li>
  )
}
