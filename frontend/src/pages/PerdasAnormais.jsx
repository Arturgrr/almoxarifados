import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"
import Paginacao from "../components/Paginacao.jsx"

const POR = 20

export default function PerdasAnormais() {
  const [obras, setObras] = useState([])
  const [obra, setObra] = useState("")
  const [ini, setIni] = useState("")
  const [fim, setFim] = useState("")
  const [pagina, setPagina] = useState(1)
  const [res, setRes] = useState(null)
  const [erro, setErro] = useState("")

  useEffect(() => { api("/empreendimentos").then((r) => setObras(lista(r))).catch(() => {}) }, [])

  const carregar = useCallback(() => {
    setErro("")
    api("/admin/perdas-anormais", { params: { empreendimento_id: obra, data_inicio: ini, data_fim: fim, pagina, por_pagina: POR } })
      .then(setRes).catch((e) => setErro(e.message))
  }, [obra, ini, fim, pagina])
  useEffect(() => { carregar() }, [carregar])

  const muda = (set) => (e) => { set(e.target.value); setPagina(1) }
  const perdas = lista(res)

  return (
    <>
      <Link to="/painel" className="voltar"><ArrowLeft aria-hidden /> Painel</Link>
      <h1>Perdas anormais</h1>
      <p className="suave">Perdas acima da tolerância definida para o material.</p>
      <div className="filtros">
        <label className="campo"><span>Obra</span>
          <select value={obra} onChange={muda(setObra)}>
            <option value="">Todas</option>
            {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
        </label>
        <label className="campo"><span>De</span><input type="date" value={ini} onChange={muda(setIni)} /></label>
        <label className="campo"><span>Até</span><input type="date" value={fim} onChange={muda(setFim)} /></label>
      </div>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!res && !erro && <p>Carregando…</p>}
      {res && perdas.length === 0 && <p>Nenhuma perda anormal no período.</p>}
      <ul className="movs">
        {perdas.map((p) => (
          <li key={p.id} className="cartao mov">
            <div className="mov-topo">
              <span className="tipo tipo-perda">Perda</span>
              <span className="suave">{data(p.data)} · {p.empreendimento} · {p.usuario}</span>
            </div>
            <div className="mov-corpo">
              <div>
                <strong>{p.item}</strong>
                <span className="suave">{[p.motivo?.replace("_", " "), p.descricao].filter(Boolean).join(" · ") || "Sem descrição"}</span>
              </div>
              <div className="saldo-qtd"><strong>−{qtd(p.quantidade, p.unidade)}</strong></div>
            </div>
          </li>
        ))}
      </ul>
      <Paginacao pagina={pagina} total={res?.total ?? perdas.length} porPagina={POR} onChange={setPagina} />
    </>
  )
}