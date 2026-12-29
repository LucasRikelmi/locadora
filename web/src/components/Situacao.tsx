import type { StatusVeiculo } from "@/api/tipos"
import { cn } from "@/lib/utils"

const VEICULO: Record<StatusVeiculo, { texto: string; marca: string }> = {
  DISPONIVEL: { texto: "Disponível", marca: "border-2 border-muted-foreground" },
  ALUGADO: { texto: "Alugado", marca: "bg-farol" },
  MANUTENCAO: { texto: "Na oficina", marca: "faixa-oficina" },
}

const CONTRATO = {
  aberto: { texto: "Em andamento", marca: "bg-farol" },
  atrasado: { texto: "Atrasado", marca: "bg-destructive" },
  encerrado: { texto: "Encerrado", marca: "bg-encerrado" },
}

function Marcador({ texto, marca }: { texto: string; marca: string }) {
  return (
    <span className="inline-flex items-center gap-2 align-middle whitespace-nowrap">
      <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", marca)} />
      {texto}
    </span>
  )
}

export const SituacaoVeiculo = ({ status }: { status: StatusVeiculo }) => <Marcador {...VEICULO[status]} />
export const SituacaoContrato = ({ tipo }: { tipo: keyof typeof CONTRATO }) => <Marcador {...CONTRATO[tipo]} />
