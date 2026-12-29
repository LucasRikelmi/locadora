const simplificar = (texto: string) =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()

/** Busca sem diferenciar acento nem maiúscula: "joao" encontra "João". */
export function contem(campos: (string | null | undefined)[], busca: string) {
  const alvo = simplificar(campos.filter(Boolean).join(" "))
  return simplificar(busca).split(/\s+/).every((termo) => alvo.includes(termo))
}
