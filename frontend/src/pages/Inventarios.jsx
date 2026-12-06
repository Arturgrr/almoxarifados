import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Plus } from "lucide-react"
import { api, ApiError, lista } from "../lib/api.js"
import { data } from "../lib/format.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"

const STATUS = { aberto: "Em andamento", finalizado: "Finalizado", cancelado: "Cancelado" }

export default function Inventarios() {
  const { id } = useParams()
  const nav = useNavigate()
  const aviso = useLocation().state?.aviso
  const [invs, setInvs] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [abrir, setAbrir] = useState(false)
  const [categoria, setCategoria] = useState("")
  const [erro, setErro] = useState("")
  const [erroAbrir, setErroAbrir] = useState("")
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    api(`/empreendimentos/${id}/inventarios`).then((r) => setInvs(lista(r))).catch((e) => setErro(e.message))
    api("/categorias", { params: { ativo: "true" } }).then((r) => setCategorias(lista(r))).catch(() => {})
  }, [id])

  async function abrirInventario(ev) {
    ev.preventDefault()
    setErroAbrir(""); setEnviando(true)
    try {
      const r = await api(`/empreendimentos/${id}/inventarios`, {
        method: "POST", body: { categoria_id: categoria ? Number(categoria) : null },
      })
      nav(`/obras/${id}/inventarios/${r.inventario.id}`)
    } catch (err) {
      setErroAbrir(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Link to={`/obras/${id}`} className="voltar"><ArrowLeft aria-hidden /> Saldo</Link>
      <div className="cabecalho">
        <h1>Inventários</h1>
        <button className="btn primario" onClick={() => setAbrir(true)}><Plus aria-hidden /> Novo inventário</button>
      </div>
      <p className="suave">Contagem física do almoxarifado comparada com o saldo do sistema.</p>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!invs && !erro && <p>Carregando…</p>}
      {invs?.length === 0 && <p>Nenhum inventário feito nesta obra.</p>}
      <ul className="saldos">
        {invs?.map((i) => (
          <li key={i.id}>
            <Link to={`/obras/${id}/inventarios/${i.id}`} className="cartao inv-linha">
              <div>
                <strong>{i.categoria ?? "Todos os materiais"}</strong>
                <span className="suave">
                  Aberto em {data(i.aberto_em)} por {i.aberto_por_nome} · {i.total_itens} itens
                </span>
                {i.status === "finalizado" && (
                  <span className="suave">{i.variacoes_naturais} variações naturais · {i.diferencas_anormais} diferenças anormais</span>
                )}
              </div>
              <span className={`selo ${i.status === "aberto" ? "ok" : ""}`}>{STATUS[i.status] ?? i.status}</span>
            </Link>
          </li>
        ))}
      </ul>

      <FormDialog aberto={abrir} titulo="Novo inventário" enviar="Abrir inventário" onClose={() => setAbrir(false)} onSubmit={abrirInventario} enviando={enviando} erro={erroAbrir}>
        <Campo rotulo="Categoria" ajuda="Deixe em branco para contar todos os materiais com saldo.">
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">Todos os materiais</option>
            {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </Campo>
      </FormDialog>
    </>
  )
}