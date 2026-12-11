import { useCallback, useEffect, useRef, useState } from "react"
import { KeyRound, Plus, Search } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, ApiError, lista } from "../lib/api.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"
import ConfirmacaoDialog from "../components/ConfirmacaoDialog.jsx"

const PERFIS = [["admin", "Administrador"], ["obra", "Usuário de obra"]]
const ou = (s) => (s?.trim() ? s.trim() : null)

function UsuarioDialog({ usuario, onClose, onSalvo }) {
  // usuario: undefined = fechado, null = novo, objeto = editar
  const [f, setF] = useState(() => ({
    nome: usuario?.nome ?? "", email: usuario?.email ?? "", telefone: usuario?.telefone ?? "",
    perfil: usuario?.perfil ?? "obra", senha: "",
  }))
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setEnviando(true)
    try {
      const body = { nome: f.nome.trim(), email: f.email.trim(), telefone: ou(f.telefone), perfil: f.perfil }
      if (!usuario) body.senha = f.senha
      await api(usuario ? `/usuarios/${usuario.id}` : "/usuarios", { method: usuario ? "PUT" : "POST", body })
      onSalvo(usuario ? "Usuário atualizado." : "Usuário cadastrado.")
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <FormDialog aberto={usuario !== undefined} titulo={usuario ? "Editar usuário" : "Novo usuário"} onClose={onClose} onSubmit={enviar} enviando={enviando} erro={erro}>
      <Campo rotulo="Nome completo" erro={campos.nome}><input value={f.nome} onChange={set("nome")} autoComplete="off" /></Campo>
      <Campo rotulo="E-mail (usado para entrar)" erro={campos.email}><input type="email" value={f.email} onChange={set("email")} autoComplete="off" /></Campo>
      <Campo rotulo="Telefone (opcional)" erro={campos.telefone}><input type="tel" value={f.telefone} onChange={set("telefone")} /></Campo>
      <Campo rotulo="Perfil" erro={campos.perfil}>
        <select value={f.perfil} onChange={set("perfil")}>{PERFIS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      </Campo>
      {!usuario && (
        <Campo rotulo="Senha inicial" erro={campos.senha} ajuda="Mínimo de 8 caracteres. Informe ao funcionário.">
          <input type="password" autoComplete="new-password" value={f.senha} onChange={set("senha")} />
        </Campo>
      )}
    </FormDialog>
  )
}

function SenhaDialog({ usuario, onClose, onSalvo }) {
  const [senha, setSenha] = useState("")
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setEnviando(true)
    try {
      await api(`/usuarios/${usuario.id}/senha`, { method: "PUT", body: { senha } })
      onSalvo(`Senha provisória definida para ${usuario.nome}.`)
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <FormDialog aberto={!!usuario} titulo={`Redefinir senha${usuario ? ` de ${usuario.nome}` : ""}`} enviar="Redefinir" onClose={onClose} onSubmit={enviar} enviando={enviando} erro={erro}>
      <p className="suave">O usuário será desconectado e deverá entrar com esta senha provisória.</p>
      <Campo rotulo="Nova senha provisória" erro={campos.senha} ajuda="Mínimo de 8 caracteres.">
        <input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
      </Campo>
    </FormDialog>
  )
}

export default function Usuarios() {
  const { usuario: eu } = useAuth()
  const [busca, setBusca] = useState("")
  const [perfil, setPerfil] = useState("")
  const [ativo, setAtivo] = useState("")
  const [lista_, setLista] = useState(null)
  const [edit, setEdit] = useState(undefined)
  const [senhaDe, setSenhaDe] = useState(null)
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")

  const [confirmacao, setConfirmacao] = useState(null)
  const [alterando, setAlterando] = useState(false)
  const bloqueio = useRef(false)

  const carregar = useCallback(() => {
    setErro("")
    api("/usuarios", { params: { busca: busca.trim(), perfil, ativo } })
      .then((r) => setLista(lista(r))).catch((e) => setErro(e.message))
  }, [busca, perfil, ativo])

  useEffect(() => { const t = setTimeout(carregar, 250); return () => clearTimeout(t) }, [carregar])

  function solicitarAlternancia(u) {
    if (bloqueio.current || u.id === eu.id) return
    if (u.ativo) setConfirmacao(u)
    else alternar(u)
  }

  async function alternar(u) {
    if (bloqueio.current || u.id === eu.id) return
    const desativando = u.ativo
    bloqueio.current = true
    setAlterando(true)
    setErro("")
    setAviso("")
    try {
      await api(`/usuarios/${u.id}/${desativando ? "desativar" : "reativar"}`, { method: "POST" })
      setAviso(desativando ? "Usuário desativado." : "Usuário reativado.")
      carregar()
    } catch (e) {
      setErro(e.message)
    } finally {
      bloqueio.current = false
      setAlterando(false)
      setConfirmacao(null)
    }
  }

  return (
    <>
      <div className="cabecalho">
        <div>
          <h1>Usuários</h1>
          <p className="suave">Contas são criadas apenas pelo administrador.</p>
        </div>
        <button className="btn primario" onClick={() => setEdit(null)}><Plus aria-hidden /> Novo usuário</button>
      </div>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      <div className="filtros">
        <label className="busca">
          <Search aria-hidden /><span className="so-leitor">Buscar usuário</span>
          <input type="search" placeholder="Nome ou e-mail" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </label>
        <label className="campo"><span className="so-leitor">Perfil</span>
          <select value={perfil} onChange={(e) => setPerfil(e.target.value)}>
            <option value="">Todos os perfis</option>
            {PERFIS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <label className="campo"><span className="so-leitor">Situação</span>
          <select value={ativo} onChange={(e) => setAtivo(e.target.value)}>
            <option value="">Todas as situações</option><option value="true">Ativos</option><option value="false">Inativos</option>
          </select>
        </label>
      </div>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!lista_ && !erro && <p>Carregando…</p>}
      {lista_?.length === 0 && <p>Nenhum usuário encontrado.</p>}
      <ul className="saldos">
        {lista_?.map((u) => (
          <li key={u.id} className="cartao saldo">
            <div>
              <strong>
                {u.nome}
                <span className={`selo ${u.perfil === "admin" ? "info" : ""}`}>{u.perfil === "admin" ? "Administrador" : "Usuário de obra"}</span>
                {!u.ativo && <span className="selo">Inativo</span>}
              </strong>
              <span className="suave">{[u.email, u.telefone].filter(Boolean).join(" · ")}</span>
              {u.perfil !== "admin" && (
                <span className="suave">
                  {u.empreendimentos?.length ? `Obras: ${u.empreendimentos.join(", ")}` : "Sem obras associadas"}
                </span>
              )}
            </div>
            <div className="linha-acoes">
              <button className="btn-link" onClick={() => setEdit(u)}>Editar</button>
              <button className="btn-link" onClick={() => setSenhaDe(u)}><KeyRound aria-hidden /> Redefinir senha</button>
              {u.id !== eu.id && <button className="btn-link" disabled={alterando} onClick={() => solicitarAlternancia(u)}>{u.ativo ? "Desativar" : "Reativar"}</button>}
            </div>
          </li>
        ))}
      </ul>
      <ConfirmacaoDialog
        aberto={confirmacao !== null}
        titulo="Desativar usuário?"
        descricao={`Deseja desativar "${confirmacao?.nome ?? ""}"? Ele perde o acesso imediatamente.`}
        textoConfirmar="Desativar"
        enviando={alterando}
        onClose={() => { if (!bloqueio.current) setConfirmacao(null) }}
        onConfirmar={() => { if (confirmacao) alternar(confirmacao) }}
      />
      <UsuarioDialog
        key={edit === undefined ? "fechado" : edit?.id ?? "novo"}
        usuario={edit}
        onClose={() => setEdit(undefined)}
        onSalvo={(msg) => { setEdit(undefined); setAviso(msg); carregar() }}
      />
      <SenhaDialog
        key={senhaDe?.id ?? "fechado"}
        usuario={senhaDe}
        onClose={() => setSenhaDe(null)}
        onSalvo={(msg) => { setSenhaDe(null); setAviso(msg) }}
      />
    </>
  )
}
