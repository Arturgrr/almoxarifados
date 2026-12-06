import { useEffect, useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { api, ApiError, lista } from "../lib/api.js"
import { qtd } from "../lib/format.js"
import Campo from "../components/Campo.jsx"
import ItemPicker from "../components/ItemPicker.jsx"

const TITULOS = { entrada: "Registrar entrada", saida: "Registrar saída", perda: "Registrar perda" }
const ROTAS = { entrada: "entradas", saida: "saidas", perda: "perdas" }
const AVISOS = { entrada: "Entrada registrada.", saida: "Saída registrada.", perda: "Perda registrada." }
const MOTIVOS = [["quebra", "Quebra"], ["vencimento", "Vencimento"], ["intemperie", "Intempérie"], ["extravio", "Extravio"], ["variacao_medida", "Variação de medida"], ["outro", "Outro"]]
const hoje = () => new Date().toLocaleDateString("sv-SE") // aaaa-mm-dd

const vazio = { item: null, quantidade: "", data: hoje(), observacoes: "", tipoEntrada: "compra", fornecedor_id: "", origem_compra: "obra", nota_fiscal: "", valor_unitario: "", servico: "", destino: "", retirado_por: "", motivo: "quebra", descricao: "" }

// Aceita vírgula e manda como string, como a API espera.
const num = (s) => s.trim().replace(",", ".")
const ou = (s) => (s.trim() ? s.trim() : null)

function montar(tipo, f) {
  if (tipo === "saida")
    return { item_id: f.item?.id, quantidade: num(f.quantidade), destino: f.destino.trim(), retirado_por: f.retirado_por.trim(), data: f.data, observacoes: ou(f.observacoes) }
  if (tipo === "perda")
    return { item_id: f.item?.id, quantidade: num(f.quantidade), motivo: f.motivo, descricao: ou(f.descricao), data: f.data }
  const compra = f.tipoEntrada === "compra"
  return {
    tipo: f.tipoEntrada, data: f.data, observacoes: ou(f.observacoes),
    ...(compra
      ? { fornecedor_id: f.fornecedor_id ? Number(f.fornecedor_id) : null, origem_compra: f.origem_compra, nota_fiscal: ou(f.nota_fiscal) }
      : { servico: ou(f.servico) }),
    itens: [{ item_id: f.item?.id, quantidade: num(f.quantidade), valor_unitario: compra && f.valor_unitario ? num(f.valor_unitario) : null }],
  }
}

export default function Movimentar() {
  const { id, tipo } = useParams()
  const nav = useNavigate()
  const [f, setF] = useState(vazio)
  const [fornecedores, setFornecedores] = useState([])
  const [destinos, setDestinos] = useState([])
  const [saldos, setSaldos] = useState({})
  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (tipo === "entrada") api("/fornecedores", { params: { ativo: "true" } }).then((r) => setFornecedores(lista(r))).catch(() => {})
    if (tipo === "saida") api(`/empreendimentos/${id}/destinos`).then((r) => setDestinos(lista(r).map((d) => d.destino ?? d))).catch(() => {})
    if (tipo === "saida" || tipo === "perda")
      api(`/empreendimentos/${id}/saldos`)
        .then((r) => setSaldos(Object.fromEntries(lista(r).map((s) => [s.item_id, s]))))
        .catch(() => {})
  }, [id, tipo])

  if (!ROTAS[tipo]) return <Navigate to={`/obras/${id}`} replace />

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const e = (k) => campos[k]

  // Aviso só de apoio: quem decide é a API.
  const saldo = f.item ? saldos[f.item.id] : null
  const mostraSaldo = f.item && tipo !== "entrada"
  const ajudaSaldo = mostraSaldo
    ? saldo ? `Disponível: ${qtd(saldo.quantidade, saldo.unidade)}` : "Este material não tem saldo nesta obra."
    : undefined
  const excede = mostraSaldo && f.quantidade && Number(num(f.quantidade)) > Number(saldo?.quantidade ?? 0)
    ? "A quantidade é maior que o saldo disponível." : undefined

  async function enviar(ev) {
    ev.preventDefault()
    setErro(""); setCampos({}); setEnviando(true)
    try {
      await api(`/empreendimentos/${id}/${ROTAS[tipo]}`, { method: "POST", body: montar(tipo, f) })
      nav(`/obras/${id}`, { state: { aviso: AVISOS[tipo] } })
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
      if (err instanceof ApiError) setCampos(err.campos)
    } finally {
      setEnviando(false)
    }
  }

  const compra = f.tipoEntrada === "compra"
  return (
    <>
      <Link to={`/obras/${id}`} className="voltar"><ArrowLeft aria-hidden /> Saldo</Link>
      <h1>{TITULOS[tipo]}</h1>
      <form onSubmit={enviar} className="form" noValidate>
        {tipo === "entrada" && (
          <Campo rotulo="Tipo de entrada">
            <select value={f.tipoEntrada} onChange={set("tipoEntrada")}>
              <option value="compra">Compra</option>
              <option value="devolucao">Devolução de serviço</option>
            </select>
          </Campo>
        )}
        <ItemPicker value={f.item} onChange={(item) => setF({ ...f, item })} erro={e("item_id") || e("itens")} />
        <Campo rotulo={`Quantidade${f.item ? ` (${f.item.unidade})` : ""}`} erro={e("quantidade") || excede} ajuda={ajudaSaldo}>
          <input inputMode="decimal" value={f.quantidade} onChange={set("quantidade")} placeholder="0" />
        </Campo>

        {tipo === "entrada" && compra && (<>
          <Campo rotulo="Fornecedor" erro={e("fornecedor_id")}>
            <select value={f.fornecedor_id} onChange={set("fornecedor_id")}>
              <option value="">Selecione</option>
              {fornecedores.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Origem da compra" erro={e("origem_compra")}>
            <select value={f.origem_compra} onChange={set("origem_compra")}>
              <option value="obra">Feita pela obra</option>
              <option value="administracao">Feita pela administração</option>
            </select>
          </Campo>
          <Campo rotulo="Nota fiscal" erro={e("nota_fiscal")}><input value={f.nota_fiscal} onChange={set("nota_fiscal")} /></Campo>
          <Campo rotulo="Valor unitário (R$)" erro={e("valor_unitario")}><input inputMode="decimal" value={f.valor_unitario} onChange={set("valor_unitario")} /></Campo>
        </>)}
        {tipo === "entrada" && !compra && (
          <Campo rotulo="Serviço de onde o material voltou" erro={e("servico")}><input value={f.servico} onChange={set("servico")} /></Campo>
        )}

        {tipo === "saida" && (<>
          <Campo rotulo="Destino (serviço ou local)" erro={e("destino")}>
            <input list="destinos" value={f.destino} onChange={set("destino")} />
            <datalist id="destinos">{destinos.map((d) => <option key={d} value={d} />)}</datalist>
          </Campo>
          <Campo rotulo="Retirado por" erro={e("retirado_por")}><input value={f.retirado_por} onChange={set("retirado_por")} /></Campo>
        </>)}

        {tipo === "perda" && (<>
          <Campo rotulo="Motivo" erro={e("motivo")}>
            <select value={f.motivo} onChange={set("motivo")}>{MOTIVOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
          </Campo>
          <Campo rotulo="Descrição" erro={e("descricao")} ajuda={f.motivo === "outro" ? "Obrigatória quando o motivo é outro." : undefined}>
            <textarea rows="3" value={f.descricao} onChange={set("descricao")} />
          </Campo>
        </>)}

        <Campo rotulo="Data" erro={e("data")}><input type="date" max={hoje()} value={f.data} onChange={set("data")} /></Campo>
        {tipo !== "perda" && <Campo rotulo="Observações" erro={e("observacoes")}><textarea rows="2" value={f.observacoes} onChange={set("observacoes")} /></Campo>}

        {erro && <p role="alert" className="erro">{erro}</p>}
        <button className="btn primario" disabled={enviando}>{enviando ? "Salvando…" : TITULOS[tipo]}</button>
      </form>
    </>
  )
}