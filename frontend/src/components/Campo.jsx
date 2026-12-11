export default function Campo({ rotulo, erro, ajuda, children }) {
  return (
    <label className="campo">
      <span>{rotulo}</span>
      {children}
      {ajuda && !erro && <small className="suave">{ajuda}</small>}
      {erro && <small role="alert" className="erro">{erro}</small>}
    </label>
  )
}