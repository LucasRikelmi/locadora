import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router"

import { ErroApi } from "@/api/cliente"
import { Toaster } from "@/components/ui/sonner"
import { aplicarTema } from "@/lib/tema"
import { App } from "./App"
import "./index.css"

aplicarTema()

const cache = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Repetir só ajuda quando a rede ou o servidor falhou, não em 401 ou 403.
      retry: (tentativas, erro) => tentativas < 2 && !(erro instanceof ErroApi && erro.status >= 400 && erro.status < 500),
    },
  },
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={cache}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      <Toaster position="bottom-center" />
    </QueryClientProvider>
  </StrictMode>,
)
