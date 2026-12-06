import { useState } from "react"
import { Navigate } from "react-router-dom"
import { useAuth } from "../auth/AuthContext.jsx"
import { ApiError } from "../lib/api.js"
import { LogoEstrela, LogoHorizontal } from "../components/Logo.jsx"

export default function Login() {
  const { usuario, obras, login } = useAuth()
  const [email, setEmail] = useState("")
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  if (usuario) {
    const destino = usuario.perfil === "admin" ? "/painel" : obras.length === 1 ? `/obras/${obras[0].id}` : "/"
    return <Navigate to={destino} replace />
  }

  async function enviar(e) {
    e.preventDefault()
    setErro("")
    setEnviando(true)
    try {
      await login(email, senha)
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="login">
      <section className="login-marca">
        <LogoEstrela className="login-estrela" />
        <LogoHorizontal className="login-logo" titulo="Grupo A2G" />
        <div>
          <h2>Cada obra com o seu saldo.</h2>
          <p>Retiradas, perdas e inventários do Grupo A2G registrados num só lugar.</p>
        </div>
      </section>
      <main className="login-painel">
        <form onSubmit={enviar} className="login-form">
          <LogoHorizontal className="login-logo-mobile" titulo="Grupo A2G" />
          <h1>Entrar</h1>
          <p className="suave">Use o e-mail e a senha cadastrados pelo administrador.</p>
          <label>E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
          </label>
          <label>Senha
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" required />
          </label>
          {erro && <p role="alert" className="erro">{erro}</p>}
          <button className="btn primario" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
        </form>
      </main>
    </div>
  )
}
