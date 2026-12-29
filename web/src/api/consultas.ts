import { queryOptions, useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query"

import { chamar } from "./cliente"
import type { Cliente, Contrato, DadosVeiculo, Devolucao, Modelo, NovoCliente, NovoContrato, Veiculo } from "./tipos"

export const veiculos = queryOptions({ queryKey: ["veiculos"], queryFn: () => chamar<Veiculo[]>("GET", "/veiculos") })
export const contratos = queryOptions({ queryKey: ["contratos"], queryFn: () => chamar<Contrato[]>("GET", "/contratos") })
export const clientes = queryOptions({ queryKey: ["clientes"], queryFn: () => chamar<Cliente[]>("GET", "/clientes") })
export const modelos = queryOptions({ queryKey: ["modelos"], queryFn: () => chamar<Modelo[]>("GET", "/modelos") })

const FROTA_E_CONTRATOS = [veiculos.queryKey, contratos.queryKey]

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
  useGravar((id: number) => chamar<Veiculo>("PUT", `/veiculos/${id}/liberar`), [veiculos.queryKey])

export const useExcluirVeiculo = () =>
  useGravar((id: number) => chamar<void>("DELETE", `/veiculos/${id}`), [veiculos.queryKey])

export const useSalvarCliente = () =>
  useGravar((dados: NovoCliente) => chamar<Cliente>("POST", "/clientes", dados), [clientes.queryKey])
