
import { useEffect, useRef } from "react"
import { TriangleAlert } from "lucide-react"

export default function ConfirmacaoDialog({
  aberto,
  titulo = "Confirmar ação",
  descricao,
  textoConfirmar = "Confirmar",
  perigo = true,
  enviando = false,
  onClose,
  onConfirmar,
}) {
  const ref = useRef(null)
  const cancelarRef = useRef(null)

  useEffect(() => {
    const dialog = ref.current

    if (aberto && !dialog.open) {
      dialog.showModal()
      cancelarRef.current?.focus()
    }

    if (!aberto && dialog.open) {
      dialog.close()
    }
  }, [aberto])

  return (
    <dialog
      ref={ref}
      className="dialogo confirmacao-dialogo"
      aria-labelledby="confirmacao-titulo"
      aria-describedby="confirmacao-descricao"
      onCancel={(e) => {
        e.preventDefault()

        if (!enviando) onClose()
      }}
    >
      <div className="confirmacao-conteudo">
        <div
          className={`confirmacao-icone ${
            perigo ? "perigo" : "neutro"
          }`}
        >
          <TriangleAlert aria-hidden="true" />
        </div>

        <h2 id="confirmacao-titulo">
          {titulo}
        </h2>

        <p id="confirmacao-descricao">
          {descricao}
        </p>

        <div className="acoes-dialogo">
          <button
            ref={cancelarRef}
            type="button"
            className="btn secundario"
            disabled={enviando}
            onClick={onClose}
          >
            Cancelar
          </button>

          <button
            type="button"
            className={`btn ${
              perigo ? "perigo" : "primario"
            }`}
            disabled={enviando}
            onClick={onConfirmar}
          >
            {enviando
              ? "Aguarde…"
              : textoConfirmar}
          </button>
        </div>
      </div>
    </dialog>
  )
}
