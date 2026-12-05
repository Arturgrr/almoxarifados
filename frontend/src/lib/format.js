// Quantidades chegam como string ("18.5"). Só formatamos para exibir; nunca calculamos com elas.
export const qtd = (v, un = "") =>
  `${Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 3 })} ${un}`.trim()

export const data = (iso) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "—")

export const iniciais = (nome = "") =>
  nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("")
