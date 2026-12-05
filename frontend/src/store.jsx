// Estado em memória com dados de exemplo. Cada função aqui vira uma chamada à API depois.
// As regras (RN04, RN05, RN06, RN07, RN09, RN11, RN12) já estão aplicadas para validar a UX,
// mas o backend é quem deve garantir tudo (transação + NUMERIC).
import { createContext, useContext, useState } from 'react'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
export const hoje = () => new Date().toISOString().slice(0, 10)
const r3 = (n) => Math.round(n * 1000) / 1000
export const nomeDe = (lista, id) => lista.find((x) => x.id === id)?.nome ?? '-'

const USUARIOS = [
  { id: 1, nome: 'Ana Prado', email: 'admin@a2g.com', perfil: 'admin', ativo: true },
  { id: 2, nome: 'Carlos Lima', email: 'obra@a2g.com', perfil: 'obra', ativo: true },
]
const OBRAS = [
  { id: 1, nome: 'Residencial Aurora', status: 'ativa', inicio: '2026-03-01', equipe: [2] },
  { id: 2, nome: 'Galpão Industrial Betim', status: 'ativa', inicio: '2026-06-15', equipe: [] },
  { id: 3, nome: 'Edifício Pampulha', status: 'concluida', inicio: '2025-01-10', equipe: [2] },
]
const ITENS = [
  { id: 1, nome: 'Cimento CP-II 50 kg', tipo: 'material', categoria: 'Aglomerantes', un: 'saco', granel: false, tol: 0, ativo: true },
  { id: 2, nome: 'Areia média', tipo: 'material', categoria: 'Agregados', un: 'm³', granel: true, tol: 5, ativo: true },
  { id: 3, nome: 'Vergalhão 10 mm', tipo: 'material', categoria: 'Aço', un: 'un', granel: false, tol: 0, ativo: true },
  { id: 4, nome: 'Furadeira de impacto', tipo: 'equipamento', categoria: 'Ferramentas', un: 'un', granel: false, tol: 0, ativo: true },
]
const FORNECEDORES = [
  { id: 1, nome: 'Casa do Construtor', ativo: true },
  { id: 2, nome: 'Depósito Central', ativo: true },
]
const m = (id, obraId, itemId, tipo, delta, data, userId, extra = {}) =>
  ({ id, obraId, itemId, tipo, delta, data, userId, criadoEm: data + 'T08:00:00', ...extra })
