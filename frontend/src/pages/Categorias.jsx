import { useCallback, useEffect, useState } from "react"
import { Plus } from "lucide-react"
import { api, ApiError, lista } from "../lib/api.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"

function CategoriaDialog({ cat, onClose, onSalvo }) {
  const [nome, setNome] = useState(cat?.nome ?? "")
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setEnviando(true)
    try {
      await api(cat ? `/categorias/${cat.id}` : "/categorias", {
        method: cat ? "PUT" : "POST",
        body: cat ? { nome: nome.trim(), ativo: cat.ativo } : { nome: nome.trim() },
      })
      onSalvo(cat ? "Categoria atualizada." : "Categoria cadastrada.")
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <FormDialog aberto={cat !== undefined} titulo={cat ? "Editar categoria" : "Nova categoria"} onClose={onClose} onSubmit={enviar} enviando={enviando} erro={erro}>
      <Campo rotulo="Nome" erro={campos.nome}><input value={nome} onChange={(e) => setNome(e.target.value)} /></Campo>
    </FormDialog>
  )
}

export default function Categorias() {
  const [cats, setCats] = useState(null)
  const [edit, setEdit] = useState(undefined)
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")

  const carregar = useCallback(() => {
    api("/categorias").then((r) => setCats(lista(r))).catch((e) => setErro(e.message))
  }, [])
  useEffect(() => { carregar() }, [carregar])

  async function alternar(c) {
    try {
      await api(`/categorias/${c.id}`, { method: "PUT", body: { nome: c.nome, ativo: !c.ativo } })
      setAviso(c.ativo ? "Categoria desativada." : "Categoria reativada.")
      carregar()
    } catch (e) { setErro(e.message) }
  }

  return (
    <>
      <div className="cabecalho">
        <h1>Categorias</h1>
        <button className="btn primario" onClick={() => setEdit(null)}><Plus aria-hidden /> Nova categoria</button>
      </div>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!cats && !erro && <p>Carregando…</p>}
      {cats?.length === 0 && <p>Nenhuma categoria cadastrada.</p>}
      <ul className="saldos">
        {cats?.map((c) => (
          <li key={c.id} className="cartao saldo">
            <strong>{c.nome} {!c.ativo && <span className="selo">Inativa</span>}</strong>
            <div className="linha-acoes">
              <button className="btn-link" onClick={() => setEdit(c)}>Editar</button>
              <button className="btn-link" onClick={() => alternar(c)}>{c.ativo ? "Desativar" : "Reativar"}</button>
            </div>
          </li>
        ))}
      </ul>
      <CategoriaDialog
        key={edit === undefined ? "fechado" : edit?.id ?? "nova"}
        cat={edit}
        onClose={() => setEdit(undefined)}
        onSalvo={(msg) => { setEdit(undefined); setAviso(msg); carregar() }}
      />
    </>
  )
}