import { useEffect, useRef } from "react"

interface Farol {
  /** Distância até quem olha: 1 é ao lado, LONGE é o horizonte. */
  z: number
  faixa: number
  vindo: boolean
  velocidade: number
  rastro: number
}

const PERTO = 0.6
const LONGE = 34
const QUANTOS = 26

/** Foto de longa exposição de uma estrada: faróis chegam, lanternas somem na curva. */
export function EstradaNoturna({ className }: { className?: string }) {
  const tela = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = tela.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const parado = matchMedia("(prefers-reduced-motion: reduce)").matches
    const farois = Array.from({ length: QUANTOS }, (_, i) => novo(i, 1 + Math.random() * LONGE))
    let largura = 0
    let altura = 0
    let quadro = 0
    let antes = 0

    const ponto = (z: number, x: number, y = 0): [number, number] => {
      const perto = 1 / z
      const curva = largura * 0.3 * (1 - perto) ** 3
      return [largura * 0.4 + curva + (x * largura * 0.4) / z, altura * 0.4 + ((0.62 - y) * altura) / z]
    }

    function linha(x: number, y: number, de: number, ate: number, cor: string, grossura: number) {
      // Passos iguais na tela, não na distância: a curva fica lisa perto de quem olha.
      const passos = 32
      const z = (i: number) => de * (ate / de) ** (i / passos)
      ctx!.strokeStyle = cor
      for (let i = 0; i < passos; i++) {
        ctx!.globalAlpha = (1 - i / passos) * Math.min(1, Math.max(0, 1.25 - z(i) / LONGE))
        ctx!.lineWidth = Math.max(0.7, grossura / z(i))
        ctx!.beginPath()
        ctx!.moveTo(...ponto(z(i), x, y))
        ctx!.lineTo(...ponto(z(i + 1), x, y))
        ctx!.stroke()
      }
    }

    function desenhar() {
      ctx!.globalAlpha = 1
      ctx!.fillStyle = "#0a1220"
      ctx!.fillRect(0, 0, largura, altura)

      // Asfalto, bordas e a faixa do meio.
      const borda = (x: number) => Array.from({ length: 40 }, (_, i) => ponto(PERTO * (LONGE / PERTO) ** (i / 39), x))
      ctx!.fillStyle = "#0e192b"
      ctx!.beginPath()
      for (const p of [...borda(-1.5), ...borda(1.5).reverse()]) ctx!.lineTo(...p)
      ctx!.fill()
      for (const x of [-1.5, 1.5]) linha(x, 0, PERTO, LONGE, "#55698a", 4)
      for (let z = PERTO; z < LONGE; z *= 1.45) linha(0, 0, z, z * 1.18, "#8fa3c2", 5)

      ctx!.globalCompositeOperation = "lighter"
      for (const f of farois) {
        const cor = f.vindo ? "#7fc0ff" : "#ff4a3d"
        const cabeca = Math.max(PERTO, f.z)
        const cauda = Math.max(PERTO, f.vindo ? f.z + f.rastro : f.z - f.rastro)
        for (const lado of [-0.13, 0.13]) {
          linha(f.faixa + lado, 0.14, cabeca, cauda, cor, f.vindo ? 8 : 6)
          if (f.z > PERTO) {
            const [x, y] = ponto(f.z, f.faixa + lado, 0.14)
            ctx!.globalAlpha = 0.95
            ctx!.fillStyle = f.vindo ? "#f2f8ff" : "#ff8a7d"
            ctx!.beginPath()
            ctx!.arc(x, y, Math.max(0.9, 8 / f.z), 0, Math.PI * 2)
            ctx!.fill()
          }
        }
      }
      ctx!.globalCompositeOperation = "source-over"
    }

    function animar(agora: number) {
      const s = Math.min(0.05, (agora - antes) / 1000)
      antes = agora
      farois.forEach((f, i) => {
        f.z += (f.vindo ? -1 : 1) * f.velocidade * s
        if (f.z + f.rastro < PERTO || f.z - f.rastro > LONGE) farois[i] = novo(i, f.vindo ? LONGE : PERTO)
      })
      desenhar()
      quadro = requestAnimationFrame(animar)
    }

    const ajuste = new ResizeObserver(() => {
      const escala = Math.min(devicePixelRatio, 2)
      largura = canvas.clientWidth
      altura = canvas.clientHeight
      canvas.width = largura * escala
      canvas.height = altura * escala
      ctx.setTransform(escala, 0, 0, escala, 0, 0)
      desenhar()
    })
    ajuste.observe(canvas)
    if (!parado) quadro = requestAnimationFrame((t) => { antes = t; animar(t) })
    return () => {
      ajuste.disconnect()
      cancelAnimationFrame(quadro)
    }
  }, [])

  return <canvas ref={tela} aria-hidden="true" className={className} />
}

function novo(i: number, z: number): Farol {
  const vindo = i % 2 === 0
  const faixa = (i % 4 < 2 ? 0.42 : 1.08) * (vindo ? -1 : 1)
  return { z, faixa, vindo, velocidade: 3.5 + Math.random() * 3, rastro: 2.5 + Math.random() * 4 }
}
