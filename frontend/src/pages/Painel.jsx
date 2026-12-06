import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Search, TriangleAlert } from "lucide-react"
import { api, lista } from "../lib/api.js"

export default function Painel() {
  const [obras, setObras] = useState(null)
  const [erro, setErro] = useState("")

  useEffect(() => {
    api("/admin/painel").then((r) => setObras(lista(r))).catch((e) => setErro(e.message))
  }, [])

  return (
    <>
      <div className="cabecalho">
        <h1>Painel do administrador</h1>
        <div className="acoes sem-fixo">
          <Link className="btn secundario" to="/consulta"><Search aria-hidden /> Consultar material</Link>
          <Link className="btn perigo" to="/perdas-anormais"><TriangleAlert aria-hidden /> Perdas anormais</Link>
        </div>
      </div>
      <p className="suave">Resumo das obras em andamento.</p>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!obras && !erro && <p>Carregando…</p>}
      {obras?.length === 0 && <p>Nenhuma obra em andamento.</p>}
      <ul className="grade">
        {obras?.map((o) => (
          <li key={o.id} className="cartao painel-obra">
            <strong>{o.nome}</strong>
            <span className="suave">{o.cidade || "Cidade não informada"}</span>
            <dl className="metricas">
              <div>
                <dt>Itens em estoque</dt>
                <dd>{o.itens_em_estoque}</dd>
              </div>
              <div className={o.perdas_no_mes > 0 ? "alerta" : ""}>
                <dt>Perdas no mês</dt>
                <dd>{o.perdas_no_mes > 0 && <TriangleAlert aria-hidden />} {o.perdas_no_mes}</dd>
              </div>
            </dl>
            <div className="linha-acoes">
              <Link className="btn-link" to={`/obras/${o.id}`}>Ver saldo</Link>
              <Link className="btn-link" to={`/obras/${o.id}/historico`}>Histórico</Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}