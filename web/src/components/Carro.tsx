import { useId } from "react"

import type { Veiculo } from "@/api/tipos"
import { cn } from "@/lib/utils"

type Tipo = "hatch" | "sedan" | "suv" | "picape"

const TIPO: Record<string, Tipo> = { Econômico: "hatch", Sedan: "sedan", SUV: "suv", Utilitário: "picape" }

const TINTA: Record<string, string> = {
  branco: "#f1f4f8", prata: "#b4bfcc", cinza: "#74818f", preto: "#262d38",
  azul: "#2f6fd0", vermelho: "#c8372d", verde: "#2f7d5b", amarelo: "#e5b52c", marrom: "#6f4e37", bege: "#cdbd9f",
}

/** Vista lateral, de frente para a direita. As rodas ficam em y=58. */
const FORMA: Record<Tipo, { corpo: string; vidros: string[]; rodas: [number, number]; traseira: number; frente: number; luz: number }> = {
  hatch: {
    corpo: "M22 58 Q14 58 14 50 L15 37 Q16 32 20 29 L36 13 Q40 8 48 8 L98 8 Q107 8 114 13 L138 30 L168 35 Q181 38 182 49 L182 54 Q182 58 177 58 Z",
    vidros: ["M34 29 L47 16 Q49 14 53 14 L75 14 L75 29 Z", "M80 14 L97 14 Q104 14 109 18 L125 30 L80 29 Z"],
    rodas: [48, 149], traseira: 14, frente: 180, luz: 40,
  },
  sedan: {
    corpo: "M12 58 Q4 58 4 50 L5 38 Q6 32 13 31 L38 28 L60 14 Q66 10 75 10 L104 10 Q113 10 120 15 L142 30 L178 35 Q193 38 194 49 L194 54 Q194 58 189 58 Z",
    vidros: ["M50 29 L66 18 Q70 16 75 16 L86 16 L86 29 Z", "M91 16 L103 16 Q110 16 115 20 L129 30 L91 29 Z"],
    rodas: [42, 158], traseira: 4, frente: 192, luz: 40,
  },
  suv: {
    corpo: "M16 58 Q9 58 9 50 L10 30 Q11 24 15 20 L24 8 Q28 4 36 4 L104 4 Q112 4 118 9 L139 27 L174 31 Q188 34 189 46 L189 53 Q189 58 184 58 Z",
    vidros: ["M25 25 L33 12 Q35 10 39 10 L52 10 L52 25 Z", "M57 10 L80 10 L80 25 L57 25 Z", "M85 10 L102 10 Q108 10 112 14 L126 27 L85 25 Z"],
    rodas: [46, 152], traseira: 9, frente: 187, luz: 36,
  },
  picape: {
    corpo: "M10 58 Q4 58 4 52 L4 31 Q4 28 8 28 L72 28 L76 10 Q78 5 85 5 L117 5 Q125 5 130 10 L146 28 L180 32 Q194 35 195 47 L195 53 Q195 58 190 58 Z",
    vidros: ["M80 27 L84 13 Q85 11 89 11 L101 11 L101 27 Z", "M106 11 L116 11 Q121 11 125 15 L136 28 L106 27 Z"],
    rodas: [42, 160], traseira: 4, frente: 193, luz: 37,
  },
}

/** O carro como ele é: a categoria define a forma, e a cor do cadastro, a pintura. */
export function Carro({ veiculo, aceso = false, className }: { veiculo: Veiculo; aceso?: boolean; className?: string }) {
  const recorte = useId()
  const f = FORMA[TIPO[veiculo.modelo?.categoria?.nome ?? ""] ?? "hatch"]
  const tinta = TINTA[(veiculo.cor ?? "").trim().toLowerCase()] ?? "#8592a3"
  return (
    <svg viewBox="0 0 200 74" aria-hidden="true" className={cn("h-auto w-full overflow-visible", className)}>
      <clipPath id={recorte}><path d={f.corpo} /></clipPath>
      <ellipse cx="100" cy="71" rx="92" ry="3" fill="#000" opacity=".28" />
      <g clipPath={`url(#${recorte})`}>
        <rect width="200" height="74" fill={tinta} />
        <rect y="46" width="200" height="28" fill="#000" opacity=".2" />
        <rect y="32.500" width="200" height="1.200" fill="#fff" opacity=".35" />
        <rect x={f.traseira - 2} y={f.luz - 4} width="9" height="8" rx="2" fill={aceso ? "#ff4a3d" : "#a5271f"} />
        <rect x={f.frente - 11} y={f.luz - 1} width="16" height="6" rx="3" fill={aceso ? "#fff6d8" : "#dbe5ef"} />
        {f.rodas.map((x) => <circle key={x} cx={x} cy="58" r="15.500" fill="#0a0f18" />)}
      </g>
      {f.vidros.map((d) => <path key={d} d={d} fill="#16263d" stroke="#0a0f18" strokeOpacity=".5" />)}
      <path d={f.corpo} fill="none" stroke="#8fa3bf" strokeOpacity=".55" strokeWidth="1" />
      {f.rodas.map((x) => (
        <g key={x}>
          <circle cx={x} cy="58" r="13" fill="#141a24" />
          <circle cx={x} cy="58" r="7.500" fill="#aab6c5" />
          <circle cx={x} cy="58" r="2.500" fill="#3b4656" />
        </g>
      ))}
    </svg>
  )
}
