
import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Plus } from "lucide-react"
import { api, ApiError, lista } from "../lib/api.js"
import { data } from "../lib/format.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"
import EstadoVazio from "../components/EstadoVazio.jsx"

const STATUS = {
  aberto: "Em andamento",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
}

export default function Inventarios() {
  const { id } = useParams()
  const nav = useNavigate()
  const aviso = useLocation().state?.aviso

  const [obra, setObra] = useState(null)
  const [invs, setInvs] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [abrir, setAbrir] = useState(false)
  const [categoria, setCategoria] = useState("")
  const [erro, setErro] = useState("")
  const [erroObra, setErroObra] = useState("")
  const [erroCategorias, setErroCategorias] = useState("")
  const [erroAbrir, setErroAbrir] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [carregandoCategorias, setCarregandoCategorias] =
    useState(true)

  useEffect(() => {
    let vigente = true

    setObra(null)
    setInvs(null)
    setCategorias([])
    setAbrir(false)
    setCategoria("")
    setErro("")
    setErroObra("")
    setErroCategorias("")
    setErroAbrir("")
    setCarregandoCategorias(true)

    api(`/empreendimentos/${id}`)
      .then((r) => {
        if (vigente) setObra(r)
      })
      .catch((e) => {
        if (vigente) {
          setErroObra(
            e.message ||
              "Não foi possível consultar a situação da obra."
          )
        }
      })

    api(`/empreendimentos/${id}/inventarios`)
      .then((r) => {
        if (vigente) setInvs(lista(r))
      })
      .catch((e) => {
        if (vigente) setErro(e.message)
      })

    api("/categorias", {
      params: { ativo: "true" },
    })
      .then((r) => {
        if (vigente) setCategorias(lista(r))
      })
      .catch(() => {
        if (vigente) {
          setErroCategorias(
            "Não foi possível carregar as categorias."
          )
        }
      })
      .finally(() => {
        if (vigente) {
          setCarregandoCategorias(false)
        }
      })

    return () => {
      vigente = false
    }
  }, [id])

  const obraAtiva = obra?.status === "em_andamento"

  const obraEncerrada =
    obra !== null && !obraAtiva

  const podeAbrir =
    obraAtiva &&
    !carregandoCategorias &&
    !erroCategorias &&
    !erroObra

  function novoInventario() {
    if (!podeAbrir) return

    setCategoria("")
    setErroAbrir("")
    setAbrir(true)
  }

  async function abrirInventario(ev) {
    ev.preventDefault()

    if (enviando) return

    if (!podeAbrir) {
      setErroAbrir(
        "Não é possível abrir um inventário nesta obra."
      )
      return
    }

    setErroAbrir("")
    setEnviando(true)

    try {
      // Confere novamente a situação da obra.
      const atual = await api(`/empreendimentos/${id}`)

      setObra(atual)

      if (atual.status !== "em_andamento") {
        setAbrir(false)

        setErroObra(
          "Esta obra foi encerrada e não aceita novos inventários."
        )

        return
      }

      const r = await api(
        `/empreendimentos/${id}/inventarios`,
        {
          method: "POST",
          body: {
            categoria_id: categoria
              ? Number(categoria)
              : null,
          },
        }
      )

      nav(`/obras/${id}/inventarios/${r.inventario.id}`)
    } catch (err) {
      setErroAbrir(
        err instanceof ApiError
          ? err.message
          : "Sem conexão com o servidor."
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Link to={`/obras/${id}`} className="voltar">
        <ArrowLeft aria-hidden /> Saldo
      </Link>

      <div className="cabecalho">
        <h1>Inventários</h1>

        {obraAtiva && (
          <button
            className="btn primario"
            disabled={!podeAbrir}
            onClick={novoInventario}
          >
            <Plus aria-hidden /> Novo inventário
          </button>
        )}
      </div>

      <p className="suave">
        Contagem física do almoxarifado comparada
        com o saldo do sistema.
      </p>

      {obraEncerrada && (
        <p className="suave">
          Este empreendimento está concluído.
          Os inventários anteriores permanecem
          disponíveis para consulta, mas não é
          possível abrir novos inventários.
        </p>
      )}

      {!obra && !erroObra && (
        <p role="status" className="suave">
          Consultando situação da obra…
        </p>
      )}

      {aviso && (
        <p role="status" className="aviso">
          {aviso}
        </p>
      )}

      {erroObra && (
        <p role="alert" className="erro">
          {erroObra}
        </p>
      )}

      {erroCategorias && obraAtiva && (
        <p role="alert" className="erro">
          {erroCategorias}
        </p>
      )}

      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}

      {!invs && !erro && (
        <p>Carregando…</p>
      )}
      
      {invs?.length === 0 && (
        <EstadoVazio
          titulo="Nenhum inventário realizado"
          descricao={
            obraAtiva
              ? "Abra um inventário para comparar o estoque físico com as quantidades registradas no sistema."
              : "Não existem inventários registrados neste empreendimento."
          }
        >
          {podeAbrir && (
            <button
              className="btn primario"
              onClick={novoInventario}
            >
              <Plus aria-hidden /> Novo inventário
            </button>
          )}
        </EstadoVazio>
      )}

      <ul className="saldos">
        {invs?.map((i) => (
          <li key={i.id}>
            <Link
              to={`/obras/${id}/inventarios/${i.id}`}
              className="cartao inv-linha"
            >
              <div>
                <strong>
                  {i.categoria ?? "Todos os materiais"}
                </strong>

                <span className="suave">
                  Aberto em {data(i.aberto_em)} por{" "}
                  {i.aberto_por_nome} · {i.total_itens} itens
                </span>

                {i.status === "finalizado" && (
                  <span className="suave">
                    {i.variacoes_naturais} variações naturais
                    {" · "}
                    {i.diferencas_anormais} diferenças anormais
                  </span>
                )}
              </div>

              <span
                className={`selo ${
                  i.status === "aberto" ? "ok" : ""
                }`}
              >
                {STATUS[i.status] ?? i.status}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <FormDialog
        aberto={abrir && obraAtiva}
        titulo="Novo inventário"
        enviar="Abrir inventário"
        onClose={() => setAbrir(false)}
        onSubmit={abrirInventario}
        enviando={enviando}
        erro={erroAbrir}
      >
        <Campo
          rotulo="Categoria"
          ajuda="Deixe em branco para contar todos os materiais com saldo."
        >
          <select
            value={categoria}
            disabled={enviando}
            onChange={(e) => setCategoria(e.target.value)}
          >
            <option value="">
              Todos os materiais
            </option>

            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </select>
        </Campo>
      </FormDialog>
    </>
  )
}
