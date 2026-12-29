import { describe, expect, it } from "vitest"

import type { Contrato, Veiculo } from "@/api/tipos"
import { contem } from "./busca"
import { isoDia } from "./formato"
import { barrasDaAgenda, calcularDiarias, estaAtrasado, percurso, porCategoria, prazo, valorNaDevolucao } from "./locacao"

const veiculo = { id: 1, placa: "ABC1D23" } as Veiculo

function contrato(mudar: Partial<Contrato> = {}): Contrato {
  return {
    id: 1, status: "ABERTO", dataDevolucaoReal: null, valorTotal: 300,
    listaLocacao: [{ id: 1, veiculo, dataRetirada: "2026-01-10T00:00", dataDevolucao: "2026-01-13T00:00", valorLocacao: 300, listaOcorrencias: [] }],
    ...mudar,
  } as Contrato
}

const em = (iso: string) => new Date(iso)

describe("calcularDiarias", () => {
  it.each([
    ["2026-01-10T10:00", "2026-01-12T10:00", 2],
    ["2026-01-10T10:00", "2026-01-12T11:00", 3], // uma hora a mais já é outra diária, como no servidor
    ["2026-01-10T10:00", "2026-01-10T12:00", 1],
  ])("de %s a %s dá %i", (a, b, esperado) => expect(calcularDiarias(em(a), em(b))).toBe(esperado))
})

describe("valorNaDevolucao", () => {
  it("soma as diárias do atraso", () => expect(valorNaDevolucao(contrato(), em("2026-01-15T00:00"))).toBe(500))
  it("não reduz para quem devolve antes", () => expect(valorNaDevolucao(contrato(), em("2026-01-11T00:00"))).toBe(300))
})

describe("barrasDaAgenda", () => {
  const barras = (c: Contrato, agora: string) => barrasDaAgenda([c], veiculo, em("2026-01-08T00:00"), 10, em(agora))

  it("posiciona pela data", () => {
    const [b] = barras(contrato(), "2026-01-11T00:00")
    expect(b).toMatchObject({ inicio: 20, tipo: "aberto" })
    expect(b.largura).toBeCloseTo(30)
  })
  it("estica até agora quando atrasa", () => {
    const [b] = barras(contrato(), "2026-01-15T00:00")
    expect(b.tipo).toBe("atrasado")
    expect(b.largura).toBeCloseTo(50)
  })
  it("termina na devolução real quando encerrado", () => {
    const [b] = barras(contrato({ status: "FECHADO", dataDevolucaoReal: "2026-01-12T00:00" }), "2026-01-15T00:00")
    expect(b.tipo).toBe("encerrado")
    expect(b.largura).toBeCloseTo(20)
  })
  it("ignora o que está fora da janela e outros carros", () => {
    expect(barrasDaAgenda([contrato()], veiculo, em("2026-02-01T00:00"), 10, em("2026-01-11T00:00"))).toEqual([])
    expect(barrasDaAgenda([contrato()], { ...veiculo, id: 2 }, em("2026-01-08T00:00"), 10, em("2026-01-11T00:00"))).toEqual([])
  })
})

it("contrato encerrado nunca está atrasado", () => {
  expect(estaAtrasado(contrato({ status: "FECHADO" }), em("2027-01-01T00:00"))).toBe(false)
})

it("isoDia usa o fuso local, não UTC", () => expect(isoDia(new Date(2026, 11, 29, 23, 30))).toBe("2026-12-29"))

it("busca ignora acento e ordem", () => {
  expect(contem(["João Batista Nunes"], "nunes joao")).toBe(true)
  expect(contem(["João Batista Nunes"], "maria")).toBe(false)
})

it("percurso vai de 0 a 1 e não passa disso", () => {
  expect(percurso(contrato(), em("2026-01-09T00:00"))).toBe(0)
  expect(percurso(contrato(), em("2026-01-11T12:00"))).toBeCloseTo(0.5)
  expect(percurso(contrato(), em("2026-01-20T00:00"))).toBe(1)
})

it.each([
  ["2026-01-10T18:00", "Volta hoje"],
  ["2026-01-11T01:00", "Volta amanhã"],
  ["2026-01-13T09:00", "Volta em 3 dias"],
  ["2026-01-10T08:00", "Atrasado hoje"],
  ["2026-01-09T23:00", "Atrasado há 1 dia"],
])("prazo de %s é %s", (prevista, texto) => expect(prazo(em(prevista), em("2026-01-10T12:00"))).toBe(texto))

it("agrupa por categoria, da mais barata para a mais cara", () => {
  const carro = (id: number, nome: string, valorLocacao: number) => ({ id, modelo: { categoria: { id, nome, valorLocacao } } }) as Veiculo
  const grupos = porCategoria([carro(1, "SUV", 270), carro(2, "Econômico", 120), carro(3, "SUV", 270)])
  expect(grupos.map((g) => [g.nome, g.carros.length])).toEqual([["Econômico", 1], ["SUV", 2]])
})
