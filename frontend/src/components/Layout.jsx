import { Link, NavLink } from "react-router-dom"
import { Building2, ChartColumn, HardHat, KeyRound, LogOut, Package, Tags, Truck, Users } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { iniciais } from "../lib/format.js"

export default function Layout({ children }) {
  const { usuario, logout, ehAdmin } = useAuth()
  return (
    <div className="app">
      <aside className="lateral">
        <Link to="/" className="marca"><HardHat aria-hidden /> Almoxarifado A2G</Link>
        <nav aria-label="Principal">
          <NavLink to="/" end><Building2 aria-hidden /><span>Obras</span></NavLink>
          {ehAdmin && <NavLink to="/painel"><ChartColumn aria-hidden /><span>Painel</span></NavLink>}
          <NavLink to="/materiais"><Package aria-hidden /><span>Materiais</span></NavLink>
          <NavLink to="/fornecedores"><Truck aria-hidden /><span>Fornecedores</span></NavLink>
          {ehAdmin && <NavLink to="/categorias"><Tags aria-hidden /><span>Categorias</span></NavLink>}
          {ehAdmin && <NavLink to="/usuarios"><Users aria-hidden /><span>Usuários</span></NavLink>}
        </nav>
        <div className="usuario">
          <span className="avatar" aria-hidden>{iniciais(usuario.nome)}</span>
          <span className="usuario-nome">{usuario.nome}</span>
          <Link to="/conta/senha" className="btn-icone" aria-label="Alterar senha"><KeyRound aria-hidden /></Link>
          <button className="btn-icone" onClick={logout} aria-label="Sair"><LogOut aria-hidden /></button>
        </div>
      </aside>
      <main className="conteudo">{children}</main>
    </div>
  )
}