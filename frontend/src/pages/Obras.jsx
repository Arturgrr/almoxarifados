import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { api, lista } from "../lib/api.js"

export default function Obras() {
  const [obras, setObras] = useState(null)
  const [erro, setErro] = useState("")

  useEffect(() => {
    api("/empreendimentos").then((r) => setObras(lista(r))).catch((e) => setErro(e.message))
  }, [])

  return (
    <>
      <h1>Obras</h1>
      <p className="suave">Escolha uma obra para ver o saldo do almoxarifado.</p>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!obras && !erro && <p>Carregando…</p>}
      {obras?.length === 0 && <p>Você ainda não foi associado a nenhuma obra. Peça ao administrador.</p>}
      <ul className="grade">
        {obras?.map((o) => (
          <li key={o.id}>
            <Link to={`/obras/${o.id}`} className="cartao obra">
              <strong>{o.nome}</strong>
              <span className="suave">{o.cidade || "Cidade não informada"}</span>
              <span className={`selo ${o.status === "em_andamento" ? "ok" : ""}`}>
                {o.status === "em_andamento" ? "Em andamento" : "Encerrada"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
