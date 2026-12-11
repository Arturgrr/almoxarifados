import { useEffect, useRef, useState } from "react"
import { api, ApiError } from "../lib/api.js"
import { qtd } from "../lib/format.js"

// Confirmação de estorno: exige justificativa (a API recusa sem ela).
export default function EstornoDialog({ mov, obraId, onClose, onFeito }) {
  const ref = useRef(null)
  const [just, setJust] = useState("")
  const [erro, setErro] = useState("")
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    const d = ref.current
    if (mov && !d.open) d.showModal()
    if (!mov && d.open) d.close()
  }, [mov])

  async function confirmar(ev) {
    ev.preventDefault()
    setErro(""); setEnviando(true)
    try {
      await api(`/empreendimentos/${obraId}/movimentacoes/${mov.id}/estorno`, {
        method: "POST",
        body: { justificativa: just.trim() },
      })
      onFeito()
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Sem conexão com o servidor.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <dialog ref={ref} className="dialogo" onClose={onClose} aria-labelledby="estorno-titulo">
      {mov && (
        <form onSubmit={confirmar} className="form">
          <h2 id="estorno-titulo">Estornar movimentação</h2>
          <p>
            Isto desfaz <strong>{mov.item}</strong> ({qtd(mov.quantidade, mov.unidade)}) e não pode ser revertido.
            O registro original continua no histórico.
          </p>
          <label className="campo">
            <span>Justificativa</span>
            <textarea rows="3" value={just} onChange={(e) => setJust(e.target.value)} required />
          </label>
          {erro && <p role="alert" className="erro">{erro}</p>}
          <div className="acoes-dialogo">
            <button type="button" className="btn secundario" onClick={onClose}>Cancelar</button>
            <button className="btn perigo" disabled={enviando || !just.trim()}>{enviando ? "Estornando…" : "Confirmar estorno"}</button>
          </div>
        </form>
      )}
    </dialog>
  )
}