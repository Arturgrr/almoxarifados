import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { Boxes, Clock, MapPin, Plus, Settings } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, lista } from "../lib/api.js"
import { data } from "../lib/format.js"
import ObraDialog from "../components/ObraDialog.jsx"

export default function Obras() {
  const { ehAdmin } = useAuth()
  const [obras, setObras] = useState(null)
  const [responsaveis, setResponsaveis] = useState([])
  const [status, setStatus] = useState("")
  const [novo, setNovo] = useState(undefined)
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")

  const carregar = useCallback(() => {
    api("/empreendimentos").then((r) => setObras(lista(r))).catch((e) => setErro(e.message))
  }, [])

  useEffect(() => {
    carregar()
    if (ehAdmin) api("/usuarios", { params: { perfil: "obra", ativo: "true" } }).then((r) => setResponsaveis(lista(r))).catch(() => {})
  }, [carregar, ehAdmin])

  const visiveis = useMemo(() => (obras || []).filter((o) => !status || o.status === status), [obras, status])

  return (
    <>
      <div className="cabecalho">
        <div>
          <h1>Obras</h1>
          <p className="suave">Escolha uma obra para ver o saldo do almoxarifado.</p>
        </div>
        {ehAdmin && <button className="btn primario" onClick={() => setNovo(null)}><Plus aria-hidden /> Nova obra</button>}
      </div>

      <div className="filtros curto">
        <label className="campo"><span className="so-leitor">Filtrar por situação</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todas as obras</option>
            <option value="em_andamento">Em andamento</option>
            <option value="concluido">Concluídas</option>
          </select>
        </label>
      </div>

      {aviso && <p role="status" className="aviso">{aviso}</p>}
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!obras && !erro && <p>Carregando…</p>}
      {obras?.length === 0 && (
        <p className="vazio">{ehAdmin ? "Nenhuma obra cadastrada ainda. Clique em “Nova obra”." : "Você ainda não foi associado a nenhuma obra. Peça ao administrador."}</p>
      )}
      {obras?.length > 0 && visiveis.length === 0 && <p className="vazio">Nenhuma obra com essa situação.</p>}

      <ul className="grade">
        {visiveis.map((o) => {
          const andamento = o.status === "em_andamento"
          return (
            <li key={o.id}>
              <div className="cartao obra">
                <Link to={`/obras/${o.id}`} className="obra-link">
                  <span className={`selo ${andamento ? "ok" : ""}`}>{andamento ? "Em andamento" : "Concluída"}</span>
                  <strong className="obra-nome">{o.nome}</strong>
                  <span className="suave com-icone"><MapPin aria-hidden /> {o.cidade || "Cidade não informada"}</span>
                  <span className="suave com-icone"><Boxes aria-hidden /> {o.itens_em_estoque ?? 0} {o.itens_em_estoque === 1 ? "item" : "itens"} em estoque</span>
                  <span className="suave com-icone"><Clock aria-hidden /> Última movimentação: {data(o.ultima_movimentacao_em)}</span>
                </Link>
                {ehAdmin && <Link to={`/obras/${o.id}/gerenciar`} className="btn-link"><Settings aria-hidden /> Gerenciar obra</Link>}
              </div>
            </li>
          )
        })}
      </ul>
      <ObraDialog
        key={novo === undefined ? "fechado" : "novo"}
        obra={novo} responsaveis={responsaveis}
        onClose={() => setNovo(undefined)}
        onSalvo={(msg) => { setNovo(undefined); setAviso(msg); carregar() }}
      />
    </>
  )
}
