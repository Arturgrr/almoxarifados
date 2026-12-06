import { useEffect, useMemo, useState } from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, ClipboardList, History, Search, TriangleAlert } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"

export default function Saldos() {
  const { id } = useParams()
  const aviso = useLocation().state?.aviso
  const [itens, setItens] = useState(null)
  const [busca, setBusca] = useState("")
  const [erro, setErro] = useState("")

  useEffect(() => {
    api(`/empreendimentos/${id}/saldos`).then((r) => setItens(lista(r))).catch((e) => setErro(e.message))
  }, [id])

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase()
    return (itens || []).filter((i) => !t || i.nome.toLowerCase().includes(t) || i.codigo?.toLowerCase().includes(t))
  }, [itens, busca])

  return (
    <>
      <Link to="/" className="voltar"><ArrowLeft aria-hidden /> Obras</Link>
      <h1>Saldo do almoxarifado</h1>
      <div className="links-sec">
        <Link className="btn-link" to={`/obras/${id}/historico`}><History aria-hidden /> Histórico</Link>
        <Link className="btn-link" to={`/obras/${id}/inventarios`}><ClipboardList aria-hidden /> Inventário</Link>
      </div>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      <div className="acoes">
        <Link className="btn primario" to={`/obras/${id}/movimentar/entrada`}><ArrowDownToLine aria-hidden /> Entrada</Link>
        <Link className="btn primario" to={`/obras/${id}/movimentar/saida`}><ArrowUpFromLine aria-hidden /> Saída</Link>
        <Link className="btn perigo" to={`/obras/${id}/movimentar/perda`}><TriangleAlert aria-hidden /> Perda</Link>
      </div>
      <label className="busca">
        <Search aria-hidden />
        <span className="so-leitor">Buscar material</span>
        <input type="search" placeholder="Buscar por nome ou código" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!itens && !erro && <p>Carregando…</p>}
      {itens && filtrados.length === 0 && <p>Nenhum material encontrado.</p>}
      <ul className="saldos">
        {filtrados.map((i) => (
          <li key={i.item_id} className="cartao saldo">
            <div>
              <strong>{i.nome}</strong>
              <span className="suave">{i.codigo} · {i.categoria}</span>
              <Link className="btn-link" to={`/obras/${id}/historico?item=${i.item_id}`}>Ver histórico do material</Link>
            </div>
            <div className="saldo-qtd">
              <strong>{qtd(i.quantidade, i.unidade)}</strong>
              <span className="suave">Última mov.: {data(i.ultima_movimentacao_em)}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}