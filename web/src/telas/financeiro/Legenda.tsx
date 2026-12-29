/** Fica dentro da cena, que é escura nos dois temas. */
export function Legenda({ azul, ambar }: { azul: string; ambar: string }) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#a9bad3]">
      <li className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-xs bg-entrou" />{azul}</li>
      <li className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-xs bg-gasto" />{ambar}</li>
    </ul>
  )
}
