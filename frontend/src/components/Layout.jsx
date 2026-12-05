import { Link, NavLink } from "react-router-dom"
import { Building2, HardHat, LogOut } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { iniciais } from "../lib/format.js"

export default function Layout({ children }) {
  const { usuario, logout } = useAuth()
  return (
    <div className="app">
      <aside className="lateral">
        <Link to="/" className="marca"><HardHat aria-hidden /> Almoxarifado A2G</Link>
        <nav aria-label="Principal">
          <NavLink to="/" end><Building2 aria-hidden /> Obras</NavLink>
        </nav>
        <div className="usuario">
          <span className="avatar" aria-hidden>{iniciais(usuario.nome)}</span>
          <span className="usuario-nome">{usuario.nome}</span>
          <button className="btn-icone" onClick={logout} aria-label="Sair"><LogOut aria-hidden /></button>
        </div>
      </aside>
      <main className="conteudo">{children}</main>
    </div>
  )
}
