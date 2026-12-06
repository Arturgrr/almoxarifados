import { useEffect, useRef } from "react"

// Janela de formulário reaproveitável (cadastro e edição).
export default function FormDialog({ aberto, titulo, onClose, onSubmit, enviando, erro, enviar = "Salvar", children }) {
  const ref = useRef(null)

  useEffect(() => {
    const d = ref.current
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])

  return (
    <dialog ref={ref} className="dialogo" onClose={onClose} aria-labelledby="dlg-titulo">
      {aberto && (
        <form onSubmit={onSubmit} className="form" noValidate>
          <h2 id="dlg-titulo">{titulo}</h2>
          {children}
          {erro && <p role="alert" className="erro">{erro}</p>}
          <div className="acoes-dialogo">
            <button type="button" className="btn secundario" onClick={onClose}>Cancelar</button>
            <button className="btn primario" disabled={enviando}>{enviando ? "Aguarde…" : enviar}</button>
          </div>
        </form>
      )}
    </dialog>
  )
}