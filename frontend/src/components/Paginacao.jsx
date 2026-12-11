export default function Paginacao({ pagina, total, porPagina, onChange }) {
  const paginas = Math.max(1, Math.ceil(total / porPagina))
  if (paginas <= 1) return null
  return (
    <nav className="paginacao" aria-label="Paginação">
      <button className="btn secundario" disabled={pagina <= 1} onClick={() => onChange(pagina - 1)}>Anterior</button>
      <span>Página {pagina} de {paginas}</span>
      <button className="btn secundario" disabled={pagina >= paginas} onClick={() => onChange(pagina + 1)}>Próxima</button>
    </nav>
  )
}