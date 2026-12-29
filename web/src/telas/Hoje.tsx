import { useQuery } from "@tanstack/react-query"
import { Link, useSearchParams } from "react-router"

import { contratos as consultaContratos, veiculos as consultaVeiculos } from "@/api/consultas"
import type { Contrato, Veiculo } from "@/api/tipos"
import { Carregando, Falhou } from "@/components/Estados"
import { Carro } from "@/components/Carro"
import { Placa } from "@/components/Placa"
import { Button } from "@/components/ui/button"
import { diaEHora, moeda, plural } from "@/lib/formato"
import { estaAtrasado, percurso, prazo, previstaDe, veiculoDe } from "@/lib/locacao"
import { cn } from "@/lib/utils"
import { FichaDoContrato } from "./FichaDoContrato"

export function Hoje() {
  const [params, setParams] = useSearchParams()
  const frota = useQuery(consultaVeiculos)
  const contratos = useQuery(consultaContratos)

  if (frota.isPending || contratos.isPending) return <Carregando />
  if (frota.isError || contratos.isError) {
    const erro = frota.error ?? contratos.error!
    return <Falhou erro={erro} tentarDeNovo={() => void Promise.all([frota.refetch(), contratos.refetch()])} />
  }

  const agora = new Date()
  // Quem deveria voltar primeiro fica na pista de cima.
  const naRua = contratos.data
    .filter((c) => c.status === "ABERTO")
    .toSorted((a, b) => previstaDe(a).getTime() - previstaDe(b).getTime())
  const noPatio = frota.data.filter((v) => v.status === "DISPONIVEL")
  const naOficina = frota.data.filter((v) => v.status === "MANUTENCAO")
  const atrasados = naRua.filter((c) => estaAtrasado(c, agora)).length

  const abrir = (id: number | null) =>
    setParams((p) => {
      if (id === null) p.delete("contrato")
      else p.set("contrato", String(id))
      return p
    })

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
        {plural(naRua.length, "carro na rua", "carros na rua")}, {noPatio.length} no pátio
      </h1>
      {atrasados > 0 ? (
        <p className="mt-1 text-lg font-semibold text-destructive">
          {plural(atrasados, "carro passou da hora de voltar", "carros passaram da hora de voltar")}.
        </p>
      ) : (
        <p className="mt-1 text-lg text-muted-foreground">Nenhuma devolução atrasada.</p>
      )}

      {naRua.length > 0 ? (
        <section aria-label="Carros na rua" className="mt-6 overflow-hidden rounded-xl bg-asfalto text-white">
          <ul>
            {naRua.map((c) => <Pista key={c.id} contrato={c} agora={agora} aoAbrir={() => abrir(c.id)} />)}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="patio" className="mt-10">
        <h2 id="patio" className="text-xl font-bold">No pátio</h2>
        {noPatio.length + naOficina.length === 0 ? (
          <p className="mt-2 text-muted-foreground">
            {frota.data.length === 0 ? <>Cadastre o primeiro carro na tela <Link to="/frota" className="underline">Frota</Link>.</> : "Todos os carros estão na rua."}
          </p>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-y-8 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]">
            {noPatio.map((v) => <Vaga key={v.id} veiculo={v} />)}
            {naOficina.map((v) => <Vaga key={v.id} veiculo={v} />)}
          </ul>
        )}
      </section>

      <FichaDoContrato contrato={contratos.data.find((c) => String(c.id) === params.get("contrato"))} aoFechar={() => abrir(null)} />
    </>
  )
}

/** Uma pista por contrato: o carro anda da retirada até a devolução prevista. */
function Pista({ contrato: c, agora, aoAbrir }: { contrato: Contrato; agora: Date; aoAbrir: () => void }) {
  const veiculo = veiculoDe(c)
  if (!veiculo) return null
  const locacao = c.listaLocacao[0]
  const atrasado = estaAtrasado(c, agora)
  const andou = percurso(c, agora)
  const quando = prazo(previstaDe(c), agora)

  return (
    <li className="relative not-first:before:absolute not-first:before:inset-x-0 not-first:before:top-0 not-first:before:h-[3px] not-first:before:faixa-pista">
      <button
        type="button"
        onClick={aoAbrir}
        aria-label={`${c.cliente.nome}, ${veiculo.modelo?.nome} ${veiculo.placa}, ${quando}. Abrir contrato ${c.id}`}
        className="grid w-full gap-x-6 gap-y-2 px-4 py-4 text-left hover:bg-white/5 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#5eb0ff] sm:px-6 md:grid-cols-[12rem_minmax(0,1fr)_9rem] md:items-center"
      >
        <span className="min-w-0 max-md:flex max-md:items-baseline max-md:justify-between max-md:gap-3">
          <span className="block truncate text-lg leading-snug font-bold">{c.cliente.nome}</span>
          <span className="block shrink-0 text-sm text-[#a9bad3]">{veiculo.modelo?.nome}</span>
        </span>

        <span aria-hidden="true" className="relative block h-13">
          <span className="absolute inset-x-0 bottom-0 h-px bg-white/15" />
          <span
            className={cn(
              "absolute bottom-3 left-0 h-1.5 rounded-full bg-linear-to-r from-transparent",
              atrasado ? "to-[#ff4a3d]" : "to-[#1e90ff]",
            )}
            style={{ width: `calc(${andou} * (100% - 7.5rem) + 0.75rem)` }}
          />
          <span className="absolute bottom-0 w-30" style={{ left: `calc(${andou} * (100% - 7.5rem))` }}>
            <Carro veiculo={veiculo} aceso />
          </span>
        </span>

        <span className="max-md:flex max-md:items-baseline max-md:justify-between md:text-right">
          <span className={cn("block font-bold", atrasado && "text-[#ff8a7d]")}>{quando}</span>
          <span className="block text-sm text-[#a9bad3] tabular-nums">{diaEHora(locacao.dataDevolucao)}</span>
        </span>
      </button>
    </li>
  )
}

function Vaga({ veiculo: v }: { veiculo: Veiculo }) {
  const oficina = v.status === "MANUTENCAO"
  return (
    <li className="flex flex-col border-x-2 border-t-0 border-vaga px-4 not-last:border-r-0">
      <Carro veiculo={v} className={cn("mt-1", oficina && "opacity-60")} />
      <p className="mt-3 truncate font-bold">{v.modelo?.nome}</p>
      <p className="text-sm text-muted-foreground">{oficina ? "Na oficina" : `${moeda(v.modelo?.categoria?.valorLocacao ?? 0)} por dia`}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Placa>{v.placa}</Placa>
        {oficina ? (
          <span aria-hidden="true" className="faixa-oficina h-3 w-14 rounded-full" />
        ) : (
          <Button asChild size="sm" variant="secondary"><Link to={`/locacao?veiculo=${v.id}`} aria-label={`Alugar ${v.placa}`}>Alugar</Link></Button>
        )}
      </div>
    </li>
  )
}
