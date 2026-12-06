import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, CircleCheck, TriangleAlert } from "lucide-react"
import { api, ApiError } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"

const MOTIVOS = [["quebra", "Quebra"], ["vencimento", "Vencimento"], ["intemperie", "Intempérie"], ["extravio", "Extravio"], ["variacao_medida", "Variação de medida"], ["outro", "Outro"]]
const CLASSE = { sem_diferenca: "Sem diferença", variacao_natural: "Variação natural", anormal: "Diferença anormal" }
const STATUS = { aberto: "Em andamento", finalizado: "Finalizado", cancelado: "Cancelado" }
const num = (s) => s.trim().replace(",", ".")
const sinal = (v) => (Number(v) > 0 ? "+" : "")

export default function Inventario() {
  const { id, invId } = useParams()
  const nav = useNavigate()
  const base = `/empreendimentos/${id}/inventarios/${invId}`
  const [res, setRes] = useState(null)
  const [cont, setCont] = useState({}) // item_id -> texto digitado
  const [just, setJust] = useState({}) // item_id -> { motivo, descricao }
  const [campos, setCampos] = useState({})
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [ocupado, setOcupado] = useState(false)

  const aplicar = useCallback((r) => {
    setRes(r)
    setCont(Object.fromEntries(r.itens.map((i) => [i.item_id, i.quantidade_contada == null ? "" : String(i.quantidade_contada)])))
  }, [])

  useEffect(() => { api(base).then(aplicar).catch((e) => setErro(e.message)) }, [base, aplicar])

  const salvarContagem = () =>
    api(`${base}/contagem`, {
      method: "PUT",
      body: { itens: res.itens.map((i) => ({ item_id: i.item_id, quantidade_contada: cont[i.item_id]?.trim() ? num(cont[i.item_id]) : null })) },
    }).then(aplicar)

  async function executar(fn, msg) {
    setErro(""); setCampos({}); setAviso(""); setOcupado(true)
    try {
      await fn()
      if (msg) setAviso(msg)
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setOcupado(false)
    }
  }

  const finalizar = () => executar(async () => {
    await salvarContagem()
    const justificativas = Object.entries(just)
      .filter(([, j]) => j.motivo)
      .map(([k, j]) => ({ item_id: Number(k), motivo: j.motivo, descricao: j.descricao?.trim() || null }))
    await api(`${base}/finalizar`, { method: "POST", body: { justificativas } })
    nav(`/obras/${id}/inventarios`, { state: { aviso: "Inventário finalizado. Os ajustes entraram no histórico." } })
  })

  const cancelar = () => {
    if (!window.confirm("Cancelar este inventário? A contagem será descartada e o saldo não muda.")) return
    executar(async () => {
      await api(`${base}/cancelar`, { method: "POST" })
      nav(`/obras/${id}/inventarios`, { state: { aviso: "Inventário cancelado." } })
    })
  }

  const setJ = (k, campo, v) => setJust({ ...just, [k]: { ...just[k], [campo]: v } })

  if (!res) return <>{erro ? <p role="alert" className="erro">{erro}</p> : <p>Carregando…</p>}</>
  const inv = res.inventario
  const aberto = inv.status === "aberto"

  return (
    <>
      <Link to={`/obras/${id}/inventarios`} className="voltar"><ArrowLeft aria-hidden /> Inventários</Link>
      <div className="cabecalho">
        <h1>Inventário {inv.categoria_id ? "por categoria" : "geral"}</h1>
        <span className={`selo ${aberto ? "ok" : ""}`}>{STATUS[inv.status] ?? inv.status}</span>
      </div>
      <p className="suave">Aberto em {data(inv.aberto_em)}</p>
      {aviso && <p role="status" className="aviso">{aviso}</p>}
      {erro && <p role="alert" className="erro">{erro}</p>}
      {aberto && <p className="suave">Informe a quantidade contada de cada material e clique em “Salvar contagem” para ver as diferenças.</p>}

      <ul className="saldos">
        {res.itens.map((i) => {
          const classe = i.classificacao
          const erroItem = campos[`itens.${i.item_id}`]
          return (
            <li key={i.item_id} className={`cartao inv-item ${classe === "anormal" ? "anormal" : ""}`}>
              <div className="inv-cab">
                <div>
                  <strong>{i.item}</strong>
                  <span className="suave">{i.codigo} · Saldo no sistema: {qtd(i.saldo_registrado ?? i.saldo_atual, i.unidade)}</span>
                </div>
                {aberto ? (
                  <label className="campo inv-campo">
                    <span className="so-leitor">Quantidade contada de {i.item}</span>
                    <input inputMode="decimal" placeholder={`Contagem (${i.unidade})`} value={cont[i.item_id] ?? ""}
                      onChange={(e) => setCont({ ...cont, [i.item_id]: e.target.value })} />
                  </label>
                ) : (
                  <strong>{i.quantidade_contada != null ? qtd(i.quantidade_contada, i.unidade) : "—"}</strong>
                )}
              </div>

              {classe && (
                <p className={`classe classe-${classe}`}>
                  {classe === "anormal" ? <TriangleAlert aria-hidden /> : <CircleCheck aria-hidden />}
                  {CLASSE[classe]}
                  {classe !== "sem_diferenca" && i.diferenca != null && <> · {sinal(i.diferenca)}{qtd(i.diferenca, i.unidade)}
                    {i.percentual != null && <> ({sinal(i.percentual)}{Number(i.percentual).toLocaleString("pt-BR")}%)</>}</>}
                </p>
              )}

              {aberto && classe === "anormal" && (
                <div className="justificativa">
                  <label className="campo"><span>Motivo da diferença</span>
                    <select value={just[i.item_id]?.motivo ?? ""} onChange={(e) => setJ(i.item_id, "motivo", e.target.value)}>
                      <option value="">Selecione</option>
                      {MOTIVOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                  </label>
                  <label className="campo"><span>Descrição{just[i.item_id]?.motivo === "outro" ? " (obrigatória)" : ""}</span>
                    <textarea rows="2" value={just[i.item_id]?.descricao ?? ""} onChange={(e) => setJ(i.item_id, "descricao", e.target.value)} />
                  </label>
                </div>
              )}
              {!aberto && i.motivo && <p className="suave">Motivo: {i.motivo.replace("_", " ")}{i.descricao ? ` · ${i.descricao}` : ""}</p>}
              {erroItem && <p role="alert" className="erro">{erroItem}</p>}
            </li>
          )
        })}
      </ul>

      {aberto && (
        <div className="acoes sem-fixo">
          <button className="btn secundario" disabled={ocupado} onClick={() => executar(salvarContagem, "Contagem salva.")}>Salvar contagem</button>
          <button className="btn primario" disabled={ocupado} onClick={finalizar}>Finalizar inventário</button>
          <button className="btn perigo" disabled={ocupado} onClick={cancelar}>Cancelar inventário</button>
        </div>
      )}
    </>
  )
}