import { useCallback, useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { data } from "../lib/format.js"
import ObraDialog from "../components/ObraDialog.jsx"

export default function ObraGerenciar() {
  const { id } = useParams()
  const [obra, setObra] = useState(null)
  const [equipe, setEquipe] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [novoMembro, setNovoMembro] = useState("")
  const [edit, setEdit] = useState(undefined)
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")

  const carregar = useCallback(() => {
    Promise.all([api(`/empreendimentos/${id}`), api(`/empreendimentos/${id}/equipe`)])
      .then(([o, e]) => { setObra(o); setEquipe(lista(e)) })
      .catch((e) => setErro(e.message))
  }, [id])

  useEffect(() => {
    carregar()
    api("/usuarios", { params: { perfil: "obra", ativo: "true", por_pagina: 100 } }).then((r) => setUsuarios(lista(r))).catch(() => {})
  }, [carregar])

  async function rodar(req, msg) {
    setErro(""); setAviso("")
    try { await req(); setAviso(msg); carregar() } catch (e) { setErro(e.message) }
  }

  const encerrada = obra?.status !== "em_andamento"
  const disponiveis = usuarios.filter((u) => !equipe.some((m) => m.id === u.id))

  return (
    <>
      <Link to="/" className="voltar"><ArrowLeft aria-hidden /> Obras</Link>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!obra && !erro && <p>Carregando…</p>}
      {obra && (<>
        <div className="cabecalho">
          <h1>{obra.nome}</h1>
          <span className={`selo ${encerrada ? "" : "ok"}`}>{encerrada ? "Concluída" : "Em andamento"}</span>
        </div>
        <p className="suave">
          {[obra.cidade, obra.endereco].filter(Boolean).join(" · ") || "Sem endereço"} · Início: {data(obra.data_inicio)}
        </p>
        {aviso && <p role="status" className="aviso">{aviso}</p>}

        <div className="acoes">
          <button className="btn secundario" onClick={() => setEdit(obra)}>Editar dados</button>
          {encerrada
            ? <button className="btn primario" onClick={() => rodar(() => api(`/empreendimentos/${id}/reabrir`, { method: "POST" }), "Obra reaberta.")}>Reabrir obra</button>
            : <button className="btn perigo" onClick={() => window.confirm("Encerrar esta obra? Ela ficará disponível só para consulta e não aceitará novas movimentações.") && rodar(() => api(`/empreendimentos/${id}/encerrar`, { method: "POST" }), "Obra encerrada.")}>Encerrar obra</button>}
          <Link className="btn secundario" to={`/obras/${id}`}>Ver saldo</Link>
        </div>

        <h2>Equipe</h2>
        {equipe.length === 0 && <p className="suave">Ninguém associado a esta obra ainda.</p>}
        <ul className="saldos">
          {equipe.map((m) => (
            <li key={m.id} className="cartao saldo">
              <div>
                <strong>{m.nome} {!m.ativo && <span className="selo">Inativo</span>}</strong>
                <span className="suave">{m.email}</span>
              </div>
              <button className="btn-link" onClick={() => rodar(() => api(`/empreendimentos/${id}/equipe/${m.id}`, { method: "DELETE" }), "Membro removido.")}>Remover</button>
            </li>
          ))}
        </ul>

        <form className="form adicionar" onSubmit={(e) => {
          e.preventDefault()
          if (novoMembro) rodar(() => api(`/empreendimentos/${id}/equipe`, { method: "POST", body: { usuario_id: Number(novoMembro) } }), "Membro adicionado.").then(() => setNovoMembro(""))
        }}>
          <label className="campo"><span>Adicionar à equipe</span>
            <select value={novoMembro} onChange={(e) => setNovoMembro(e.target.value)}>
              <option value="">{disponiveis.length ? "Selecione um usuário de obra" : "Nenhum usuário de obra disponível"}</option>
              {disponiveis.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
            </select>
          </label>
          <button className="btn primario" disabled={!novoMembro}>Adicionar</button>
        </form>
      </>)}
      <ObraDialog
        key={edit === undefined ? "fechado" : "editar"}
        obra={edit} responsaveis={usuarios}
        onClose={() => setEdit(undefined)}
        onSalvo={(msg) => { setEdit(undefined); setAviso(msg); carregar() }}
      />
    </>
  )
}