/** Tudo que muda de um ano/cliente para outro fica aqui, num lugar só. */
export const SITE_URL = 'https://carlosdanidev.github.io/aurora-panettoneria/'
export const WHATSAPP = '5531995312787'
export const FRETE_GRATIS = 150 // acima disso (R$) o frete é grátis

/** Ceia: 24/12 às 20h (horário de Brasília). Depois do Natal, a contagem vira para o ano seguinte. */
const ceiaDe = (ano: number) => new Date(`${ano}-12-24T20:00:00-03:00`)
const NATAL_DURA = 28 * 3600 * 1000 // da ceia até o fim do dia 25, mostra "Feliz Natal"

export function ceiaStatus(now = Date.now()): { natal: boolean; alvo: Date } {
  const ano = new Date(now - 3 * 3600 * 1000).getUTCFullYear() // ano no fuso de Brasília
  const esteAno = ceiaDe(ano).getTime()
  if (now >= esteAno && now < esteAno + NATAL_DURA) return { natal: true, alvo: ceiaDe(ano) }
  return { natal: false, alvo: now < esteAno ? ceiaDe(ano) : ceiaDe(ano + 1) }
}
