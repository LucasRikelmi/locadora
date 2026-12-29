import { PrinterIcon } from "lucide-react"
import { useState, type FormEvent } from "react"
import { Link } from "react-router"
import { toast } from "sonner"

import { useEncerrarContrato, useExcluirContrato } from "@/api/consultas"
import type { Contrato, TipoPagamento } from "@/api/tipos"
import { Confirmar } from "@/components/Confirmar"
import { Carro } from "@/components/Carro"
import { Placa } from "@/components/Placa"
import { SituacaoContrato } from "@/components/Situacao"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { diaEHora, isoLocal, km, moeda, PAGAMENTO } from "@/lib/formato"
import { estaAtrasado, valorNaDevolucao, veiculoDe } from "@/lib/locacao"
import { usePodeGerir } from "@/sessao"

export function FichaDoContrato({ contrato, aoFechar }: { contrato?: Contrato; aoFechar: () => void }) {
  return (
    <Sheet open={contrato !== undefined} onOpenChange={(aberto) => !aberto && aoFechar()}>
      <SheetContent className="w-full overflow-y-auto overscroll-contain sm:max-w-md">
        {contrato ? <Conteudo key={contrato.id} contrato={contrato} aoFechar={aoFechar} /> : null}
      </SheetContent>
    </Sheet>
  )
}

function Conteudo({ contrato: c, aoFechar }: { contrato: Contrato; aoFechar: () => void }) {
  const podeGerir = usePodeGerir()
  const excluir = useExcluirContrato()
  const [acabouDeFechar, setAcabouDeFechar] = useState(false)
  const locacao = c.listaLocacao[0]
  const veiculo = veiculoDe(c)
  const ocorrencias = c.listaLocacao.flatMap((l) => l.listaOcorrencias)
  const tipo = c.status !== "ABERTO" ? "encerrado" : estaAtrasado(c, new Date()) ? "atrasado" : "aberto"

  return (
    <>
      <SheetHeader className="gap-5 pt-8">
        {veiculo ? (
          <div className="flex items-end justify-between gap-6 pr-8">
            <Carro veiculo={veiculo} aceso={c.status === "ABERTO"} className="max-w-52" />
            <Placa>{veiculo.placa}</Placa>
          </div>
        ) : null}
        <div>
          <SheetTitle className="text-2xl font-bold">{c.cliente.nome}</SheetTitle>
          <SheetDescription className="text-base">
            Contrato {c.id}, {veiculo?.modelo?.nome}
          </SheetDescription>
        </div>
      </SheetHeader>

      <div className="flex flex-col gap-8 px-4 pb-8">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 [&>dt]:text-muted-foreground">
          <dt>Situação</dt>
          <dd><SituacaoContrato tipo={tipo} /></dd>
          <dt>Retirada</dt>
          <dd>{diaEHora(locacao.dataRetirada)}</dd>
          <dt>Devolução prevista</dt>
          <dd>{diaEHora(locacao.dataDevolucao)}</dd>
          {c.dataDevolucaoReal ? (
            <>
              <dt>Devolvido</dt>
              <dd>{diaEHora(c.dataDevolucaoReal)}</dd>
            </>
          ) : null}
          <dt>Valor</dt>
          <dd className="font-bold">{moeda(c.valorTotal)}</dd>
          <dt>Caução</dt>
          <dd>{moeda(c.valorCaucao ?? 0)}</dd>
          {c.pagamento ? (
            <>
              <dt>Pagamento</dt>
              <dd>{PAGAMENTO[c.pagamento.tipoPagamento]}</dd>
            </>
          ) : null}
          <dt>Contato</dt>
          <dd className="min-w-0 break-words">{c.cliente.contato?.celular || c.cliente.contato?.email || "Não informado"}</dd>
          <dt>Atendimento</dt>
          <dd>{c.funcionario.nome ?? "Não informado"}</dd>
          {ocorrencias.length > 0 ? (
            <>
              <dt>Ocorrências</dt>
              <dd>{ocorrencias.map((o) => o.descricao).join("; ")}</dd>
            </>
          ) : null}
        </dl>

        {acabouDeFechar ? (
          <p role="status" className="rounded-lg bg-muted p-4 font-semibold">
            Devolução registrada. {veiculo?.status === "MANUTENCAO" ? "O carro foi para a oficina." : "O carro está disponível."}
          </p>
        ) : null}
        <Button asChild size={acabouDeFechar ? "lg" : "default"} variant={acabouDeFechar ? "default" : "secondary"}>
          <Link to={`/contratos/${c.id}/imprimir`}>
            <PrinterIcon data-icon="inline-start" />
            {c.status === "ABERTO" ? "Imprimir contrato" : "Imprimir comprovante"}
          </Link>
        </Button>

        {c.status === "ABERTO" ? <FormDevolucao contrato={c} aoRegistrar={() => setAcabouDeFechar(true)} /> : null}

        {podeGerir ? (
          <Confirmar
            gatilho={<Button variant="ghost" className="self-start text-destructive" disabled={excluir.isPending}>Excluir contrato</Button>}
            titulo={`Excluir o contrato ${c.id}?`}
            descricao="O histórico e o pagamento são apagados e não dá para desfazer. Se o contrato estiver aberto, o carro volta a ficar disponível."
            acao="Excluir contrato"
            aoConfirmar={() =>
              excluir.mutate(c.id, {
                onSuccess: () => {
                  toast.success(`Contrato ${c.id} excluído`)
                  aoFechar()
                },
                onError: (e) => toast.error(e.message),
              })
            }
          />
        ) : null}
      </div>
    </>
  )
}

