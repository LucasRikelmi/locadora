import { useQuery } from "@tanstack/react-query"
import { ArrowLeftIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link, useParams } from "react-router"

import { contratos as consulta } from "@/api/consultas"
import { Carregando, Falhou } from "@/components/Estados"
import { BotaoImprimir, CabecalhoDoPapel, Papel } from "@/components/Papel"
import { Button } from "@/components/ui/button"
import { dataEHora, moeda, PAGAMENTO, plural } from "@/lib/formato"
import { calcularDiarias } from "@/lib/locacao"

export default function ImprimirContrato() {
  const { id } = useParams()
  const { data, error, isPending, refetch } = useQuery(consulta)

  if (isPending) return <Carregando />
  if (error) return <Falhou erro={error} tentarDeNovo={() => void refetch()} />

  const c = data.find((outro) => String(outro.id) === id)
  if (!c) {
    return (
      <>
        <h1 className="text-3xl font-extrabold tracking-tight">Contrato não encontrado</h1>
        <p className="mt-2 text-muted-foreground">Ele pode ter sido excluído. <Link to="/contratos" className="underline">Ver contratos</Link></p>
      </>
    )
  }

  const fechado = c.status === "FECHADO"
  const titulo = fechado ? `Comprovante de devolução, contrato ${c.id}` : `Contrato de locação ${c.id}`
  const ocorrencias = c.listaLocacao.flatMap((l) => l.listaOcorrencias)
  const contratado = c.listaLocacao.reduce((soma, l) => soma + l.valorLocacao, 0)
  const diferenca = Math.round((c.valorTotal - contratado) * 100) / 100

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-3xl font-extrabold tracking-tight">{fechado ? "Comprovante de devolução" : "Contrato de locação"}</h1>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary"><Link to="/contratos"><ArrowLeftIcon data-icon="inline-start" />Contratos</Link></Button>
          <BotaoImprimir />
        </div>
      </div>

      <Papel arquivo={`${fechado ? "comprovante" : "contrato"}-${c.id}`}>
        <CabecalhoDoPapel titulo={titulo} detalhe={`Emitido em ${dataEHora(new Date())}`} />

        <Bloco titulo="Cliente">
          <Dado nome="Nome">{c.cliente.nome}</Dado>
          <Dado nome="CPF">{c.cliente.cpf || "Não informado"}</Dado>
          <Dado nome="CNH">{c.cliente.cnh || "Não informada"}</Dado>
          <Dado nome="Contato">{c.cliente.contato?.celular || c.cliente.contato?.email || "Não informado"}</Dado>
        </Bloco>

        {c.listaLocacao.map((l) => (
          <Bloco key={l.id} titulo="Veículo">
            <Dado nome="Modelo">{[l.veiculo.modelo?.marca?.nome, l.veiculo.modelo?.nome, l.veiculo.modelo?.ano].filter(Boolean).join(" ")}</Dado>
            <Dado nome="Placa">{l.veiculo.placa}</Dado>
            <Dado nome="Cor">{l.veiculo.cor || "Não informada"}</Dado>
            <Dado nome="Retirada">{dataEHora(l.dataRetirada)}</Dado>
            <Dado nome="Devolução prevista">{dataEHora(l.dataDevolucao)}</Dado>
            <Dado nome="Valor">{moeda(l.valorLocacao)} por {plural(calcularDiarias(new Date(l.dataRetirada), new Date(l.dataDevolucao)), "diária", "diárias")}</Dado>
          </Bloco>
        ))}

        <Bloco titulo={fechado ? "Devolução e pagamento" : "Valores"}>
          {c.dataDevolucaoReal ? <Dado nome="Devolvido em">{dataEHora(c.dataDevolucaoReal)}</Dado> : null}
          <Dado nome="Caução">{moeda(c.valorCaucao ?? 0)}</Dado>
          {fechado && diferenca !== 0 ? <Dado nome={diferenca > 0 ? "Acréscimo" : "Desconto"}>{moeda(Math.abs(diferenca))}</Dado> : null}
          <Dado nome={fechado ? "Total pago" : "Total"}><strong>{moeda(c.pagamento?.valorTotal ?? c.valorTotal)}</strong></Dado>
          {c.pagamento ? <Dado nome="Forma de pagamento">{PAGAMENTO[c.pagamento.tipoPagamento]}</Dado> : null}
          {ocorrencias.length > 0 ? <Dado nome="Ocorrências">{ocorrencias.map((o) => o.descricao).join("; ")}</Dado> : null}
          <Dado nome="Atendimento">{c.funcionario.nome ?? "Não informado"}</Dado>
        </Bloco>

        <div className="mt-20 grid grid-cols-2 gap-10 text-center text-sm break-inside-avoid">
          <p className="border-t border-[#101b2d] pt-2">{c.cliente.nome}</p>
          <p className="border-t border-[#101b2d] pt-2">Locadora</p>
        </div>
      </Papel>
    </>
  )
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-7 break-inside-avoid">
      <h3 className="font-bold">{titulo}</h3>
      <dl className="mt-2 grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3 print:grid-cols-3">{children}</dl>
    </section>
  )
}

function Dado({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#4a5b75]">{nome}</dt>
      <dd className="text-sm break-words tabular-nums">{children}</dd>
    </div>
  )
}
