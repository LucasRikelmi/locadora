import type { Sessao } from "./tipos"

const BASE = import.meta.env.VITE_API_URL ?? "/api"
const CHAVE = "locadora.sessao.v1"

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem)
  }
}

// O token fica em sessionStorage: some ao fechar a aba e dura 1 hora. Um script
// malicioso na página conseguiria lê-lo, então a defesa é não ter script de
// terceiros (ver a CSP no Caddyfile) e nunca inserir HTML vindo do usuário.
let sessao = ler()
const ouvintes = new Set<() => void>()

function ler(): Sessao | null {
  try {
    const salva = JSON.parse(sessionStorage.getItem(CHAVE) ?? "null") as Sessao | null
    return salva && new Date(salva.expiraEm) > new Date() ? salva : null
  } catch {
    return null
  }
}

export const sessaoAtual = () => sessao

export function guardarSessao(nova: Sessao | null) {
  sessao = nova
  try {
    if (nova) sessionStorage.setItem(CHAVE, JSON.stringify(nova))
    else sessionStorage.removeItem(CHAVE)
  } catch {
    // Navegador sem armazenamento: a sessão vale até recarregar a página.
  }
  ouvintes.forEach((avisar) => avisar())
}

export function aoMudarSessao(avisar: () => void) {
  ouvintes.add(avisar)
  return () => void ouvintes.delete(avisar)
}

export async function chamar<T>(metodo: "GET" | "POST" | "PUT" | "DELETE", rota: string, corpo?: unknown): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(BASE + rota, {
      method: metodo,
      headers: {
        ...(corpo !== undefined && { "Content-Type": "application/json" }),
        ...(sessao && { Authorization: `Bearer ${sessao.token}` }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi(0, "Sem conexão com o servidor. Verifique a internet e tente de novo.")
  }

  const texto = await resposta.text()
  if (resposta.ok) return (texto ? JSON.parse(texto) : undefined) as T

  // Token vencido ou usuário removido: volta para a tela de entrada.
  if (resposta.status === 401 && sessao) guardarSessao(null)
  throw new ErroApi(resposta.status, mensagemDoErro(texto))
}

function mensagemDoErro(texto: string) {
  try {
    const { erro } = JSON.parse(texto) as { erro?: string }
    if (erro) return erro
  } catch {
    // O proxy pode responder com HTML quando a API está fora do ar.
  }
  return "O servidor não conseguiu responder. Tente de novo em instantes."
}
