const TZ = "America/Sao_Paulo"

export const qtd = (v, un = "") =>
  `${Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 3 })} ${un}`.trim()

// Datas puras (aaaa-mm-dd) são formatadas sem passar por Date, senão o fuso (UTC−3)
// faz "2026-12-05" aparecer como 04/12/2026. Timestamps usam o fuso de Brasília.
export const data = (iso) => {
  if (!iso) return "—"
  const puro = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (puro) return `${puro[3]}/${puro[2]}/${puro[1]}`
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: TZ })
}

// "Hoje, 09:42" ou "05/12, 16:10" (24 h, horário de Brasília)
export const dataHora = (iso) => {
  if (!iso) return "—"
  const d = new Date(iso)
  const dia = (x) => x.toLocaleDateString("pt-BR", { timeZone: TZ })
  const hora = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ })
  if (dia(d) === dia(new Date())) return `Hoje, ${hora}`
  return `${d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: TZ })}, ${hora}`
}

export const iniciais = (nome = "") =>
  nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("")
