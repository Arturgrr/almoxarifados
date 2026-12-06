import { useCallback, useEffect, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { ArrowLeft, Undo2 } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"
import EstornoDialog from "../components/EstornoDialog.jsx"

const TIPOS = [["", "Todos"], ["entrada", "Entradas"], ["saida", "Saídas"], ["perda", "Perdas"], ["estorno", "Estornos"]]
const ROTULO = { entrada: "Entrada", saida: "Saída", perda: "Perda", estorno: "Estorno" }
const SINAL = { entrada: "+", saida: "−", perda: "−" }
const POR_PAGINA = 20

function detalhe(m) {
  const p = []
  if (m.fornecedor) p.push(m.fornecedor)
  if (m.nota_fiscal) p.push(`NF ${m.nota_fiscal}`)
  if (m.destino) p.push(`Destino: ${m.destino}`)
  if (m.retirado_por) p.push(`Retirado por ${m.retirado_por}`)
  if (m.motivo) p.push(m.motivo.replace("_", " "))
  if (m.descricao) p.push(m.descricao)
  return p.join(" · ")
}

export default function Historico() {
  const { id } = useParams()
  const [sp, setSp] = useSearchParams()
  const tipo = sp.get("tipo") || ""
  const ini = sp.get("data_inicio") || ""
  const fim = sp.get("data_fim") || ""
  const item = sp.get("item") || ""
  const pagina = Number(sp.get("pagina") || 1)

  const [res, setRes] = useState(null)
  const [erro, setErro] = useState("")
  const [alvo, setAlvo] = useState(null)
  const [aviso, setAviso] = useState("")

  const carregar = useCallback(() => {
    setRes(null); setErro("")
    api(`/empreendimentos/${id}/movimentacoes`, {
      params: { tipo, data_inicio: ini, data_fim: fim, item_id: item, pagina, por_pagina: POR_PAGINA },
    }).then(setRes).catch((e) => setErro(e.message))
  }, [id, tipo, ini, fim, item, pagina])

  useEffect(() => { carregar() }, [carregar])

  const mudar = (k, v) => {
    const n = new URLSearchParams(sp)
    v ? n.set(k, v) : n.delete(k)
    if (k !== "pagina") n.delete("pagina")
    setSp(n)
  }

  const movs = lista(res)
  const total = res?.total ?? movs.length
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))

  return (
    <>
      <Link to={`/obras/${id}`} className="voltar"><ArrowLeft aria-hidden /> Saldo</Link>
      <h1>Histórico de movimentações</h1>
      {aviso && <p role="status" className="aviso">{aviso}</p>}

      <div className="filtros">
        <label className="campo"><span>Tipo</span>
          <select value={tipo} onChange={(e) => mudar("tipo", e.target.value)}>
            {TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <label className="campo"><span>De</span>
          <input type="date" value={ini} onChange={(e) => mudar("data_inicio", e.target.value)} />
        </label>
        <label className="campo"><span>Até</span>
          <input type="date" value={fim} onChange={(e) => mudar("data_fim", e.target.value)} />
        </label>
      </div>
      {item && (
        <p className="suave">Filtrando por um material. <button className="btn-link" onClick={() => mudar("item", "")}>Limpar filtro</button></p>
      )}

      {erro && <p role="alert" className="erro">{erro}</p>}
      {!res && !erro && <p>Carregando…</p>}
      {res && movs.length === 0 && <p>Nenhuma movimentação encontrada.</p>}

      <ul className="movs">
        {movs.map((m) => {
          const podeEstornar = !m.estornada && m.tipo !== "estorno" && !m.inventario_id
          return (
            <li key={m.id} className="cartao mov">
              <div className="mov-topo">
                <span className={`tipo tipo-${m.tipo}`}>{ROTULO[m.tipo] ?? m.tipo}</span>
                {m.estornada && <span className="selo">Estornada</span>}
                <span className="suave">{data(m.data)} · {m.usuario}</span>
              </div>
              <div className="mov-corpo">
                <div>
                  <strong>{m.item}</strong>
                  {detalhe(m) && <span className="suave">{detalhe(m)}</span>}
                </div>
                <div className="saldo-qtd">
                  <strong>{SINAL[m.tipo] ?? ""}{qtd(m.quantidade, m.unidade)}</strong>
                  <span className="suave">Saldo após: {qtd(m.saldo_apos, m.unidade)}</span>
                </div>
              </div>
              {podeEstornar && (
                <button className="btn-link" onClick={() => setAlvo(m)}><Undo2 aria-hidden /> Estornar</button>
              )}
            </li>
          )
        })}
      </ul>

      {paginas > 1 && (
        <nav className="paginacao" aria-label="Paginação">
          <button className="btn secundario" disabled={pagina <= 1} onClick={() => mudar("pagina", pagina - 1)}>Anterior</button>
          <span>Página {pagina} de {paginas}</span>
          <button className="btn secundario" disabled={pagina >= paginas} onClick={() => mudar("pagina", pagina + 1)}>Próxima</button>
        </nav>
      )}

      <EstornoDialog
        key={alvo?.id ?? "fechado"}
        mov={alvo}
        obraId={id}
        onClose={() => setAlvo(null)}
        onFeito={() => { setAlvo(null); setAviso("Movimentação estornada."); carregar() }}
      />
    </>
  )
}