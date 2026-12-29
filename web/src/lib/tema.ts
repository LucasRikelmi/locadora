import { useSyncExternalStore } from "react"

const CHAVE = "locadora:tema"
const raiz = document.documentElement

/** Escuro por padrão, como na primeira versão. A escolha fica no navegador. */
export function aplicarTema() {
  raiz.classList.toggle("dark", localStorage.getItem(CHAVE) !== "claro")
}

function trocar() {
  localStorage.setItem(CHAVE, raiz.classList.contains("dark") ? "claro" : "escuro")
  aplicarTema()
}

function observar(avisar: () => void) {
  const observador = new MutationObserver(avisar)
  observador.observe(raiz, { attributeFilter: ["class"] })
  return () => observador.disconnect()
}

export function useTema() {
  const escuro = useSyncExternalStore(observar, () => raiz.classList.contains("dark"))
  return { escuro, trocar }
}
