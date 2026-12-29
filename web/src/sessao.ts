import { useQueryClient } from "@tanstack/react-query"
import { useSyncExternalStore } from "react"

import { aoMudarSessao, guardarSessao, sessaoAtual } from "@/api/cliente"

export const useSessao = () => useSyncExternalStore(aoMudarSessao, sessaoAtual)

/** Esconder o botão é conforto. Quem garante a permissão é a API. */
export const usePodeGerir = () => {
  const perfil = useSessao()?.usuario.perfil
  return perfil === "ADMIN" || perfil === "GESTOR"
}

export function useSair() {
  const cache = useQueryClient()
  return () => {
    guardarSessao(null)
    cache.clear() // a próxima pessoa neste computador não vê os dados da anterior
  }
}
