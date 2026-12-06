import { useState } from "react"
import { api, ApiError } from "../lib/api.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"

const TIPOS = [["condominio", "Condomínio"], ["casas", "Casas"], ["edificio", "Edifício"], ["outro", "Outro"]]
const dia = (v) => String(v ?? "").slice(0, 10)
const ou = (s) => (s.trim() ? s.trim() : null)

// obra: undefined = fechado, null = nova, objeto = editar
export default function ObraDialog({ obra, responsaveis, onClose, onSalvo }) {
  const [f, setF] = useState(() => ({
    nome: obra?.nome ?? "", tipo: obra?.tipo ?? "condominio", endereco: obra?.endereco ?? "",
    cidade: obra?.cidade ?? "", data_inicio: dia(obra?.data_inicio), previsao_termino: dia(obra?.previsao_termino),
    responsavel_id: obra?.responsavel_id ?? "",
  }))
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setEnviando(true)
    try {
      const body = {
        nome: f.nome.trim(), tipo: f.tipo, endereco: ou(f.endereco), cidade: ou(f.cidade),
        data_inicio: f.data_inicio || null, previsao_termino: f.previsao_termino || null,
        responsavel_id: f.responsavel_id ? Number(f.responsavel_id) : null,
      }
      await api(obra ? `/empreendimentos/${obra.id}` : "/empreendimentos", { method: obra ? "PUT" : "POST", body })
      onSalvo(obra ? "Obra atualizada." : "Obra cadastrada.")
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <FormDialog aberto={obra !== undefined} titulo={obra ? "Editar obra" : "Nova obra"} onClose={onClose} onSubmit={enviar} enviando={enviando} erro={erro}>
      <Campo rotulo="Nome" erro={campos.nome}><input value={f.nome} onChange={set("nome")} /></Campo>
      <Campo rotulo="Tipo" erro={campos.tipo}>
        <select value={f.tipo} onChange={set("tipo")}>{TIPOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      </Campo>
      <Campo rotulo="Endereço" erro={campos.endereco}><input value={f.endereco} onChange={set("endereco")} /></Campo>
      <Campo rotulo="Cidade" erro={campos.cidade}><input value={f.cidade} onChange={set("cidade")} /></Campo>
      <Campo rotulo="Data de início" erro={campos.data_inicio}><input type="date" value={f.data_inicio} onChange={set("data_inicio")} /></Campo>
      <Campo rotulo="Previsão de término" erro={campos.previsao_termino}><input type="date" value={f.previsao_termino} onChange={set("previsao_termino")} /></Campo>
      <Campo rotulo="Chefe de obra (opcional)" erro={campos.responsavel_id} ajuda="Entra na equipe automaticamente.">
        <select value={f.responsavel_id} onChange={set("responsavel_id")}>
          <option value="">Nenhum</option>
          {responsaveis.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
        </select>
      </Campo>
    </FormDialog>
  )
}