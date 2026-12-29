import { NavLink } from "react-router"

import type { Usuario } from "@/api/tipos"
import { cn } from "@/lib/utils"
import { useSair } from "@/sessao"

const LINKS = [
  { para: "/", texto: "Agenda" },
  { para: "/frota", texto: "Frota" },
  { para: "/contratos", texto: "Contratos" },
  { para: "/locacao", texto: "Nova locação" },
]

const PERFIL = { ADMIN: "administração", GESTOR: "gestão", OPERADOR: "balcão" }

/** Desenhado como placa de rodovia: chapa verde com filete branco. */
export function Cabecalho({ usuario }: { usuario: Usuario }) {
  const sair = useSair()
  return (
    <header className="bg-primary p-1.5 text-primary-foreground">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-1 rounded-lg border-2 border-primary-foreground px-3 py-2 sm:px-5">
        <span className="pt-1 text-2xl font-extrabold tracking-tight">Locadora</span>
        <nav aria-label="Principal" className="order-last -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:mx-0 sm:w-auto">
          {LINKS.map(({ para, texto }) => (
            <NavLink
              key={para}
              to={para}
              end
              className={({ isActive }) =>
                cn(
                  "rounded-md px-2.5 pt-2 pb-1.5 font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary-foreground sm:px-3",
                  isActive ? "bg-primary-foreground text-primary" : "hover:bg-primary-foreground/15",
                )
              }
            >
              {texto}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-4 pt-1 text-sm">
          <span className="hidden md:inline">
            {usuario.nome ?? usuario.login}, {PERFIL[usuario.perfil]}
          </span>
          <button
            type="button"
            onClick={sair}
            className="font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-foreground"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  )
}