const MOVS = [
  m(1, 1, 1, 'entrada', 200, '2026-03-05', 2, { origemTipo: 'compra', origem: 'administracao', fornecedorId: 1 }),
  m(2, 1, 2, 'entrada', 30, '2026-03-05', 2, { origemTipo: 'compra', origem: 'obra', fornecedorId: 2 }),
  m(3, 1, 3, 'entrada', 120, '2026-03-08', 2, { origemTipo: 'compra', origem: 'obra', fornecedorId: 1 }),
  m(4, 1, 1, 'saida', -45, '2026-04-10', 2, { destino: 'Fundação bloco A', retiradoPor: 'João' }),
  m(5, 1, 2, 'perda', -1.5, '2026-05-02', 2, { motivo: 'Chuva forte' }),
  m(6, 2, 1, 'entrada', 80, '2026-06-20', 1, { origemTipo: 'compra', origem: 'administracao', fornecedorId: 2 }),
]

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [usuarios] = useState(USUARIOS)
  const [obras] = useState(OBRAS)
  const [itens, setItens] = useState(ITENS)
  const [fornecedores, setFornecedores] = useState(FORNECEDORES)
  const [movs, setMovs] = useState(MOVS)

  const login = (email) => {
    const u = usuarios.find((x) => x.email === email.trim().toLowerCase() && x.ativo)
    if (!u) return 'E-mail ou senha incorretos.' // mensagem genérica (RF01)
    setUser(u)
    return null
  }
  const logout = () => setUser(null)

  const obrasVisiveis = () =>
    user.perfil === 'admin' ? obras : obras.filter((o) => o.equipe.includes(user.id))

  // RN04: saldo sempre calculado pelas movimentações
  const saldo = (obraId, itemId) =>
    r3(movs.filter((x) => x.obraId === obraId && x.itemId === itemId).reduce((s, x) => s + x.delta, 0))

  const validaQtd = (item, q) => {
    if (!(q > 0)) return 'A quantidade deve ser maior que zero.'
    if (item.un === 'un' && !Number.isInteger(q)) return `${item.nome} só aceita números inteiros.`
    if (Math.abs(q * 1000 - Math.round(q * 1000)) > 1e-6) return 'Use no máximo 3 casas decimais.'
    return null
  }

  const novoId = () => Date.now() + Math.random()
  const registro = (obraId, o) => ({ id: novoId(), obraId, userId: user.id, criadoEm: new Date().toISOString(), ...o })

  // Lote atômico: valida tudo antes de gravar qualquer linha.
  const lancarLote = (base, linhas) => {
    const obra = obras.find((o) => o.id === base.obraId)
    if (obra.status === 'concluida') return 'Empreendimento concluído não aceita movimentações.' // RN09
    if (base.data > hoje()) return 'A data não pode ser futura.' // RN12
    if (base.data < obra.inicio) return 'A data não pode ser anterior ao início do empreendimento.'
    if (base.tipo === 'entrada' && base.origemTipo === 'compra' && !base.fornecedorId) return 'A compra exige fornecedor.'
    if (base.tipo === 'saida' && !(base.destino.trim() && base.retiradoPor.trim()))
      return 'A saída exige destino/serviço e quem retirou.'
    if (base.tipo === 'perda' && !base.motivo.trim()) return 'A perda exige motivo.'

    const parcial = {}
    const novos = []
    for (const l of linhas) {
      const item = itens.find((i) => i.id === l.itemId)
      if (!item) return 'Escolha os itens a partir da lista de sugestões.'
      const q = Number(l.qtd)
      const erroQ = validaQtd(item, q)
      if (erroQ) return erroQ
      const atual = parcial[item.id] ?? saldo(base.obraId, item.id)
      const delta = base.tipo === 'entrada' ? q : -q
      if (r3(atual + delta) < 0) return `Saldo insuficiente de ${item.nome} (disponível: ${atual} ${item.un}).` // RN05
      parcial[item.id] = r3(atual + delta)
      novos.push(registro(base.obraId, { ...base, itemId: item.id, delta }))
    }
    setMovs((prev) => [...novos, ...prev])
    return null
  }

  // RN06: estorno com justificativa, nunca edição/exclusão
  const estornar = (id, justificativa) => {
    const orig = movs.find((x) => x.id === id)
    if (!justificativa?.trim()) return 'A justificativa é obrigatória.'
    if (user.perfil !== 'admin' && orig.userId !== user.id) return 'Você só pode estornar os próprios lançamentos.'
    if (r3(saldo(orig.obraId, orig.itemId) - orig.delta) < 0) return 'O estorno deixaria o saldo negativo.'
    setMovs((prev) => [
      registro(orig.obraId, { itemId: orig.itemId, tipo: 'estorno', delta: -orig.delta, data: hoje(), estornoDe: id, motivo: justificativa }),
      ...prev,
    ])
    return null
  }

  // RN07: variação natural (granel dentro da tolerância) x perda/sobra com justificativa
  const classificaInventario = (item, sistema, contado) => {
    const dif = r3(contado - sistema)
    if (dif === 0) return { dif, classe: 'sem' }
    const pct = sistema > 0 ? (Math.abs(dif) / sistema) * 100 : 100
    if (item.granel && pct <= item.tol) return { dif, pct, classe: 'natural' }
    return { dif, pct, classe: dif < 0 ? 'perda' : 'sobra' }
  }
  const inventariar = (obraId, itemId, contado, justificativa) => {
    const item = itens.find((i) => i.id === itemId)
    if (!item) return 'Escolha um item.'
    const erroQ = contado === 0 ? null : validaQtd(item, contado)
    if (erroQ || contado < 0) return erroQ || 'A contagem não pode ser negativa.'
    const c = classificaInventario(item, saldo(obraId, itemId), contado)
    if (c.classe === 'sem') return 'Contagem igual ao saldo, nada a ajustar.'
    if (c.classe !== 'natural' && !justificativa.trim()) return 'Diferença fora da tolerância: informe a justificativa.'
    setMovs((prev) => [
      registro(obraId, { itemId, tipo: 'ajuste', delta: c.dif, data: hoje(), classe: c.classe, motivo: justificativa }),
      ...prev,
    ])
    return null
  }

  const addItem = (i) => setItens((p) => [...p, { ...i, id: novoId(), ativo: true }])
  const addFornecedor = (nome) => setFornecedores((p) => [...p, { id: novoId(), nome, ativo: true }])
  const alternarItem = (id) => setItens((p) => p.map((i) => (i.id === id ? { ...i, ativo: !i.ativo } : i)))

  return (
    <Ctx.Provider value={{ user, usuarios, obras, itens, fornecedores, movs, login, logout, obrasVisiveis, saldo,
      lancarLote, estornar, inventariar, classificaInventario, addItem, addFornecedor, alternarItem }}>
      {children}
    </Ctx.Provider>
  )
}
