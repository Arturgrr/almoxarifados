import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, nomeDe } from '../store'

export default function Painel() {
  const { obras, itens, movs, saldo, usuarios } = useApp()
  const [q, setQ] = useState('')
  const achados = q.trim() ? itens.filter((i) => i.nome.toLowerCase().includes(q.toLowerCase())) : []
  const perdas = movs
    .filter((x) => x.tipo === 'perda' || (x.tipo === 'ajuste' && x.classe === 'perda'))
    .sort((a, b) => b.data.localeCompare(a.data)).slice(0, 8)

  return (
    <>
      <h1>Painel geral</h1>
      <h2>Saldo de um item em todas as obras</h2>
      <input type="search" placeholder="Buscar item antes de comprar" value={q} onChange={(e) => setQ(e.target.value)} />
      {achados.map((i) => (
        <div className="cartao" key={i.id}>
          <b>{i.nome}</b>
          <ul className="lista">
            {obras.map((o) => (
              <li key={o.id}>
                <Link to={`/obras/${o.id}`}>{o.nome}</Link>
                <span className="qtd">{saldo(o.id, i.id).toLocaleString('pt-BR')} <small>{i.un}</small></span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <h2>Perdas anormais recentes</h2>
      {perdas.length === 0 ? <p className="msg">Nenhuma perda registrada.</p> : (
        <ul className="lista">
          {perdas.map((x) => (
            <li key={x.id}>
              <div><b>{nomeDe(itens, x.itemId)}</b><small className="mudo">{nomeDe(obras, x.obraId)} · {x.motivo} · {nomeDe(usuarios, x.userId)}</small></div>
              <span className="qtd neg">{x.delta.toLocaleString('pt-BR')}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
