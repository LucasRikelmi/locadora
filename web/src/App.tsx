import { lazy, Suspense } from "react"
import { Navigate, Route, Routes, useLocation } from "react-router"

import { Carregando } from "@/components/Estados"
import { Menu } from "@/components/Menu"
import { Entrar } from "@/telas/Entrar"
import { Hoje } from "@/telas/Hoje"
import { usePodeGerir, useSessao } from "./sessao"

const Agenda = lazy(() => import("@/telas/Agenda"))
const Frota = lazy(() => import("@/telas/Frota"))
const Contratos = lazy(() => import("@/telas/Contratos"))
const Financeiro = lazy(() => import("@/telas/Financeiro"))
const ImprimirContrato = lazy(() => import("@/telas/ImprimirContrato"))
const NovaLocacao = lazy(() => import("@/telas/NovaLocacao"))

export function App() {
  const sessao = useSessao()
  const podeGerir = usePodeGerir()
  const { pathname, search } = useLocation()

  if (!sessao) {
    if (pathname !== "/entrar") return <Navigate to="/entrar" state={{ de: pathname + search }} replace />
    return <Entrar />
  }

  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">
        Ir para o conteúdo
      </a>
      <div className="mx-auto max-w-[100rem] lg:flex">
      <Menu usuario={sessao.usuario} />
      <main id="conteudo" className="min-w-0 flex-1 print:p-0 px-4 pt-6 pb-28 sm:px-6 lg:py-7 lg:pr-8 lg:pl-3">
        <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/" element={<Hoje />} />
            <Route path="/agenda" element={<Agenda />} />
            <Route path="/frota" element={<Frota />} />
            <Route path="/contratos" element={<Contratos />} />
            <Route path="/contratos/:id/imprimir" element={<ImprimirContrato />} />
            {podeGerir ? <Route path="/financeiro/:visao?" element={<Financeiro />} /> : null}
            <Route path="/locacao" element={<NovaLocacao />} />
            <Route path="/entrar" element={<VoltarParaOnde />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      </div>
    </>
  )
}

function VoltarParaOnde() {
  const { state } = useLocation() as { state: { de?: string } | null }
  return <Navigate to={state?.de ?? "/"} replace />
}
