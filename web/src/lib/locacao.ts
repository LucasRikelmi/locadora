import type { Contrato, Veiculo } from "@/api/tipos"
import { inicioDoDia, plural, somarDias } from "./formato"

const MINUTO = 60_000
const MINUTOS_POR_DIA = 24 * 60

/** Mesma conta do servidor: fração de dia conta como dia inteiro, mínimo 1. Aqui é só prévia. */
export function calcularDiarias(retirada: Date, devolucao: Date) {
  const minutos = Math.floor((devolucao.getTime() - retirada.getTime()) / MINUTO)
  return Math.max(1, Math.ceil(minutos / MINUTOS_POR_DIA))
}

export const veiculoDe = (c: Contrato) => c.listaLocacao[0]?.veiculo
export const previstaDe = (c: Contrato) => new Date(c.listaLocacao[0]?.dataDevolucao ?? NaN)

export const estaAtrasado = (c: Contrato, agora: Date) => c.status === "ABERTO" && previstaDe(c) < agora

/** Quanto cobrar se o carro voltar nesta data: as diárias extras entram, devolver antes não reduz. */
export function valorNaDevolucao(c: Contrato, devolvido: Date) {
  const extra = c.listaLocacao.reduce((soma, l) => {
    const retirada = new Date(l.dataRetirada)
    const contratadas = calcularDiarias(retirada, new Date(l.dataDevolucao))
    const usadas = calcularDiarias(retirada, devolvido)
    const diaria = l.valorLocacao / contratadas
    return soma + Math.max(0, usadas - contratadas) * diaria
  }, 0)
  return Math.round((c.valorTotal + extra) * 100) / 100
}

export interface Barra {
  contrato: Contrato
  /** Posição e largura, em % da janela visível. */
  inicio: number
  largura: number
  tipo: "aberto" | "atrasado" | "encerrado"
}

export function barrasDaAgenda(contratos: Contrato[], veiculo: Veiculo, inicio: Date, dias: number, agora: Date): Barra[] {
  const de = inicioDoDia(inicio).getTime()
  const ate = somarDias(inicioDoDia(inicio), dias).getTime()
  const barras: Barra[] = []

  for (const contrato of contratos) {
    if (contrato.status === "CANCELADO") continue
    for (const l of contrato.listaLocacao) {
      if (l.veiculo.id !== veiculo.id) continue
      const prevista = new Date(l.dataDevolucao).getTime()
      const atrasado = estaAtrasado(contrato, agora)
      const fim = contrato.dataDevolucaoReal
        ? new Date(contrato.dataDevolucaoReal).getTime()
        : atrasado ? agora.getTime() : prevista
      const a = Math.max(de, new Date(l.dataRetirada).getTime())
      const b = Math.min(ate, fim)
      if (b <= a) continue
      barras.push({
        contrato,
        inicio: ((a - de) / (ate - de)) * 100,
        largura: ((b - a) / (ate - de)) * 100,
        tipo: contrato.status === "FECHADO" ? "encerrado" : atrasado ? "atrasado" : "aberto",
      })
    }
  }
  return barras
}

/** Quanto da locação já passou, de 0 (retirada) a 1 (hora de voltar ou atraso). */
export function percurso(c: Contrato, agora: Date) {
  const saida = new Date(c.listaLocacao[0].dataRetirada).getTime()
  const total = previstaDe(c).getTime() - saida
  if (!(total > 0)) return 1
  return Math.min(1, Math.max(0, (agora.getTime() - saida) / total))
}

/** Prazo em palavras: "Volta amanhã", "Atrasado há 2 dias". */
export function prazo(prevista: Date, agora: Date) {
  // Conta dias de calendário; o arredondamento absorve a mudança de horário de verão.
  const dias = Math.round((inicioDoDia(prevista).getTime() - inicioDoDia(agora).getTime()) / (MINUTOS_POR_DIA * MINUTO))
  if (prevista < agora) return dias === 0 ? "Atrasado hoje" : `Atrasado há ${plural(-dias, "dia", "dias")}`
  if (dias === 0) return "Volta hoje"
  if (dias === 1) return "Volta amanhã"
  return `Volta em ${dias} dias`
}

export interface Grupo {
  nome: string
  diaria: number | null
  carros: Veiculo[]
}

/** Agrupa por categoria, da diária mais barata para a mais cara. */
export function porCategoria(veiculos: Veiculo[]): Grupo[] {
  const grupos = new Map<string, Grupo>()
  for (const v of veiculos) {
    const categoria = v.modelo?.categoria
    const nome = categoria?.nome ?? "Sem categoria"
    const grupo = grupos.get(nome) ?? { nome, diaria: categoria?.valorLocacao ?? null, carros: [] }
    grupo.carros.push(v)
    grupos.set(nome, grupo)
  }
  return [...grupos.values()].toSorted((a, b) => (a.diaria ?? Infinity) - (b.diaria ?? Infinity))
}
