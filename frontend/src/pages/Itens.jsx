import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Plus, Search } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, ApiError, lista } from "../lib/api.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"
import Paginacao from "../components/Paginacao.jsx"

const POR = 20
const UNIDADES = ["kg", "L", "m", "m2", "m3", "un"]
const ou = (s) => (s.trim() ? s.trim() : null)

function ItemDialog({ item, categorias, ehAdmin, onClose, onSalvo }) {
  // item: undefined = fechado, null = novo, objeto = editar
  const [f, setF] = useState(() => ({
    nome: item?.nome ?? "", tipo: item?.tipo ?? "consumo", categoria_id: item?.categoria_id ?? "",
    unidade: item?.unidade ?? "un", granel: item?.granel ?? false,
    tolerancia_pct: item?.tolerancia_pct ?? "", descricao: item?.descricao ?? "",
  }))
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value })

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setEnviando(true)
    try {
      const body = {
        nome: f.nome.trim(), tipo: f.tipo, categoria_id: Number(f.categoria_id) || 0,
        unidade: f.unidade, granel: f.granel, descricao: ou(String(f.descricao)),
        tolerancia_pct: ehAdmin && f.granel && String(f.tolerancia_pct).trim() ? String(f.tolerancia_pct).replace(",", ".") : null,
      }
      await api(item ? `/itens/${item.id}` : "/itens", { method: item ? "PUT" : "POST", body })
      onSalvo(item ? "Material atualizado." : "Material cadastrado.")
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <FormDialog aberto={item !== undefined} titulo={item ? "Editar material" : "Novo material"} onClose={onClose} onSubmit={enviar} enviando={enviando} erro={erro}>
      <Campo rotulo="Nome" erro={campos.nome}><input value={f.nome} onChange={set("nome")} /></Campo>
      <Campo rotulo="Tipo" erro={campos.tipo}>
        <select value={f.tipo} onChange={set("tipo")}>
          <option value="consumo">Consumo (acaba com o uso)</option>
          <option value="equipamento">Equipamento (volta ao almoxarifado)</option>
        </select>
      </Campo>
      <Campo rotulo="Categoria" erro={campos.categoria_id}>
        <select value={f.categoria_id} onChange={set("categoria_id")}>
          <option value="">Selecione</option>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
      </Campo>
      <Campo rotulo="Unidade" erro={campos.unidade} ajuda={item ? "Não muda depois da primeira movimentação." : undefined}>
        <select value={f.unidade} onChange={set("unidade")}>{UNIDADES.map((u) => <option key={u}>{u}</option>)}</select>
      </Campo>
      <label className="check">
        <input type="checkbox" checked={f.granel} onChange={set("granel")} /> Material a granel (areia, brita, etc.)
      </label>
      {ehAdmin && f.granel && (
        <Campo rotulo="Tolerância (%)" erro={campos.tolerancia_pct} ajuda="Variação natural aceita de 0 a 100.">
          <input inputMode="decimal" value={f.tolerancia_pct} onChange={set("tolerancia_pct")} />
        </Campo>
      )}
      <Campo rotulo="Descrição" erro={campos.descricao}><textarea rows="2" value={f.descricao} onChange={set("descricao")} /></Campo>
    </FormDialog>
  )
}

export default function Itens() {
  const { ehAdmin } = useAuth()
  const [sp] = useSearchParams()
  const [busca, setBusca] = useState(sp.get("busca") ?? "")
  const [ativo, setAtivo] = useState("true")
  const [pagina, setPagina] = useState(1)
  const [res, setRes] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [edit, setEdit] = useState(undefined)
  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")

  const carregar = useCallback(() => {
    setErro("")
    api("/itens", { params: { busca: busca.trim(), ativo, pagina, por_pagina: POR } })
      .then(setRes).catch((e) => setErro(e.message))
  }, [busca, ativo, pagina])

  useEffect(() => { const t = setTimeout(carregar, 250); return () => clearTimeout(t) }, [carregar])
  useEffect(() => { setBusca(sp.get("busca") ?? ""); setPagina(1) }, [sp])
  useEffect(() => { api("/categorias", { params: { ativo: "true" } }).then((r) => setCategorias(lista(r))).catch(() => {}) }, [])

  async function alternar(i) {
    try {
      await api(`/itens/${i.id}/${i.ativo ? "desativar" : "reativar"}`, { method: "POST" })
      setAviso(i.ativo ? "Material desativado." : "Material reativado.")
      carregar()
    } catch (e) { setErro(e.message) }
  }

  const itens = lista(res)
  return (
    <>
      <div className="cabecalho">
        <h1>Materiais</h1>
        <button className="btn primario" onClick={() => setEdit(null)}><Plus aria-hidden /> Novo material</button>
      </div>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      <div className="filtros">
        <label className="busca">
          <Search aria-hidden /><span className="so-leitor">Buscar material</span>
          <input type="search" placeholder="Nome ou código" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1) }} />
        </label>
        <label className="campo"><span className="so-leitor">Situação</span>
          <select value={ativo} onChange={(e) => { setAtivo(e.target.value); setPagina(1) }}>
            <option value="true">Ativos</option><option value="false">Inativos</option><option value="">Todos</option>
          </select>
        </label>
      </div>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!res && !erro && <p>Carregando…</p>}
      {res && itens.length === 0 && <p>Nenhum material encontrado.</p>}
      <ul className="saldos">
        {itens.map((i) => (
          <li key={i.id} className="cartao saldo">
            <div>
              <strong>{i.nome} {!i.ativo && <span className="selo">Inativo</span>}</strong>
              <span className="suave">{i.codigo} · {i.categoria} · {i.unidade} · {i.tipo === "consumo" ? "Consumo" : "Equipamento"}{i.granel ? " · Granel" : ""}</span>
            </div>
            {ehAdmin && (
              <div className="linha-acoes">
                <button className="btn-link" onClick={() => setEdit(i)}>Editar</button>
                <button className="btn-link" onClick={() => alternar(i)}>{i.ativo ? "Desativar" : "Reativar"}</button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <Paginacao pagina={pagina} total={res?.total ?? itens.length} porPagina={POR} onChange={setPagina} />
      <ItemDialog
        key={edit === undefined ? "fechado" : edit?.id ?? "novo"}
        item={edit} categorias={categorias} ehAdmin={ehAdmin}
        onClose={() => setEdit(undefined)}
        onSalvo={(msg) => { setEdit(undefined); setAviso(msg); carregar() }}
      />
    </>
  )
}