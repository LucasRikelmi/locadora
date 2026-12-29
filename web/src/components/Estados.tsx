import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function Carregando() {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Carregando…</span>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-72 w-full" />
    </div>
  )
}

export function Falhou({ erro, tentarDeNovo }: { erro: Error; tentarDeNovo: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Não foi possível carregar</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        {erro.message}
        <Button variant="outline" onClick={tentarDeNovo}>Tentar de novo</Button>
      </AlertDescription>
    </Alert>
  )
}
