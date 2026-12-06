import { useCallback, useEffect, useState } from "react"
import { Plus, Search } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, ApiError, lista } from "../lib/api.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"
import Paginacao from "../components/Paginacao.jsx"

const POR = 20
const CAMPOS = [["nome", "Razão social ou nome"], ["nome_fantasia", "Nome fantasia"], ["documento", "CNPJ ou CPF"], ["telefone", "Telefone"], ["email", "E-mail"], ["cidade", "Cidade"]]

function FornecedorDialog({ forn, onClose, onSalvo }) {
  const [f, setF] = useState(() => Object.fromEntries([...CAMPOS.map(([k]) => k), "observacoes"].map((k) => [k, forn?.[k] ?? ""])))
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setEnviando(true)
    try {
      const body = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() || null]))
      body.nome = f.nome.trim()
      await api(forn ? `/fornecedores/${forn.id}` : "/fornecedores", { method: forn ? "PUT" : "POST", body })
      onSalvo(forn ? "Fornecedor atualizado." : "Fornecedor cadastrado.")
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <FormDialog aberto={forn !== undefined} titulo={forn ? "Editar fornecedor" : "Novo fornecedor"} onClose={onClose} onSubmit={enviar} enviando={enviando} erro={erro}>
      {CAMPOS.map(([k, r]) => (
        <Campo key={k} rotulo={r} erro={campos[k]}>
          <input type={k === "email" ? "email" : "text"} value={f[k]} onChange={set(k)} />
        </Campo>
      ))}
      <Campo rotulo="Observações" erro={campos.observacoes}><textarea rows="2" value={f.observacoes} onChange={set("observacoes")} /></Campo>
    </FormDialog>
  )
}

export default function Fornecedores() {
  const { ehAdmin } = useAuth()
  const [busca, setBusca] = useState("")
  const [ativo, setAtivo] = useState("true")
  const [pagina, setPagina] = useState(1)
  const [res, setRes] = useState(null)
  const [edit, setEdit] = useState(undefined)
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")

  const carregar = useCallback(() => {
    setErro("")
    api("/fornecedores", { params: { busca: busca.trim(), ativo, pagina, por_pagina: POR } })
      .then(setRes).catch((e) => setErro(e.message))
  }, [busca, ativo, pagina])

  useEffect(() => { const t = setTimeout(carregar, 250); return () => clearTimeout(t) }, [carregar])

  async function alternar(x) {
    try {
      await api(`/fornecedores/${x.id}/${x.ativo ? "desativar" : "reativar"}`, { method: "POST" })
      setAviso(x.ativo ? "Fornecedor desativado." : "Fornecedor reativado.")
      carregar()
    } catch (e) { setErro(e.message) }
  }

  const lista_ = lista(res)
  return (
    <>
      <div className="cabecalho">
        <h1>Fornecedores</h1>
        <button className="btn primario" onClick={() => setEdit(null)}><Plus aria-hidden /> Novo fornecedor</button>
      </div>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      <div className="filtros">
        <label className="busca">
          <Search aria-hidden /><span className="so-leitor">Buscar fornecedor</span>
          <input type="search" placeholder="Nome ou documento" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1) }} />
        </label>
        <label className="campo"><span className="so-leitor">Situação</span>
          <select value={ativo} onChange={(e) => { setAtivo(e.target.value); setPagina(1) }}>
            <option value="true">Ativos</option><option value="false">Inativos</option><option value="">Todos</option>
          </select>
        </label>
      </div>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!res && !erro && <p>Carregando…</p>}
      {res && lista_.length === 0 && <p>Nenhum fornecedor encontrado.</p>}
      <ul className="saldos">
        {lista_.map((x) => (
          <li key={x.id} className="cartao saldo">
            <div>
              <strong>{x.nome} {!x.ativo && <span className="selo">Inativo</span>}</strong>
              <span className="suave">{[x.documento, x.cidade, x.telefone].filter(Boolean).join(" · ") || "Sem dados de contato"}</span>
            </div>
            {ehAdmin && (
              <div className="linha-acoes">
                <button className="btn-link" onClick={() => setEdit(x)}>Editar</button>
                <button className="btn-link" onClick={() => alternar(x)}>{x.ativo ? "Desativar" : "Reativar"}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Paginacao pagina={pagina} total={res?.total ?? lista_.length} porPagina={POR} onChange={setPagina} />
      <FornecedorDialog
        key={edit === undefined ? "fechado" : edit?.id ?? "novo"}
        forn={edit}
        onClose={() => setEdit(undefined)}
        onSalvo={(msg) => { setEdit(undefined); setAviso(msg); carregar() }}
      />
    </>
  )
}