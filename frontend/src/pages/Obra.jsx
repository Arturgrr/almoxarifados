import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useApp, hoje, nomeDe } from '../store'

const ABAS = ['Saldo', 'Movimentar', 'Histórico', 'Inventário']
const TIPOS = { entrada: 'Entrada', saida: 'Saída', perda: 'Perda', ajuste: 'Inventário', estorno: 'Estorno' }
const fmt = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 3 })

export default function Obra() {
  const { id } = useParams()
  const { obras, user } = useApp()
  const [aba, setAba] = useState('Saldo')
  const obra = obras.find((o) => o.id === Number(id))
  if (!obra || !(user.perfil === 'admin' || obra.equipe.includes(user.id)))
    return <p className="msg erro">Sem permissão (403). Você não está associado a este empreendimento.</p>
  const fechada = obra.status === 'concluida'
  const bloqueio = <p className="msg">Empreendimento concluído: só consulta. O administrador pode reabri-lo.</p>

  return (
    <>
      <Link to="/" className="voltar">‹ Obras</Link>
      <h1>{obra.nome}</h1>
      <div className="abas" role="tablist">
        {ABAS.map((a) => (
          <button key={a} role="tab" aria-selected={aba === a} onClick={() => setAba(a)}>{a}</button>
        ))}
      </div>
      {aba === 'Saldo' && <Saldo obra={obra} />}
      {aba === 'Movimentar' && (fechada ? bloqueio : <Movimentar obra={obra} />)}
      {aba === 'Histórico' && <Historico obra={obra} fechada={fechada} />}
      {aba === 'Inventário' && (fechada ? bloqueio : <Inventario obra={obra} />)}
    </>
  )
}

