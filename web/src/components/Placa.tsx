import { cn } from "@/lib/utils"

/** A placa no padrão Mercosul identifica o carro em todas as telas. */
export function Placa({ children, grande = false }: { children: string; grande?: boolean }) {
  return (
    <span
      translate="no"
      className={cn(
        "inline-flex shrink-0 align-middle flex-col overflow-hidden border-foreground bg-card text-center font-placa font-semibold text-foreground tabular-nums",
        grande ? "w-44 rounded-lg border-3 text-5xl" : "w-[5.25rem] rounded-md border-[1.5px] text-xl",
      )}
    >
      <span aria-hidden="true" className={cn("bg-placa font-sans font-bold text-white", grande ? "h-5 text-xs leading-5" : "h-1")}>
        {grande ? "BRASIL" : null}
      </span>
      <span className={cn("leading-none", grande ? "pt-1 pb-2" : "pt-0.5 pb-1")}>{children}</span>
    </span>
  )
}
