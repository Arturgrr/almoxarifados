import { useState } from "react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, ApiError } from "../lib/api.js"
import Campo from "../components/Campo.jsx"

export default function AlterarSenha() {
  const { usuario, recarregar } = useAuth()
  const [f, setF] = useState({ senha_atual: "", nova_senha: "", confirmacao: "" })
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [ok, setOk] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setOk(false); setEnviando(true)
    try {
      await api("/auth/senha", { method: "PUT", body: f })
      setF({ senha_atual: "", nova_senha: "", confirmacao: "" })
      setOk(true)
      await recarregar()
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <h1>Alterar senha</h1>
      {usuario.trocar_senha && <p role="status" className="aviso">Este é o seu primeiro acesso. Crie uma senha nova para continuar.</p>}
      <form onSubmit={enviar} className="form" noValidate>
        <Campo rotulo="Senha atual" erro={campos.senha_atual}>
          <input type="password" autoComplete="current-password" value={f.senha_atual} onChange={set("senha_atual")} />
        </Campo>
        <Campo rotulo="Nova senha" erro={campos.nova_senha} ajuda="De 8 a 72 caracteres.">
          <input type="password" autoComplete="new-password" value={f.nova_senha} onChange={set("nova_senha")} />
        </Campo>
        <Campo rotulo="Confirmar nova senha" erro={campos.confirmacao}>
          <input type="password" autoComplete="new-password" value={f.confirmacao} onChange={set("confirmacao")} />
        </Campo>
        {erro && <p role="alert" className="erro">{erro}</p>}
        {ok && <p role="status" className="aviso">Senha alterada com sucesso.</p>}
        <button className="btn primario" disabled={enviando}>{enviando ? "Salvando…" : "Alterar senha"}</button>
      </form>
    </>
  )
}