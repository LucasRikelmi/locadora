import { expect, it } from "vitest"

import { csv } from "./csv"

it("abre certo no Excel em português", () => {
  expect(csv([["Dia", "Valor"], ["01/12/2026", -1234.5]])).toBe("\ufeffDia;Valor\r\n01/12/2026;-1234,50\r\n")
})

it("protege aspas, separador e quebra de linha", () => {
  expect(csv([['a;b', 'diz "oi"', "x\ny", null]])).toBe('\ufeff"a;b";"diz ""oi""";"x\ny";\r\n')
})

it.each(["=1+1", "+55", "-2", "@SUM(A1)"])("texto %s não vira fórmula", (t) => expect(csv([[t]])).toBe(`\ufeff'${t}\r\n`))
