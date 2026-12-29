import { keepPreviousData, queryOptions, useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query"

import { chamar } from "./cliente"
import type { Cliente, Contrato, DadosVeiculo, Devolucao, Liberacao, Modelo, Movimento, NovoCliente, NovoContrato, ResumoFinanceiro, Veiculo } from "./tipos"

export const veiculos = queryOptions({ queryKey: ["veiculos"], queryFn: () => chamar<Veiculo[]>("GET", "/veiculos") })
export const contratos = queryOptions({ queryKey: ["contratos"], queryFn: () => chamar<Contrato[]>("GET", "/contratos") })
export const clientes = queryOptions({ queryKey: ["clientes"], queryFn: () => chamar<Cliente[]>("GET", "/clientes") })
export const modelos = queryOptions({ queryKey: ["modelos"], queryFn: () => chamar<Modelo[]>("GET", "/modelos") })

export const financeiro = (meses: number) =>
  queryOptions({
    queryKey: ["financeiro", meses],
    queryFn: () => chamar<ResumoFinanceiro>("GET", `/financeiro?meses=${meses}`),
    placeholderData: keepPreviousData, // trocar o período não pisca a tela
  })

export const movimentos = (de: string, ate: string) =>
  queryOptions({
    queryKey: ["financeiro", "movimentos", de, ate],
    queryFn: () => chamar<Movimento[]>("GET", `/financeiro/movimentos?${new URLSearchParams({ de, ate })}`),
    placeholderData: keepPreviousData,
  })

const FROTA_E_CONTRATOS = [veiculos.queryKey, contratos.queryKey, ["financeiro"]]

/** Grava e, mesmo se falhar, recarrega: um 409 quer dizer que a tela estava desatualizada. */
function useGravar<Entrada, Saida>(gravar: (dados: Entrada) => Promise<Saida>, afeta: QueryKey[]) {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: gravar,
    onSettled: () => Promise.all(afeta.map((queryKey) => cache.invalidateQueries({ queryKey }))),
  })
}

export const useAbrirContrato = () =>
  useGravar((dados: NovoContrato) => chamar<Contrato>("POST", "/contratos", dados), FROTA_E_CONTRATOS)

export const useEncerrarContrato = () =>
  useGravar(
    ({ id, ...dados }: Devolucao & { id: number }) => chamar<Contrato>("PUT", `/contratos/${id}/encerrar`, dados),
    FROTA_E_CONTRATOS,
  )

export const useExcluirContrato = () =>
  useGravar((id: number) => chamar<void>("DELETE", `/contratos/${id}`), FROTA_E_CONTRATOS)

export const useSalvarVeiculo = () =>
  useGravar((dados: DadosVeiculo) => chamar<Veiculo>("POST", "/veiculos", dados), FROTA_E_CONTRATOS)

export const useLiberarVeiculo = () =>
  useGravar(({ id, ...dados }: Liberacao) => chamar<Veiculo>("PUT", `/veiculos/${id}/liberar`, dados), [veiculos.queryKey, ["financeiro"]])

export const useExcluirVeiculo = () =>
  useGravar((id: number) => chamar<void>("DELETE", `/veiculos/${id}`), [veiculos.queryKey])

export const useSalvarCliente = () =>
  useGravar((dados: NovoCliente) => chamar<Cliente>("POST", "/clientes", dados), [clientes.queryKey])
