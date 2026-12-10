import { useEffect, useRef, useState } from "react"
import { Link, NavLink, useLocation, useMatch, useNavigate } from "react-router-dom"
import { Building2, ChevronRight, KeyRound, LayoutGrid, LogOut, Package, PackageSearch, Search, Tags, TriangleAlert, Truck, Users } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api } from "../lib/api.js"
import { iniciais } from "../lib/format.js"
import { LogoHorizontal } from "./Logo.jsx"

// Rótulo pequeno acima do título de cada tela (fica no Layout para não repetir em todas as páginas).
function eyebrow(p) {
  if (p === "/painel") return "Painel operacional"
  if (p === "/") return "Operação"
  if (p.endsWith("/historico")) return "Movimentações"
  if (p.includes("/inventarios")) return "Inventário"
  if (p.endsWith("/gerenciar") || p.startsWith("/usuarios")) return "Administração"
  if (p.startsWith("/obras/")) return "Almoxarifado"
  if (["/materiais", "/fornecedores", "/categorias"].includes(p)) return "Cadastros"
  if (p === "/perdas-anormais" || p === "/consulta") return "Análise"
  if (p.startsWith("/conta")) return "Minha conta"
  return ""
}

function BuscaGlobal() {
  const nav = useNavigate()
  const ref = useRef(null)
  const [q, setQ] = useState("")

  useEffect(() => {
    const atalho = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ref.current?.focus() }
    }
    window.addEventListener("keydown", atalho)
    return () => window.removeEventListener("keydown", atalho)
  }, [])

  function buscar(e) {
    e.preventDefault()
    if (!q.trim()) return
    nav(`/materiais?busca=${encodeURIComponent(q.trim())}`)
    setQ("")
    ref.current?.blur()
  }

  return (
    <form className="busca-global" role="search" onSubmit={buscar}>
      <Search aria-hidden />
      <label className="so-leitor" htmlFor="busca-global">Buscar materiais por nome ou código</label>
      <input id="busca-global" ref={ref} type="search" placeholder="Buscar materiais por nome ou código…" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
      <kbd className="atalho" aria-hidden>Ctrl K</kbd>
    </form>
  )
}

// Mostra a obra em que o usuário está trabalhando (rota /obras/:id ou única obra do usuário).
function ObraAtual() {
  const { obras, ehAdmin } = useAuth()
  const m = useMatch({ path: "/obras/:id", end: false })
  const id = m?.params.id ?? (obras.length === 1 ? String(obras[0].id) : null)
  const [obra, setObra] = useState(null)

  useEffect(() => {
    if (!id) { setObra(null); return }
    let vivo = true
    api(`/empreendimentos/${id}`).then((o) => vivo && setObra(o)).catch(() => vivo && setObra(null))
    return () => { vivo = false }
  }, [id])

  if (!id || !obra) return null
  const podeTrocar = ehAdmin || obras.length > 1
  return (
    <div className="obra-atual">
      <span className="rotulo">Almoxarifado atual</span>
      <strong>{obra.nome}</strong>
      <small>{obra.cidade || "Cidade não informada"}</small>
      {podeTrocar && <Link to="/">Alterar <ChevronRight aria-hidden /></Link>}
    </div>
  )
}

export default function Layout({ children }) {
  const { usuario, logout, ehAdmin } = useAuth()
  const { pathname } = useLocation()
  const obrasAtiva = pathname === "/" || pathname.startsWith("/obras")
  const rotulo = eyebrow(pathname)

  useEffect(() => {
  if (pathname !== "/materiais") return

  function atalho(e) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k"
      ) {
        const campo = document.getElementById(
          "busca-materiais"
        )

        if (campo && !document.querySelector("dialog[open]")) {
          e.preventDefault()
          campo.focus()
        }
      }
    }

    window.addEventListener("keydown", atalho)

    return () => {
      window.removeEventListener("keydown", atalho)
    }
  }, [pathname])
  return (
    <div className="app">
      <a href="#principal" className="pular">Pular para o conteúdo</a>
      <aside className="lateral">
        <Link to="/" className="marca" aria-label="Almoxarifado A2G, início">
          <LogoHorizontal className="marca-logo" titulo="Grupo A2G" />
          <span className="marca-produto">Almoxarifado</span>
        </Link>
        <nav aria-label="Principal">
          <div className="nav-grupo">
            <p className="nav-titulo">Menu principal</p>
            {ehAdmin && <NavLink to="/painel"><LayoutGrid aria-hidden /><span>Visão geral</span></NavLink>}
            <NavLink to="/" className={() => (obrasAtiva ? "active" : "")}><Building2 aria-hidden /><span>Obras</span></NavLink>
            <NavLink to="/materiais"><Package aria-hidden /><span>Materiais</span></NavLink>
            <NavLink to="/fornecedores"><Truck aria-hidden /><span>Fornecedores</span></NavLink>
          </div>
          {ehAdmin && (
            <div className="nav-grupo">
              <p className="nav-titulo">Administração</p>
              <NavLink to="/perdas-anormais"><TriangleAlert aria-hidden /><span>Perdas anormais</span></NavLink>
              <NavLink to="/consulta"><PackageSearch aria-hidden /><span>Consultar material</span></NavLink>
              <NavLink to="/categorias"><Tags aria-hidden /><span>Categorias</span></NavLink>
              <NavLink to="/usuarios"><Users aria-hidden /><span>Usuários</span></NavLink>
            </div>
          )}
        </nav>
        <div className="lateral-rodape">
          <ObraAtual />
          <div className="usuario">
            <span className="avatar" aria-hidden>{iniciais(usuario.nome)}</span>
            <span className="usuario-info">
              <span className="usuario-nome">{usuario.nome}</span>
              <span className="usuario-papel">{ehAdmin ? "Administrador" : "Usuário de obra"}</span>
            </span>
            <Link to="/conta/senha" className="btn-icone" aria-label="Alterar senha"><KeyRound aria-hidden /></Link>
            <button className="btn-icone" onClick={logout} aria-label="Sair"><LogOut aria-hidden /></button>
          </div>
        </div>
      </aside>
      <div className="principal">
        {pathname !== "/materiais" && (
            <header className="topo">
              <BuscaGlobal />
            </header>
        )}
        <main id="principal" className="conteudo" tabIndex={-1}>
          {rotulo && <p className="eyebrow">{rotulo}</p>}
          {children}
        </main>
      </div>
    </div>
  )
}
