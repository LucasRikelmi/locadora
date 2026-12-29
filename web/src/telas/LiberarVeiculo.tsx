import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { useLiberarVeiculo } from "@/api/consultas"
import type { Veiculo } from "@/api/tipos"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

export function LiberarVeiculo({ veiculo }: { veiculo: Veiculo }) {
  const [aberto, setAberto] = useState(false)
  const liberar = useLiberarVeiculo()

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const dados = new FormData(e.currentTarget)
    // Liberado, o carro perde este botão. O onSuccess do mutate não roda em tela desmontada.
    liberar
      .mutateAsync({ id: veiculo.id, descricao: String(dados.get("descricao")).trim(), custo: Number(dados.get("custo")) })
      .then(() => toast.success(`${veiculo.placa} liberado da oficina`), () => undefined) // o erro já aparece no formulário
  }

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild><Button variant="secondary" size="sm">Liberar</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Liberar {veiculo.placa} da oficina</DialogTitle>
          <DialogDescription>O carro volta para o pátio e já pode ser alugado.</DialogDescription>
        </DialogHeader>
        <form onSubmit={enviar} autoComplete="off">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="descricao">O que foi feito</FieldLabel>
              <Input id="descricao" name="descricao" maxLength={200} />
            </Field>
            <Field>
              <FieldLabel htmlFor="custo">Quanto custou, em reais</FieldLabel>
              <Input id="custo" name="custo" type="number" inputMode="decimal" min={0} max={1_000_000} step="0.01" defaultValue="0" required />
              <FieldDescription>Entra como gasto do carro no financeiro. Deixe zero se não custou nada.</FieldDescription>
            </Field>
            {liberar.error ? <FieldError>{liberar.error.message}</FieldError> : null}
            <Button type="submit" size="lg" disabled={liberar.isPending}>
              {liberar.isPending ? <Spinner data-icon="inline-start" /> : null}
              Liberar carro
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  )
}
