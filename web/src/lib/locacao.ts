import type { Contrato, Veiculo } from "@/api/tipos"
import { inicioDoDia, somarDias } from "./formato"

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
