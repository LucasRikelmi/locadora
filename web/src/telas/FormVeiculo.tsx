import { useQuery } from "@tanstack/react-query"
import type { FormEvent } from "react"
import { toast } from "sonner"

import { modelos as consulta, useExcluirVeiculo, useSalvarVeiculo } from "@/api/consultas"
import type { Veiculo } from "@/api/tipos"
import { Confirmar } from "@/components/Confirmar"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"

// Mercosul (ABC1D23) ou o padrão antigo (ABC1234), que ainda circula.
const PLACA = "[A-Za-z]{3}[0-9][A-Ja-j0-9][0-9]{2}"

export function FormVeiculo({ veiculo, aoFechar }: { veiculo: Veiculo | "novo" | null; aoFechar: () => void }) {
  return (
    <Sheet open={veiculo !== null} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <SheetContent className="w-full overflow-y-auto overscroll-contain sm:max-w-md">
        {veiculo ? <Formulario veiculo={veiculo === "novo" ? undefined : veiculo} aoFechar={aoFechar} /> : null}
      </SheetContent>
    </Sheet>
  )
}

function Formulario({ veiculo, aoFechar }: { veiculo?: Veiculo; aoFechar: () => void }) {
  const modelos = useQuery(consulta)
  const salvar = useSalvarVeiculo()
  const excluir = useExcluirVeiculo()

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const dados = new FormData(e.currentTarget)
    const texto = (campo: string) => String(dados.get(campo) ?? "").trim()
    salvar.mutate(
      {
        id: veiculo?.id,
        placa: texto("placa").toUpperCase(),
        cor: texto("cor"),
        chassi: texto("chassi").toUpperCase(),
        renavam: texto("renavam"),
        km: Number(texto("km")),
        modelo: { id: Number(texto("modelo")) },
      },
      {
        onSuccess: (v) => {
          toast.success(veiculo ? `${v.placa} atualizado` : `${v.placa} cadastrado`)
          aoFechar()
        },
      },
    )
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle className="text-2xl font-bold">{veiculo ? `Editar ${veiculo.placa}` : "Cadastrar veículo"}</SheetTitle>
        <SheetDescription>A situação do carro muda sozinha, pelos contratos.</SheetDescription>
      </SheetHeader>
      <form onSubmit={enviar} className="px-4 pb-8" autoComplete="off">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="placa">Placa</FieldLabel>
            <Input id="placa" name="placa" defaultValue={veiculo?.placa} pattern={PLACA} title="Três letras e quatro caracteres, sem traço, como ABC1D23"
              maxLength={7} className="uppercase" spellCheck={false} translate="no" required />
            <FieldDescription>Sem traço, como ABC1D23.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="modelo">Modelo</FieldLabel>
            {modelos.data ? (
              <NativeSelect id="modelo" name="modelo" defaultValue={veiculo?.modelo?.id ?? ""} required>
                <NativeSelectOption value="" disabled>Escolha o modelo</NativeSelectOption>
                {modelos.data.map((m) => (
                  <NativeSelectOption key={m.id} value={m.id}>{m.marca?.nome} {m.nome} {m.ano}</NativeSelectOption>
                ))}
              </NativeSelect>
            ) : modelos.error ? <FieldError>{modelos.error.message}</FieldError> : <Spinner />}
          </Field>
          <Field>
            <FieldLabel htmlFor="cor">Cor</FieldLabel>
            <Input id="cor" name="cor" defaultValue={veiculo?.cor ?? ""} maxLength={40} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="kmVeiculo">Quilometragem</FieldLabel>
            <Input id="kmVeiculo" name="km" type="number" inputMode="numeric" min={veiculo?.km ?? 0} step={1} defaultValue={veiculo?.km ?? 0} required />
          </Field>
          <Field>
            <FieldLabel htmlFor="chassi">Chassi</FieldLabel>
            <Input id="chassi" name="chassi" defaultValue={veiculo?.chassi ?? ""} maxLength={17} className="uppercase" spellCheck={false} translate="no" />
          </Field>
          <Field>
            <FieldLabel htmlFor="renavam">Renavam</FieldLabel>
            <Input id="renavam" name="renavam" defaultValue={veiculo?.renavam ?? ""} inputMode="numeric" pattern="[0-9]{9,11}" title="De 9 a 11 números" maxLength={11} />
          </Field>
          {salvar.error ? <FieldError>{salvar.error.message}</FieldError> : null}
          <Button type="submit" size="lg" disabled={salvar.isPending || !modelos.data}>
            {salvar.isPending ? <Spinner data-icon="inline-start" /> : null}
            {veiculo ? "Salvar alterações" : "Cadastrar veículo"}
          </Button>
          {veiculo ? (
            <Confirmar
              gatilho={<Button type="button" variant="ghost" className="self-start text-destructive" disabled={excluir.isPending}>Excluir veículo</Button>}
              titulo={`Excluir ${veiculo.placa}?`}
              descricao="Só dá para excluir carro que nunca foi alugado. Não dá para desfazer."
              acao="Excluir veículo"
              aoConfirmar={() =>
                excluir.mutate(veiculo.id, {
                  onSuccess: () => {
                    toast.success(`${veiculo.placa} excluído`)
                    aoFechar()
                  },
                  onError: (e) => toast.error(e.message),
                })
              }
            />
          ) : null}
        </FieldGroup>
      </form>
    </>
  )
}
