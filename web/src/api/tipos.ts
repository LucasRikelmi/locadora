export type Perfil = "ADMIN" | "GESTOR" | "OPERADOR"
export type StatusVeiculo = "DISPONIVEL" | "ALUGADO" | "MANUTENCAO"
export type StatusContrato = "ABERTO" | "FECHADO" | "CANCELADO"
export type TipoPagamento = "PIX" | "CREDITO" | "DEBITO" | "DINHEIRO"

export interface Usuario {
  id: number
  nome: string | null
  login: string
  perfil: Perfil
}

export interface Sessao {
  token: string
  expiraEm: string
  usuario: Usuario
}

export interface Categoria {
  id: number
  nome: string
  /** Valor da diária. A API usa este nome por compatibilidade. */
  valorLocacao: number
}

export interface Modelo {
  id: number
  nome: string
  ano: number | null
  marca: { id: number; nome: string } | null
  categoria: Categoria | null
}

export interface Veiculo {
  id: number
  placa: string
  cor: string | null
  chassi: string | null
  renavam: string | null
  km: number | null
  status: StatusVeiculo
  modelo: Modelo | null
}

export interface Cliente {
  id: number
  nome: string
  cpf: string | null
  cnh: string | null
  contato: { id?: number; email: string | null; celular: string | null } | null
}

export interface Locacao {
  id: number
  dataRetirada: string
  dataDevolucao: string
  valorLocacao: number
  veiculo: Veiculo
  listaOcorrencias: { id: number; descricao: string }[]
}

export interface Contrato {
  id: number
  dataContrato: string
  dataDevolucaoReal: string | null
  status: StatusContrato
  valorCaucao: number | null
  valorTotal: number
  funcionario: { id: number; nome: string | null }
  cliente: Cliente
  listaLocacao: Locacao[]
  pagamento: { valorTotal: number; tipoPagamento: TipoPagamento } | null
}

export interface NovoContrato {
  cliente: { id: number }
  valorCaucao: number
  listaLocacao: { veiculo: { id: number }; dataRetirada: string; dataDevolucao: string }[]
}

export interface Devolucao {
  dataDevolucaoReal: string
  kmAtual: number
  temAvaria: boolean
  obsAvaria: string
  tipoPagamento: TipoPagamento
  valorTotalFinal: number
}

export interface DadosVeiculo {
  id?: number
  placa: string
  cor: string
  chassi: string
  renavam: string
  km: number
  modelo: { id: number }
}

export interface CarroFinanceiro {
  veiculoId: number
  recebido: number
  oficina: number
}

export interface ResumoFinanceiro {
  /** Do mais antigo ao atual. "mes" vem como "2026-12". */
  meses: { mes: string; recebido: number; oficina: number }[]
  mesAnteriorAteHoje: number
  formas: { tipo: TipoPagamento; valor: number; contratos: number }[]
  carros: CarroFinanceiro[]
}

export interface Movimento {
  dia: string
  origem: "CONTRATO" | "OFICINA"
  contratoId: number | null
  descricao: string | null
  placas: string | null
  forma: TipoPagamento | null
  /** Positivo entra, negativo sai. */
  valor: number
}

export interface Liberacao {
  id: number
  descricao: string
  custo: number
}

export type NovoCliente = Omit<Cliente, "id">
