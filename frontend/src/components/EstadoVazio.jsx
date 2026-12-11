
import { PackageOpen } from "lucide-react"

export default function EstadoVazio({
  titulo,
  descricao,
  icone: Icone = PackageOpen,
  children,
}) {
  return (
    <div className="vazio estado-vazio">
      <div className="estado-vazio-icone">
        <Icone aria-hidden="true" />
      </div>

      <strong className="estado-vazio-titulo">
        {titulo}
      </strong>

      {descricao && (
        <p className="estado-vazio-descricao">
          {descricao}
        </p>
      )}

      {children && (
        <div className="estado-vazio-acoes">
          {children}
        </div>
      )}
    </div>
  )
}
