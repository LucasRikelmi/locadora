type Valor = string | number | null | undefined

/** Texto que começa assim viraria fórmula no Excel: um nome de cliente poderia executar algo. */
const PARECE_FORMULA = /^[=+\-@\t\r]/

function celula(v: Valor) {
  if (v === null || v === undefined) return ""
  if (typeof v === "number") return v.toFixed(2).replace(".", ",")
  const texto = PARECE_FORMULA.test(v) ? `'${v}` : v
  return /[";\r\n]/.test(texto) ? `"${texto.replaceAll('"', '""')}"` : texto
}

/** Ponto e vírgula, vírgula decimal e BOM: abre certo no Excel em português. Número é sempre dinheiro. */
export const csv = (linhas: Valor[][]) => "\ufeff" + linhas.map((l) => l.map(celula).join(";")).join("\r\n") + "\r\n"

export function baixar(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/csv;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = nome
  link.click()
  // O navegador pode ainda estar lendo o arquivo neste instante.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
