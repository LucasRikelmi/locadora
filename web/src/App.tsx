import { lazy, Suspense } from "react"
import { Navigate, Route, Routes, useLocation } from "react-router"

import { Cabecalho } from "@/components/Cabecalho"
import { Carregando } from "@/components/Estados"
import { Agenda } from "@/telas/Agenda"
import { Entrar } from "@/telas/Entrar"
import { useSessao } from "./sessao"

const Frota = lazy(() => import("@/telas/Frota"))
const Contratos = lazy(() => import("@/telas/Contratos"))
const NovaLocacao = lazy(() => import("@/telas/NovaLocacao"))

export function App() {
  const sessao = useSessao()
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
      <Cabecalho usuario={sessao.usuario} />
      <main id="conteudo" className="mx-auto max-w-[96rem] px-4 pt-6 pb-16 sm:px-6">
        <Suspense fallback={<Carregando />}>
          <Routes>
            <Route path="/" element={<Agenda />} />
            <Route path="/frota" element={<Frota />} />
            <Route path="/contratos" element={<Contratos />} />
            <Route path="/locacao" element={<NovaLocacao />} />
            <Route path="/entrar" element={<VoltarParaOnde />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
    </>
  )
}

function VoltarParaOnde() {
  const { state } = useLocation() as { state: { de?: string } | null }
  return <Navigate to={state?.de ?? "/"} replace />
}