function Saldo({ obra }) {
  const { itens, saldo } = useApp()
  const [q, setQ] = useState('')
  const lista = itens.filter((i) => i.ativo && i.nome.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <input type="search" placeholder="Buscar item" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="lista">
        {lista.map((i) => {
          const s = saldo(obra.id, i.id)
          return (
            <li key={i.id}>
              <div><b>{i.nome}</b><small className="mudo">{i.categoria}{i.granel ? ` · granel, tolerância ${i.tol}%` : ''}</small></div>
              <span className={'qtd' + (s === 0 ? ' zero' : '')}>{fmt(s)} <small>{i.un}</small></span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Movimentar({ obra }) {
  const { itens, fornecedores, lancarLote } = useApp()
  const vazio = { tipo: 'entrada', data: hoje(), origemTipo: 'compra', origem: 'obra', fornecedorId: '', nota: '', valor: '', destino: '', retiradoPor: '', motivo: '' }
  const [f, setF] = useState(vazio)
  const [linhas, setLinhas] = useState([{ nome: '', qtd: '' }])
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const setL = (i, k, v) => setLinhas(linhas.map((l, j) => (j === i ? { ...l, [k]: v } : l)))

  const enviar = (e) => {
    e.preventDefault()
    const ls = linhas.map((l) => ({ itemId: itens.find((i) => i.nome === l.nome && i.ativo)?.id, qtd: l.qtd.replace(',', '.') }))
    const r = lancarLote({ ...f, obraId: obra.id, fornecedorId: Number(f.fornecedorId) || null }, ls)
    if (r) { setOk(''); return setErro(r) }
    setErro(''); setOk('Lançamento registrado.')
    setF({ ...vazio, tipo: f.tipo }); setLinhas([{ nome: '', qtd: '' }])
  }

  return (
    <form onSubmit={enviar} className="cartao form">
      <div className="seg" role="group" aria-label="Tipo de movimentação">
        {['entrada', 'saida', 'perda'].map((t) => (
          <button type="button" key={t} aria-pressed={f.tipo === t} onClick={() => setF({ ...f, tipo: t })}>{TIPOS[t]}</button>
        ))}
      </div>

      <label>Data<input type="date" value={f.data} max={hoje()} min={obra.inicio} onChange={set('data')} required /></label>

      {f.tipo === 'entrada' && (
        <>
          <label>Tipo de entrada
            <select value={f.origemTipo} onChange={set('origemTipo')}><option value="compra">Compra</option><option value="devolucao">Devolução</option></select>
          </label>
          {f.origemTipo === 'compra' && (
            <>
              <label>Fornecedor
                <select value={f.fornecedorId} onChange={set('fornecedorId')} required>
                  <option value="">Selecione</option>
                  {fornecedores.filter((x) => x.ativo).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                </select>
              </label>
              <label>Origem da compra
                <select value={f.origem} onChange={set('origem')}><option value="obra">Obra</option><option value="administracao">Administração</option></select>
              </label>
              <label>Nota fiscal (opcional)<input value={f.nota} onChange={set('nota')} /></label>
              <label>Valor em R$ (opcional)<input inputMode="decimal" value={f.valor} onChange={set('valor')} /></label>
            </>
          )}
        </>
      )}
      {f.tipo === 'saida' && (
        <>
          <label>Destino ou serviço<input value={f.destino} onChange={set('destino')} placeholder="Ex.: Fundação bloco A" required /></label>
          <label>Quem retirou<input value={f.retiradoPor} onChange={set('retiradoPor')} required /></label>
        </>
      )}
      {f.tipo === 'perda' && <label>Motivo da perda<input value={f.motivo} onChange={set('motivo')} required /></label>}

      <datalist id="itens-lista">{itens.filter((i) => i.ativo).map((i) => <option key={i.id} value={i.nome} />)}</datalist>
      <fieldset>
        <legend>Itens</legend>
        {linhas.map((l, i) => {
          const it = itens.find((x) => x.nome === l.nome)
          return (
            <div className="linha" key={i}>
              <input list="itens-lista" placeholder="Digite para buscar o item" value={l.nome} onChange={(e) => setL(i, 'nome', e.target.value)} required />
              <input inputMode="decimal" className="curto" placeholder={it ? it.un : 'Qtd.'} value={l.qtd} onChange={(e) => setL(i, 'qtd', e.target.value)} required />
              {linhas.length > 1 && <button type="button" className="link" onClick={() => setLinhas(linhas.filter((_, j) => j !== i))} aria-label="Remover item">Remover</button>}
            </div>
          )
        })}
        <button type="button" className="link" onClick={() => setLinhas([...linhas, { nome: '', qtd: '' }])}>Adicionar outro item</button>
      </fieldset>

      {erro && <p className="msg erro" role="alert">{erro}</p>}
      {ok && <p className="msg ok" role="status">{ok}</p>}
      <button className="primario">Registrar {TIPOS[f.tipo].toLowerCase()}</button>
    </form>
  )
}

function Historico({ obra, fechada }) {
  const { movs, itens, usuarios, fornecedores, user, estornar } = useApp()
  const [fl, setFl] = useState({ de: '', ate: '', tipo: '', itemId: '', userId: '', fornecedorId: '' })
  const [n, setN] = useState(50)
  const [erro, setErro] = useState('')
  const set = (k) => (e) => setFl({ ...fl, [k]: e.target.value })
  const estornadas = new Set(movs.filter((x) => x.estornoDe).map((x) => x.estornoDe))
  const lista = movs
    .filter((x) => x.obraId === obra.id && (!fl.de || x.data >= fl.de) && (!fl.ate || x.data <= fl.ate) && (!fl.tipo || x.tipo === fl.tipo)
      && (!fl.itemId || x.itemId === +fl.itemId) && (!fl.userId || x.userId === +fl.userId) && (!fl.fornecedorId || x.fornecedorId === +fl.fornecedorId))
    .sort((a, b) => b.data.localeCompare(a.data) || b.criadoEm.localeCompare(a.criadoEm))

  const detalhe = (x) => [x.destino && `Destino: ${x.destino}`, x.retiradoPor && `Retirou: ${x.retiradoPor}`, x.fornecedorId && `Fornecedor: ${nomeDe(fornecedores, x.fornecedorId)}`,
    x.motivo, x.classe === 'natural' && 'Variação natural'].filter(Boolean).join(' · ')

  const pedirEstorno = (x) => {
    const j = window.prompt('Estornar este lançamento? Informe a justificativa:')
    if (j !== null) setErro(estornar(x.id, j) || '')
  }

  return (
    <>
      <div className="filtros">
        <label>De<input type="date" value={fl.de} onChange={set('de')} /></label>
        <label>Até<input type="date" value={fl.ate} onChange={set('ate')} /></label>
        <label>Tipo<select value={fl.tipo} onChange={set('tipo')}><option value="">Todos</option>{Object.entries(TIPOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label>Item<select value={fl.itemId} onChange={set('itemId')}><option value="">Todos</option>{itens.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></label>
        <label>Usuário<select value={fl.userId} onChange={set('userId')}><option value="">Todos</option>{usuarios.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
        <label>Fornecedor<select value={fl.fornecedorId} onChange={set('fornecedorId')}><option value="">Todos</option>{fornecedores.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}</select></label>
      </div>
      {erro && <p className="msg erro" role="alert">{erro}</p>}
      {lista.length === 0 && <p className="msg">Nenhuma movimentação com esses filtros.</p>}
      <ul className="lista">
        {lista.slice(0, n).map((x) => {
          const podeEstornar = !fechada && x.tipo !== 'estorno' && !estornadas.has(x.id) && (user.perfil === 'admin' || x.userId === user.id)
          const item = itens.find((i) => i.id === x.itemId)
          return (
            <li key={x.id} className={estornadas.has(x.id) ? 'estornada' : ''}>
              <div>
                <b>{item?.nome}</b>
                <small className="mudo">{new Date(x.data + 'T12:00').toLocaleDateString('pt-BR')} · {TIPOS[x.tipo]} · {nomeDe(usuarios, x.userId)}{estornadas.has(x.id) ? ' · estornada' : ''}</small>
                <small className="mudo">{detalhe(x)}</small>
              </div>
              <div className="dir">
                <span className={'qtd ' + (x.delta < 0 ? 'neg' : 'pos')}>{x.delta > 0 ? '+' : ''}{fmt(x.delta)} <small>{item?.un}</small></span>
                {podeEstornar && <button className="link" onClick={() => pedirEstorno(x)}>Estornar</button>}
              </div>
            </li>
          )
        })}
      </ul>
      {lista.length > n && <button className="secundario" onClick={() => setN(n + 50)}>Mostrar mais 50</button>}
    </>
  )
}

function Inventario({ obra }) {
  const { itens, saldo, inventariar, classificaInventario } = useApp()
  const [itemId, setItemId] = useState('')
  const [contado, setContado] = useState('')
  const [just, setJust] = useState('')
  const [erro, setErro] = useState('')
  const [ok, setOk] = useState('')
  const item = itens.find((i) => i.id === +itemId)
  const sistema = item ? saldo(obra.id, item.id) : 0
  const prev = item && contado !== '' ? classificaInventario(item, sistema, Number(contado.replace(',', '.'))) : null
  const texto = { sem: 'Sem divergência.', natural: 'Variação natural, dentro da tolerância.', perda: 'Perda anormal: justifique.', sobra: 'Sobra: justifique.' }

  const enviar = (e) => {
    e.preventDefault()
    const r = inventariar(obra.id, item?.id, Number(contado.replace(',', '.')), just)
    if (r) { setOk(''); return setErro(r) }
    setErro(''); setOk('Ajuste registrado.'); setContado(''); setJust('')
  }
  return (
    <form onSubmit={enviar} className="cartao form">
      <label>Item contado
        <select value={itemId} onChange={(e) => { setItemId(e.target.value); setOk('') }} required>
          <option value="">Selecione</option>
          {itens.filter((i) => i.ativo).map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
        </select>
      </label>
      {item && <p>Saldo no sistema: <b>{fmt(sistema)} {item.un}</b></p>}
      <label>Quantidade contada<input inputMode="decimal" value={contado} onChange={(e) => setContado(e.target.value)} required /></label>
      {prev && <p className={'msg ' + (prev.classe === 'natural' || prev.classe === 'sem' ? 'ok' : 'erro')}>
        Diferença de {fmt(prev.dif)} {item.un}{prev.pct != null ? ` (${prev.pct.toFixed(1)}%)` : ''}. {texto[prev.classe]}
      </p>}
      {prev && (prev.classe === 'perda' || prev.classe === 'sobra') && (
        <label>Justificativa<input value={just} onChange={(e) => setJust(e.target.value)} required /></label>
      )}
      {erro && <p className="msg erro" role="alert">{erro}</p>}
      {ok && <p className="msg ok" role="status">{ok}</p>}
      <button className="primario">Registrar ajuste</button>
    </form>
  )
}
