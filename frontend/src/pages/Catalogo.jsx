import { useState } from 'react'
import { useApp } from '../store'

const UNIDADES = ['un', 'saco', 'kg', 'm', 'm²', 'm³', 'l']

export default function Catalogo() {
  const { user, itens, fornecedores, addItem, addFornecedor, alternarItem } = useApp()
  const admin = user.perfil === 'admin'
  const vazio = { nome: '', tipo: 'material', categoria: '', un: 'un', granel: false, tol: 0 }
  const [f, setF] = useState(vazio)
  const [forn, setForn] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  return (
    <>
      <h1>Catálogo</h1>
      <p className="mudo">O catálogo é único; o saldo é separado por obra. {admin ? '' : 'Só o administrador edita ou desativa.'}</p>
      <h2>Itens</h2>
      <ul className="lista">
        {itens.map((i) => (
          <li key={i.id} className={i.ativo ? '' : 'estornada'}>
            <div><b>{i.nome}</b><small className="mudo">{i.tipo} · {i.categoria} · {i.un}{i.granel ? ` · tolerância ${i.tol}%` : ''}</small></div>
            {admin && <button className="link" onClick={() => alternarItem(i.id)}>{i.ativo ? 'Desativar' : 'Reativar'}</button>}
          </li>
        ))}
      </ul>
      <form className="cartao form" onSubmit={(e) => { e.preventDefault(); addItem({ ...f, tol: Number(f.tol) || 0 }); setF(vazio) }}>
        <h3>Novo item</h3>
        <label>Nome<input value={f.nome} onChange={set('nome')} required /></label>
        <label>Tipo<select value={f.tipo} onChange={set('tipo')}><option value="material">Material</option><option value="equipamento">Equipamento</option></select></label>
        <label>Categoria<input value={f.categoria} onChange={set('categoria')} required /></label>
        <label>Unidade de medida<select value={f.un} onChange={set('un')}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select></label>
        <small className="mudo">A unidade não muda depois da primeira movimentação.</small>
        <label className="check"><input type="checkbox" checked={f.granel} onChange={set('granel')} /> Material a granel</label>
        {f.granel && <label>Tolerância de variação (%)<input inputMode="decimal" value={f.tol} onChange={set('tol')} /></label>}
        <button className="primario">Salvar item</button>
      </form>

      <h2>Fornecedores</h2>
      <ul className="lista">{fornecedores.map((x) => <li key={x.id}><b>{x.nome}</b></li>)}</ul>
      <form className="cartao form" onSubmit={(e) => { e.preventDefault(); addFornecedor(forn); setForn('') }}>
        <label>Novo fornecedor<input value={forn} onChange={(e) => setForn(e.target.value)} required /></label>
        <button className="primario">Salvar fornecedor</button>
      </form>
    </>
  )
}
