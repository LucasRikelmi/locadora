const MOEDA = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
const NUMERO = new Intl.NumberFormat("pt-BR")
const DIA_E_HORA = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
const DIA = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" })

export const moeda = (valor: number) => MOEDA.format(valor)
export const km = (valor: number) => `${NUMERO.format(valor)}\u00a0km`
export const diaEHora = (iso: string | Date) => DIA_E_HORA.format(new Date(iso)).replace(",", " às")
export const dia = (data: string | Date) => DIA.format(typeof data === "string" ? new Date(`${data}T00:00`) : data)
export const plural = (n: number, um: string, varios: string) => `${NUMERO.format(n)} ${n === 1 ? um : varios}`

const dois = (n: number) => String(n).padStart(2, "0")

/** "2026-12-29", no fuso de quem usa. toISOString() trocaria o dia à noite. */
export const isoDia = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`

/** Valor de <input type="datetime-local"> e formato de data e hora da API. */
export const isoLocal = (d: Date) => `${isoDia(d)}T${dois(d.getHours())}:${dois(d.getMinutes())}`

export function somarDias(d: Date, dias: number) {
  const outra = new Date(d)
  outra.setDate(outra.getDate() + dias)
  return outra
}

export function inicioDoDia(d: Date) {
  const outra = new Date(d)
  outra.setHours(0, 0, 0, 0)
  return outra
}
