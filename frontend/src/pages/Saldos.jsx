import { useEffect, useState } from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, ClipboardList, History, Search, TriangleAlert } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"

export default function Saldos() {
  const { id } = useParams()
  const aviso = useLocation().state?.aviso
  const [obra, setObra] = useState(null)
  const [itens, setItens] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [busca, setBusca] = useState("")
  const [categoria, setCategoria] = useState("")
  const [tipo, setTipo] = useState("")
  const [zerados, setZerados] = useState(false)
  const [erro, setErro] = useState("")

  useEffect(() => {
    api(`/empreendimentos/${id}`).then(setObra).catch(() => {})
    api("/categorias", { params: { ativo: "true" } }).then((r) => setCategorias(lista(r))).catch(() => {})
  }, [id])

  useEffect(() => {
    setErro("")
    const t = setTimeout(() => {
      api(`/empreendimentos/${id}/saldos`, {
        params: { busca: busca.trim(), categoria_id: categoria, tipo, incluir_zerados: zerados ? "true" : "" },
      }).then((r) => setItens(lista(r))).catch((e) => setErro(e.message))
    }, 250)
    return () => clearTimeout(t)
  }, [id, busca, categoria, tipo, zerados])

  const concluida = obra && obra.status !== "em_andamento"

  return (
    <>
      <Link to="/" className="voltar"><ArrowLeft aria-hidden /> Obras</Link>
      <div className="cabecalho">
        <div>
          <h1>{obra?.nome ?? "Saldo do almoxarifado"}</h1>
          <p className="suave">Saldo atual do almoxarifado{obra?.cidade ? ` · ${obra.cidade}` : ""}</p>
        </div>
        {concluida && <span className="selo">Concluída · somente consulta</span>}
      </div>
      <div className="links-sec">
        <Link className="btn-link" to={`/obras/${id}/historico`}><History aria-hidden /> Histórico</Link>
        <Link className="btn-link" to={`/obras/${id}/inventarios`}><ClipboardList aria-hidden /> Inventário</Link>
      </div>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      {!concluida && (
        <div className="acoes">
          <Link className="btn primario" to={`/obras/${id}/movimentar/entrada`}><ArrowDownToLine aria-hidden /> Entrada</Link>
          <Link className="btn primario" to={`/obras/${id}/movimentar/saida`}><ArrowUpFromLine aria-hidden /> Saída</Link>
          <Link className="btn perigo" to={`/obras/${id}/movimentar/perda`}><TriangleAlert aria-hidden /> Perda</Link>
        </div>
      )}
      <div className="filtros">
        <label className="busca">
          <Search aria-hidden />
          <span className="so-leitor">Buscar material</span>
          <input type="search" placeholder="Buscar por nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <label className="campo"><span className="so-leitor">Categoria</span>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todas as categorias</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
        <label className="campo"><span className="so-leitor">Tipo</span>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Materiais e equipamentos</option>
            <option value="consumo">Só materiais de consumo</option>
            <option value="equipamento">Só equipamentos</option>
          </select>
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={zerados} onChange={(e) => setZerados(e.target.checked)} /> Mostrar itens com saldo zerado
      </label>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!itens && !erro && <p>Carregando…</p>}
      {itens && itens.length === 0 && <p className="vazio">Nenhum material encontrado.</p>}
      <ul className="saldos">
        {itens?.map((i) => (
          <li key={i.item_id} className="cartao saldo">
            <div>
              <strong>{i.nome}</strong>
              <span className="suave">{i.codigo} · {i.categoria}{i.tipo === "equipamento" ? " · Equipamento" : ""}</span>
              <Link className="btn-link" to={`/obras/${id}/historico?item=${i.item_id}`}>Ver ficha do material</Link>
            </div>
            <div className="saldo-qtd">
              <strong className={Number(i.quantidade) === 0 ? "zerado" : ""}>{qtd(i.quantidade, i.unidade)}</strong>
              <span className="suave">Última mov.: {data(i.ultima_movimentacao_em)}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
