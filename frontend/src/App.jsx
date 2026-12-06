import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext.jsx'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Obras from './pages/Obras.jsx'
import ObraGerenciar from './pages/ObraGerenciar.jsx'
import Saldos from './pages/Saldos.jsx'
import Movimentar from './pages/Movimentar.jsx'
import Historico from './pages/Historico.jsx'
import Inventarios from './pages/Inventarios.jsx'
import Inventario from './pages/Inventario.jsx'
import Itens from './pages/Itens.jsx'
import Fornecedores from './pages/Fornecedores.jsx'
import Categorias from './pages/Categorias.jsx'
import Usuarios from './pages/Usuarios.jsx'
import Painel from './pages/Painel.jsx'
import PerdasAnormais from './pages/PerdasAnormais.jsx'
import Consulta from './pages/Consulta.jsx'
import AlterarSenha from './pages/AlterarSenha.jsx'

function Protegido() {
  const { usuario, carregando } = useAuth()
  const { pathname } = useLocation()
  if (carregando) return <p className="centro" role="status">Carregando…</p>
  if (!usuario) return <Navigate to="/login" replace />
  if (usuario.trocar_senha && pathname !== '/conta/senha') return <Navigate to="/conta/senha" replace />
  return <Layout><Outlet /></Layout>
}

function SomenteAdmin() {
  const { ehAdmin } = useAuth()
  return ehAdmin ? <Outlet /> : <Navigate to="/" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protegido />}>
        <Route index element={<Obras />} />
        <Route path="obras/:id" element={<Saldos />} />
        <Route path="obras/:id/movimentar/:tipo" element={<Movimentar />} />
        <Route path="obras/:id/historico" element={<Historico />} />
        <Route path="obras/:id/inventarios" element={<Inventarios />} />
        <Route path="obras/:id/inventarios/:invId" element={<Inventario />} />
        <Route path="materiais" element={<Itens />} />
        <Route path="fornecedores" element={<Fornecedores />} />
        <Route path="conta/senha" element={<AlterarSenha />} />
        <Route element={<SomenteAdmin />}>
          <Route path="painel" element={<Painel />} />
          <Route path="perdas-anormais" element={<PerdasAnormais />} />
          <Route path="consulta" element={<Consulta />} />
          <Route path="obras/:id/gerenciar" element={<ObraGerenciar />} />
          <Route path="categorias" element={<Categorias />} />
          <Route path="usuarios" element={<Usuarios />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}