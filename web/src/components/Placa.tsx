import { cn } from "@/lib/utils"

/** Placa no padrão Mercosul, sempre branca, nos dois temas. */
export function Placa({ children, className }: { children: string; className?: string }) {
  return (
    <span
      translate="no"
      className={cn(
        "inline-flex w-21 shrink-0 flex-col overflow-hidden rounded-[5px] bg-white text-center align-middle font-placa text-xl font-semibold text-[#101b2d] ring-1 ring-[#101b2d]/60",
        className,
      )}
    >
      <span aria-hidden="true" className="h-1 bg-[#1d3f94]" />
      <span className="pt-0.5 pb-1 leading-none">{children}</span>
    </span>
  )
}
