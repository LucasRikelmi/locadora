import { CalendarDaysIcon, CarFrontIcon, CircleDollarSignIcon, FileTextIcon, MoonIcon, PlusIcon, RouteIcon, SunIcon } from "lucide-react"
import { Link, NavLink } from "react-router"

import type { Usuario } from "@/api/tipos"
import { Button } from "@/components/ui/button"
import { useTema } from "@/lib/tema"
import { cn } from "@/lib/utils"
import { usePodeGerir, useSair } from "@/sessao"

const LINKS = [
  { para: "/", texto: "Hoje", Icone: RouteIcon },
  { para: "/frota", texto: "Frota", Icone: CarFrontIcon },
  { para: "/contratos", texto: "Contratos", Icone: FileTextIcon },
  { para: "/agenda", texto: "Agenda", Icone: CalendarDaysIcon },
]

const FINANCEIRO = { para: "/financeiro", texto: "Financeiro", Icone: CircleDollarSignIcon }

const PERFIL = { ADMIN: "Administração", GESTOR: "Gestão", OPERADOR: "Balcão" }

/** Menu lateral no computador. No celular, a marca fica no topo e os links embaixo, perto do polegar. */
export function Menu({ usuario }: { usuario: Usuario }) {
  const sair = useSair()
  const links = usePodeGerir() ? [...LINKS, FINANCEIRO] : LINKS
  const { escuro, trocar } = useTema()
  return (
    <header className="print:hidden flex items-center gap-3 px-4 pt-4 lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:items-stretch lg:gap-6 lg:px-5 lg:py-7">
      <Link to="/" className="flex items-center gap-3 rounded-md text-xl font-extrabold tracking-tight">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-lg bg-primary pt-1 text-lg text-primary-foreground">LV</span>
        <span className="pt-1 max-sm:sr-only">Locadora</span>
      </Link>

      <Button asChild size="lg" className="ml-auto lg:ml-0">
        <Link to="/locacao">
          <PlusIcon data-icon="inline-start" />
          Nova locação
        </Link>
      </Button>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col border-t bg-card pb-[env(safe-area-inset-bottom)] lg:static lg:flex lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent"
      >
        {links.map(({ para, texto, Icone }) => (
          <NavLink
            key={para}
            to={para}
            end={para === "/"}
            className={({ isActive }) =>
              cn(
                "flex flex-col items-center gap-1 px-1 py-2 text-xs font-semibold lg:flex-row lg:gap-3 lg:px-3 lg:rounded-lg lg:py-2.5 lg:text-base",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                isActive ? "text-farol lg:bg-accent lg:text-accent-foreground" : "text-muted-foreground hover:text-foreground",
              )
            }
          >
            <Icone aria-hidden="true" className="size-5" />
            <span className="lg:pt-0.5">{texto}</span>
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-1 lg:mt-auto">
        <p className="mr-auto hidden min-w-0 lg:block">
          <span className="block truncate font-semibold">{usuario.nome ?? usuario.login}</span>
          <span className="block text-sm text-muted-foreground">{PERFIL[usuario.perfil]}</span>
        </p>
        <Button variant="ghost" size="icon" onClick={trocar} aria-label={escuro ? "Usar tema claro" : "Usar tema escuro"}>
          {escuro ? <SunIcon /> : <MoonIcon />}
        </Button>
        <Button variant="ghost" size="sm" onClick={sair}>Sair</Button>
      </div>
    </header>
  )
}
