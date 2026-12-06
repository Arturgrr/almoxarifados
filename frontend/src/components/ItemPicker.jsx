import { useEffect, useState } from "react"
import { api, lista } from "../lib/api.js"

export default function ItemPicker({ value, onChange, erro }) {
  const [q, setQ] = useState("")
  const [opcoes, setOpcoes] = useState([])

  useEffect(() => {
    if (q.trim().length < 2) return setOpcoes([])
    const t = setTimeout(() => {
      api("/itens", { params: { busca: q.trim(), ativo: "true" } })
        .then((r) => setOpcoes(lista(r).slice(0, 8)))
        .catch(() => setOpcoes([]))
    }, 250)
    return () => clearTimeout(t)
  }, [q])

  if (value) {
    return (
      <div className="item-escolhido cartao">
        <div><strong>{value.nome}</strong><span className="suave"> {value.codigo} · {value.unidade}</span></div>
        <button type="button" className="btn-link" onClick={() => onChange(null)}>Trocar</button>
      </div>
    )
  }
  return (
    <div className="picker">
      <label className="campo">
        <span>Material</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Digite o nome ou código" autoComplete="off" />
        {erro && <small role="alert" className="erro">{erro}</small>}
      </label>
      {opcoes.length > 0 && (
        <ul className="opcoes cartao">
          {opcoes.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => { onChange(i); setQ(""); setOpcoes([]) }}>
                <strong>{i.nome}</strong> <span className="suave">{i.codigo} · {i.unidade}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && opcoes.length === 0 && <p className="suave">Nenhum material encontrado.</p>}
    </div>
  )
}