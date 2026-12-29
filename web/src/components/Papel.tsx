import { PrinterIcon } from "lucide-react"
import { useEffect, type ReactNode } from "react"

import { Button } from "@/components/ui/button"

/** Folha branca sobre o asfalto. Na impressão, sobra só a folha. O título vira o nome do PDF. */
export function Papel({ arquivo, children }: { arquivo: string; children: ReactNode }) {
  useEffect(() => {
    const antes = document.title
    document.title = arquivo
    return () => void (document.title = antes)
  }, [arquivo])

  return (
    <div className="mt-6 overflow-x-auto rounded-xl bg-asfalto p-3 sm:p-8 print:m-0 print:overflow-visible print:rounded-none print:bg-white print:p-0">
      <article className="mx-auto max-w-[52rem] bg-white p-5 text-[#101b2d] sm:p-10 print:max-w-none print:p-0">{children}</article>
    </div>
  )
}

export function BotaoImprimir({ disabled }: { disabled?: boolean }) {
  return (
    <Button onClick={() => window.print()} disabled={disabled}>
      <PrinterIcon data-icon="inline-start" />
      Imprimir ou salvar PDF
    </Button>
  )
}

export function CabecalhoDoPapel({ titulo, detalhe }: { titulo: string; detalhe: string }) {
  return (
    <header className="border-b-2 border-[#101b2d] pb-4">
      <p className="text-sm font-bold">Locadora</p>
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight">{titulo}</h2>
      <p className="text-sm text-[#4a5b75]">{detalhe}</p>
    </header>
  )
}
