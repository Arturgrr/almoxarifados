import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { qtd } from "../lib/format.js"
import ItemPicker from "../components/ItemPicker.jsx"

// Mostra em quais obras existe saldo de um material (evita comprar o que já existe em outra obra).
export default function Consulta() {
  const [item, setItem] = useState(null)
  const [res, setRes] = useState(null)
  const [erro, setErro] = useState("")

  useEffect(() => {
    setRes(null); setErro("")
    if (!item) return
    api(`/itens/${item.id}/saldos`).then(setRes).catch((e) => setErro(e.message))
  }, [item])

  const saldos = lista(res?.saldos)
  const un = res?.item?.unidade ?? item?.unidade

  return (
    <>
      <Link to="/painel" className="voltar"><ArrowLeft aria-hidden /> Painel</Link>
      <h1>Consultar material nas obras</h1>
      <p className="suave">Veja onde um material está em estoque antes de comprar.</p>
      <div className="form consulta-busca"><ItemPicker value={item} onChange={setItem} /></div>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {item && !res && !erro && <p>Carregando…</p>}
      {res && saldos.length === 0 && <p>Este material não tem saldo em nenhuma obra.</p>}
      <ul className="saldos consulta">
        {saldos.map((s) => (
          <li key={s.empreendimento_id} className="cartao saldo">
            <Link to={`/obras/${s.empreendimento_id}`}><strong>{s.empreendimento}</strong></Link>
            <strong>{qtd(s.quantidade, un)}</strong>
          </li>
        ))}
      </ul>
    </>
  )
}