function FormDevolucao({ contrato, aoRegistrar }: { contrato: Contrato; aoRegistrar: () => void }) {
  const podeDarDesconto = usePodeGerir()
  const encerrar = useEncerrarContrato()
  const kmAtual = veiculoDe(contrato)?.km ?? 0
  const [devolvido, setDevolvido] = useState(() => isoLocal(new Date()))
  const [valorDigitado, setValorDigitado] = useState<string | null>(null)
  const [avaria, setAvaria] = useState(false)

  const sugerido = devolvido ? valorNaDevolucao(contrato, new Date(devolvido)) : contrato.valorTotal
  const extra = sugerido - contrato.valorTotal

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const dados = new FormData(e.currentTarget)
    // O formulário some quando o contrato fecha, e o onSuccess do mutate não roda em tela desmontada.
    encerrar.mutateAsync({
      id: contrato.id,
      dataDevolucaoReal: devolvido,
      kmAtual: Number(dados.get("km")),
      temAvaria: avaria,
      obsAvaria: String(dados.get("obsAvaria") ?? "").trim(),
      tipoPagamento: dados.get("pagamento") as TipoPagamento,
      valorTotalFinal: Number(valorDigitado ?? sugerido),
    }).then(aoRegistrar, () => undefined) // o erro já aparece no formulário
  }

  return (
    <form onSubmit={enviar} className="border-t pt-6">
      <FieldGroup>
        <h3 className="text-xl font-bold">Registrar devolução</h3>
        <Field>
          <FieldLabel htmlFor="devolvido">Devolvido em</FieldLabel>
          <Input
            id="devolvido" type="datetime-local" required
            min={contrato.listaLocacao[0].dataRetirada.slice(0, 16)}
            value={devolvido} onChange={(e) => setDevolvido(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="km">Quilometragem no painel</FieldLabel>
          <Input id="km" name="km" type="number" inputMode="numeric" min={kmAtual} step={1} defaultValue={kmAtual} required />
          <FieldDescription>Saiu com {km(kmAtual)}.</FieldDescription>
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="avaria" checked={avaria} onCheckedChange={(v) => setAvaria(v === true)} />
          <FieldLabel htmlFor="avaria">Voltou com avaria</FieldLabel>
        </Field>
        {avaria ? (
          <Field>
            <FieldLabel htmlFor="obsAvaria">O que aconteceu com o carro</FieldLabel>
            <Textarea id="obsAvaria" name="obsAvaria" maxLength={200} required />
            <FieldDescription>O carro vai para a oficina e só volta quando a gestão liberar.</FieldDescription>
          </Field>
        ) : null}
        <Field>
          <FieldLabel htmlFor="pagamento">Forma de pagamento</FieldLabel>
          <NativeSelect id="pagamento" name="pagamento" defaultValue="PIX">
            {Object.entries(PAGAMENTO).map(([valor, texto]) => (
              <NativeSelectOption key={valor} value={valor}>{texto}</NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="valor">Valor a cobrar, em reais</FieldLabel>
          <Input
            id="valor" type="number" inputMode="decimal" step="0.01" required
            min={podeDarDesconto ? 0 : contrato.valorTotal}
            value={valorDigitado ?? sugerido.toFixed(2)}
            onChange={(e) => setValorDigitado(e.target.value)}
          />
          <FieldDescription>
            {extra > 0
              ? `Inclui ${moeda(extra)} pelas diárias além do previsto.`
              : podeDarDesconto ? "Valor do contrato. Você pode dar desconto." : "Valor do contrato. Desconto, só com a gestão."}
          </FieldDescription>
        </Field>
        {encerrar.error ? <FieldError>{encerrar.error.message}</FieldError> : null}
        <Button type="submit" size="lg" disabled={encerrar.isPending}>
          {encerrar.isPending ? <Spinner data-icon="inline-start" /> : null}
          Registrar devolução
        </Button>
      </FieldGroup>
    </form>
  )
}
