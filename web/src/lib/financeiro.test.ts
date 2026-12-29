import { describe, expect, it } from "vitest"

import type { Contrato, ResumoFinanceiro, Veiculo } from "@/api/tipos"
import { aReceber, compararComMesAnterior, contratosDoPeriodo, marcas, mesCurto, nomeDoMes, rendaDaFrota, somar } from "./financeiro"

const texto = (s: string | null) => s?.replaceAll("\u00a0", " ")
const resumo = (recebido: number, mesAnteriorAteHoje: number) =>
  ({ meses: [{ mes: "2026-01", recebido, oficina: 0 }], mesAnteriorAteHoje, formas: [], carros: [] }) as ResumoFinanceiro

it("o nome do mês não escorrega para o anterior", () => {
  expect(nomeDoMes("2026-03")).toBe("março")
  expect(mesCurto("2026-12")).toBe("dez")
})

describe("compararComMesAnterior", () => {
  const janeiro31 = new Date(2026, 0, 31)
  it("vira o ano e aceita o dia 31", () =>
    expect(texto(compararComMesAnterior(resumo(300, 100), janeiro31))).toBe("R$ 200,00 a mais que em dezembro até este dia."))
  it("diz quando caiu", () => expect(texto(compararComMesAnterior(resumo(100, 300), janeiro31))).toContain("a menos"))
  it("não sobra centavo da conta com fração", () => expect(compararComMesAnterior(resumo(0.3, 0.1 + 0.2), janeiro31)).toContain("O mesmo"))
  it("cala quando não há o que comparar", () => expect(compararComMesAnterior(resumo(0, 0), janeiro31)).toBeNull())
})

it("a receber soma só os abertos, com as diárias do atraso", () => {
  const c = (status: string) =>
    ({ status, valorTotal: 200, listaLocacao: [{ dataRetirada: "2026-01-10T00:00", dataDevolucao: "2026-01-12T00:00", valorLocacao: 200 }] }) as Contrato
  expect(aReceber([c("ABERTO"), c("FECHADO")], new Date("2026-01-11T00:00"))).toBe(200)
  expect(aReceber([c("ABERTO")], new Date("2026-01-13T00:00"))).toBe(300)
})

it("o período inclui os dois dias das pontas", () => {
  const c = (id: number, dataRetirada: string) => ({ id, listaLocacao: [{ dataRetirada }] }) as Contrato
  const lista = [c(3, "2026-01-31T23:59"), c(1, "2026-01-01T00:00"), c(2, "2025-12-31T23:59"), c(4, "2026-02-01T00:00")]
  expect(contratosDoPeriodo(lista, "2026-01-01", "2026-01-31").map((x) => x.id)).toEqual([1, 3])
})

it("somar não perde centavo", () => expect(somar([0.1, 0.2, -0.3])).toBe(0))

it("marcas do eixo são redondas e cobrem o maior valor", () => {
  expect(marcas(13272)).toEqual([0, 5000, 10000, 15000])
  expect(marcas(400)).toEqual([0, 100, 200, 300, 400])
  expect(marcas(0)).toEqual([0])
})

it("carro parado conta zero, à frente de quem deu prejuízo", () => {
  const carro = (id: number) => ({ id, placa: `P${id}` }) as Veiculo
  const renda = rendaDaFrota([carro(1), carro(2), carro(3)], [{ veiculoId: 2, recebido: 100, oficina: 150 }, { veiculoId: 3, recebido: 90, oficina: 10 }])
  expect(renda.map((r) => [r.veiculo.id, r.saldo])).toEqual([[3, 80], [1, 0], [2, -50]])
})
