import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Plus } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, lista } from "../lib/api.js"
import ObraDialog from "../components/ObraDialog.jsx"

export default function Obras() {
  const { ehAdmin } = useAuth()
  const [obras, setObras] = useState(null)
  const [responsaveis, setResponsaveis] = useState([])
  const [novo, setNovo] = useState(undefined)
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")

  const carregar = useCallback(() => {
    api("/empreendimentos").then((r) => setObras(lista(r))).catch((e) => setErro(e.message))
  }, [])

  useEffect(() => {
    carregar()
    if (ehAdmin) api("/usuarios", { params: { perfil: "obra", ativo: "true", por_pagina: 100 } }).then((r) => setResponsaveis(lista(r))).catch(() => {})
  }, [carregar, ehAdmin])

  return (
    <>
      <div className="cabecalho">
        <h1>Obras</h1>
        {ehAdmin && <button className="btn primario" onClick={() => setNovo(null)}><Plus aria-hidden /> Nova obra</button>}
      </div>
      <p className="suave">Escolha uma obra para ver o saldo do almoxarifado.</p>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!obras && !erro && <p>Carregando…</p>}
      {obras?.length === 0 && (
        <p>{ehAdmin ? "Nenhuma obra cadastrada ainda. Clique em “Nova obra”." : "Você ainda não foi associado a nenhuma obra. Peça ao administrador."}</p>
      )}
      <ul className="grade">
        {obras?.map((o) => (
          <li key={o.id}>
            <div className="cartao obra">
              <Link to={`/obras/${o.id}`} className="obra-link">
                <strong>{o.nome}</strong>
                <span className="suave">{o.cidade || "Cidade não informada"}</span>
                <span className={`selo ${o.status === "em_andamento" ? "ok" : ""}`}>
                  {o.status === "em_andamento" ? "Em andamento" : "Encerrada"}
                </span>
              </Link>
              {ehAdmin && <Link to={`/obras/${o.id}/gerenciar`} className="btn-link">Gerenciar obra</Link>}
            </div>
          </li>
        ))}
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