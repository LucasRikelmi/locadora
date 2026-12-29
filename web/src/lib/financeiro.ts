import type { CarroFinanceiro, Contrato, ResumoFinanceiro, Veiculo } from "@/api/tipos"
import { isoDia, moeda } from "./formato"
import { valorNaDevolucao } from "./locacao"

const MES = new Intl.DateTimeFormat("pt-BR", { month: "long" })
const MES_CURTO = new Intl.DateTimeFormat("pt-BR", { month: "short" })

/** "2026-12" no fuso de quem usa. new Date("2026-12") seria UTC e viraria novembro. */
const primeiroDia = (mes: string) => new Date(`${mes}-01T00:00`)

export const nomeDoMes = (mes: string) => MES.format(primeiroDia(mes))
export const mesCurto = (mes: string) => MES_CURTO.format(primeiroDia(mes)).replace(".", "")

/** Compara com o mesmo pedaço do mês passado. Contra o mês inteiro, todo dia 5 pareceria uma queda. */
export function compararComMesAnterior(resumo: ResumoFinanceiro, hoje: Date) {
  const atual = resumo.meses.at(-1)?.recebido ?? 0
  const antes = resumo.mesAnteriorAteHoje
  const anterior = MES.format(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1))
  const diferenca = Math.round((atual - antes) * 100) / 100
  if (atual === 0 && antes === 0) return null
  if (diferenca === 0) return `O mesmo que em ${anterior} até este dia.`
  return `${moeda(Math.abs(diferenca))} a ${diferenca > 0 ? "mais" : "menos"} que em ${anterior} até este dia.`
}

/** Quanto os contratos abertos valem hoje. Quem está atrasado já deve as diárias a mais. */
export const aReceber = (contratos: Contrato[], agora: Date) =>
  contratos.filter((c) => c.status === "ABERTO").reduce((soma, c) => soma + valorNaDevolucao(c, agora), 0)

/** Em centavos inteiros: somar reais com fração acumula erro. */
export const somar = (valores: number[]) => valores.reduce((soma, v) => soma + Math.round(v * 100), 0) / 100

/** Contratos com retirada entre os dois dias, inclusive, do mais antigo ao mais novo. */
export const contratosDoPeriodo = (contratos: Contrato[], de: string, ate: string) =>
  contratos
    .filter((c) => {
      const retirada = c.listaLocacao[0]?.dataRetirada
      if (!retirada) return false
      const quando = isoDia(new Date(retirada))
      return quando >= de && quando <= ate
    })
    .toSorted((a, b) => a.listaLocacao[0].dataRetirada.localeCompare(b.listaLocacao[0].dataRetirada) || a.id - b.id)

/** Marcas redondas do eixo, de zero até cobrir o maior valor. */
export function marcas(maior: number) {
  if (!(maior > 0)) return [0]
  const bruto = maior / 4
  const base = 10 ** Math.floor(Math.log10(bruto))
  const passo = [1, 2, 2.5, 5, 10].map((n) => n * base).find((p) => p >= bruto)!
  return Array.from({ length: Math.ceil(maior / passo) + 1 }, (_, i) => i * passo)
}

export interface RendaDoCarro extends Omit<CarroFinanceiro, "veiculoId"> {
  veiculo: Veiculo
  saldo: number
}

/** Do que mais rendeu para o que menos rendeu. Carro parado entra com zero. */
export function rendaDaFrota(frota: Veiculo[], carros: CarroFinanceiro[]): RendaDoCarro[] {
  const porId = new Map(carros.map((c) => [c.veiculoId, c]))
  return frota
    .map((veiculo) => {
      const { recebido = 0, oficina = 0 } = porId.get(veiculo.id) ?? {}
      return { veiculo, recebido, oficina, saldo: recebido - oficina }
    })
    .toSorted((a, b) => b.saldo - a.saldo || a.veiculo.placa.localeCompare(b.veiculo.placa))
}
