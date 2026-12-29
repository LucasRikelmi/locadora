import { useQuery } from "@tanstack/react-query"
import { NavLink, useParams, useSearchParams } from "react-router"

import { contratos as consultaContratos, financeiro, veiculos as consultaVeiculos } from "@/api/consultas"
import { Carregando, Falhou } from "@/components/Estados"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { Caixa } from "./financeiro/Caixa"
import { Carros } from "./financeiro/Carros"
import { Relatorios } from "./financeiro/Relatorios"

const VISOES = [
  { para: "/financeiro", texto: "Caixa" },
  { para: "/financeiro/carros", texto: "Carros" },
  { para: "/financeiro/relatorios", texto: "Relatórios" },
]

export default function Financeiro() {
  const { visao } = useParams()
  const [params, setParams] = useSearchParams()
  const meses = params.get("meses") === "12" ? 12 : 6
  const resumo = useQuery(financeiro(meses))
  const frota = useQuery(consultaVeiculos)
  const contratos = useQuery(consultaContratos)

  if (resumo.isPending || frota.isPending || contratos.isPending) return <Carregando />
  const erro = resumo.error ?? frota.error ?? contratos.error
  if (erro || !resumo.data || !frota.data || !contratos.data) {
    return <Falhou erro={erro!} tentarDeNovo={() => void Promise.all([resumo.refetch(), frota.refetch(), contratos.refetch()])} />
  }

  return (
    <>
      <div className="mb-6 flex print:hidden flex-wrap items-center justify-between gap-3">
        <nav aria-label="Financeiro" className="-ml-3 flex gap-1">
          {VISOES.map(({ para, texto }) => (
            <NavLink
              key={para} to={{ pathname: para, search: meses === 12 ? "?meses=12" : "" }} end
              className={({ isActive }) =>
                cn(
                  "rounded-lg px-3 pt-2 pb-1.5 font-semibold focus-visible:outline-2 focus-visible:outline-ring",
                  isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground",
                )
              }
            >
              {texto}
            </NavLink>
          ))}
        </nav>
        {visao === "relatorios" ? null : <ToggleGroup
          type="single" variant="outline" aria-label="Período" className="bg-card" value={String(meses)}
          onValueChange={(v) => v && setParams(v === "12" ? { meses: v } : {}, { replace: true })}
        >
          <ToggleGroupItem value="6">6 meses</ToggleGroupItem>
          <ToggleGroupItem value="12">12 meses</ToggleGroupItem>
        </ToggleGroup>}
      </div>

      {visao === "carros" ? <Carros resumo={resumo.data} frota={frota.data} />
        : visao === "relatorios" ? <Relatorios contratos={contratos.data} />
        : <Caixa resumo={resumo.data} contratos={contratos.data} />}
    </>
  )
}
