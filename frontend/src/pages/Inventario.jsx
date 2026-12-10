import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import {
  ArrowLeft,
  CircleCheck,
  TriangleAlert,
} from "lucide-react"
import { api, ApiError } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"
import EstadoVazio from "../components/EstadoVazio.jsx"
import ConfirmacaoDialog from "../components/ConfirmacaoDialog.jsx"

const MOTIVOS = [
  ["quebra", "Quebra"],
  ["vencimento", "Vencimento"],
  ["intemperie", "Intempérie"],
  ["extravio", "Extravio"],
  ["variacao_medida", "Variação de medida"],
  ["outro", "Outro"],
]

const CLASSE = {
  sem_diferenca: "Sem diferença",
  variacao_natural: "Variação natural",
  anormal: "Diferença anormal",
}

const STATUS = {
  aberto: "Em andamento",
  finalizado: "Finalizado",
  cancelado: "Cancelado",
}

const num = (s) => s.trim().replace(",", ".")

const sinal = (v) => (Number(v) > 0 ? "+" : "")

export default function Inventario() {
  const { id, invId } = useParams()
  const nav = useNavigate()

  const base = `/empreendimentos/${id}/inventarios/${invId}`

  const [obra, setObra] = useState(null)
  const [res, setRes] = useState(null)
  const [cont, setCont] = useState({})
  const [just, setJust] = useState({})
  const [campos, setCampos] = useState({})
  const [erro, setErro] = useState("")
  const [erroObra, setErroObra] = useState("")
  const [aviso, setAviso] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false)

  const aplicar = useCallback((r) => {
    setRes(r)

    setCont(
      Object.fromEntries(
        r.itens.map((i) => [
          i.item_id,
          i.quantidade_contada == null
            ? ""
            : String(i.quantidade_contada),
        ])
      )
    )
  }, [])

  useEffect(() => {
    let vigente = true

    setConfirmarCancelamento(false)
    setObra(null)
    setRes(null)
    setCont({})
    setJust({})
    setCampos({})
    setErro("")
    setErroObra("")
    setAviso("")

    api(base)
      .then((r) => {
        if (vigente) aplicar(r)
      })
      .catch((e) => {
        if (vigente) setErro(e.message)
      })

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

    return () => {
      vigente = false
    }
  }, [base, id, aplicar])

  const inv = res?.inventario

  const aberto = inv?.status === "aberto"

  const obraAtiva = obra?.status === "em_andamento"

  const obraEncerrada =
    obra !== null && !obraAtiva

  const podeEditar =
    aberto && obraAtiva && !erroObra

  const semItens = res?.itens?.length === 0

  const salvarContagem = () =>
    api(`${base}/contagem`, {
      method: "PUT",
      body: {
        itens: res.itens.map((i) => ({
          item_id: i.item_id,
          quantidade_contada: cont[i.item_id]?.trim()
            ? num(cont[i.item_id])
            : null,
        })),
      },
    }).then(aplicar)

  async function executar(fn, msg) {
    if (!podeEditar || ocupado) return

    setErro("")
    setCampos({})
    setAviso("")
    setOcupado(true)

    try {
      // Evita alterações caso a obra tenha sido
      // encerrada enquanto a página estava aberta.
      const atual = await api(`/empreendimentos/${id}`)

      setObra(atual)

      if (atual.status !== "em_andamento") {
        setErro(
          "Este empreendimento está concluído. " +
          "Não é possível alterar o inventário."
        )

        return
      }

      await fn()

      if (msg) setAviso(msg)
    } catch (err) {
      setErro(
        err instanceof ApiError
          ? err.message
          : "Sem conexão com o servidor."
      )

      if (err instanceof ApiError) {
        setCampos(err.campos ?? {})
      }
    } finally {
      setOcupado(false)
    }
  }

  const finalizar = () => {
    if (!podeEditar || ocupado || semItens) return

    executar(async () => {
      await salvarContagem()

      const justificativas = Object.entries(just)
        .filter(([, j]) => j.motivo)
        .map(([k, j]) => ({
          item_id: Number(k),
          motivo: j.motivo,
          descricao: j.descricao?.trim() || null,
        }))

      await api(`${base}/finalizar`, {
        method: "POST",
        body: { justificativas },
      })

      nav(`/obras/${id}/inventarios`, {
        state: {
          aviso:
            "Inventário finalizado. Os ajustes entraram no histórico.",
        },
      })
    })
  }

  const cancelar = async () => {
    if (!podeEditar || ocupado) return

    try {
      await executar(async () => {
        await api(`${base}/cancelar`, {
          method: "POST",
        })

        nav(`/obras/${id}/inventarios`, {
          state: {
            aviso: "Inventário cancelado.",
          },
        })
      })
    } finally {
      setConfirmarCancelamento(false)
    }
  }

  const setJ = (k, campo, v) => {
    setJust((anterior) => ({
      ...anterior,
      [k]: {
        ...anterior[k],
        [campo]: v,
      },
    }))
  }

  if (!res) {
    return (
      <>
        <Link
          to={`/obras/${id}/inventarios`}
          className="voltar"
        >
          <ArrowLeft aria-hidden /> Inventários
        </Link>

        {erro ? (
          <p role="alert" className="erro">
            {erro}
          </p>
        ) : (
          <p>Carregando…</p>
        )}
      </>
    )
  }

  return (
    <>
      <Link
        to={`/obras/${id}/inventarios`}
        className="voltar"
      >
        <ArrowLeft aria-hidden /> Inventários
      </Link>

      <div className="cabecalho">
        <h1>
          Inventário{" "}
          {inv.categoria_id
            ? "por categoria"
            : "geral"}
        </h1>

        <span className={`selo ${aberto ? "ok" : ""}`}>
          {STATUS[inv.status] ?? inv.status}
        </span>
      </div>

      <p className="suave">
        Aberto em {data(inv.aberto_em)}
      </p>

      {obraEncerrada && (
        <p className="suave">
          Este empreendimento está concluído.
          O inventário está disponível somente
          para consulta.
        </p>
      )}

      {!obra && !erroObra && (
        <p role="status" className="suave">
          Consultando situação da obra…
        </p>
      )}

      {erroObra && (
        <p role="alert" className="erro">
          {erroObra}
        </p>
      )}

      {aviso && (
        <p role="status" className="aviso">
          {aviso}
        </p>
      )}

      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}

      
{podeEditar && !semItens && (
  <p className="suave">
    Informe a quantidade contada de cada
    material e clique em “Salvar contagem”
    para ver as diferenças.
  </p>
)}

{semItens && (
  <EstadoVazio
    titulo="Nenhum material para contar"
    descricao={
      podeEditar
        ? "Este inventário não possui materiais disponíveis para contagem. Cancele-o e selecione uma categoria que possua estoque."
        : "Não existem materiais registrados neste inventário."
    }
  />
)}


      <ul className="saldos">
        {res.itens.map((i) => {
          const classe = i.classificacao

          const erroItem =
            campos[`itens.${i.item_id}`]

          return (
            <li
              key={i.item_id}
              className={`cartao inv-item ${
                classe === "anormal" ? "anormal" : ""
              }`}
            >
              <div className="inv-cab">
                <div>
                  <strong>{i.item}</strong>

                  <span className="suave">
                    {i.codigo} · Saldo no sistema:{" "}
                    {qtd(
                      i.saldo_registrado ?? i.saldo_atual,
                      i.unidade
                    )}
                  </span>
                </div>

                {podeEditar ? (
                  <label className="campo inv-campo">
                    <span className="so-leitor">
                      Quantidade contada de {i.item}
                    </span>

                    <input
                      inputMode="decimal"
                      placeholder={`Contagem (${i.unidade})`}
                      value={cont[i.item_id] ?? ""}
                      disabled={ocupado}
                      onChange={(e) =>
                        setCont((anterior) => ({
                          ...anterior,
                          [i.item_id]: e.target.value,
                        }))
                      }
                    />
                  </label>
                ) : (
                  <strong>
                    {i.quantidade_contada != null
                      ? qtd(
                          i.quantidade_contada,
                          i.unidade
                        )
                      : "—"}
                  </strong>
                )}
              </div>

              {classe && (
                <p className={`classe classe-${classe}`}>
                  {classe === "anormal" ? (
                    <TriangleAlert aria-hidden />
                  ) : (
                    <CircleCheck aria-hidden />
                  )}

                  {CLASSE[classe] ?? classe}

                  {classe !== "sem_diferenca" &&
                    i.diferenca != null && (
                      <>
                        {" · "}
                        {sinal(i.diferenca)}
                        {qtd(i.diferenca, i.unidade)}

                        {i.percentual != null && (
                          <>
                            {" ("}
                            {sinal(i.percentual)}
                            {Number(
                              i.percentual
                            ).toLocaleString("pt-BR")}
                            %)
                          </>
                        )}
                      </>
                    )}
                </p>
              )}

              {podeEditar && classe === "anormal" && (
                <div className="justificativa">
                  <label className="campo">
                    <span>Motivo da diferença</span>

                    <select
                      value={just[i.item_id]?.motivo ?? ""}
                      disabled={ocupado}
                      onChange={(e) =>
                        setJ(
                          i.item_id,
                          "motivo",
                          e.target.value
                        )
                      }
                    >
                      <option value="">
                        Selecione
                      </option>

                      {MOTIVOS.map(([v, t]) => (
                        <option key={v} value={v}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="campo">
                    <span>
                      Descrição
                      {just[i.item_id]?.motivo === "outro"
                        ? " (obrigatória)"
                        : ""}
                    </span>

                    <textarea
                      rows="2"
                      value={
                        just[i.item_id]?.descricao ?? ""
                      }
                      disabled={ocupado}
                      onChange={(e) =>
                        setJ(
                          i.item_id,
                          "descricao",
                          e.target.value
                        )
                      }
                    />
                  </label>
                </div>
              )}

              {!podeEditar && i.motivo && (
                <p className="suave">
                  Motivo:{" "}
                  {MOTIVOS.find(
                    ([v]) => v === i.motivo
                  )?.[1] ?? i.motivo.replaceAll("_", " ")}

                  {i.descricao
                    ? ` · ${i.descricao}`
                    : ""}
                </p>
              )}

              {erroItem && (
                <p role="alert" className="erro">
                  {erroItem}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      
      {podeEditar && (
        <div className="acoes sem-fixo">
          <button
            className="btn secundario"
            disabled={ocupado || semItens}
            onClick={() =>
              executar(
                salvarContagem,
                "Contagem salva."
              )
            }
          >
            Salvar contagem
          </button>

          <button
            className="btn primario"
            disabled={ocupado || semItens}
            onClick={finalizar}
          >
            Finalizar inventário
          </button>

          <button
            className="btn perigo"
            disabled={ocupado}
            onClick={() => setConfirmarCancelamento(true)}
          >
            Cancelar inventário
          </button>
        </div>
      )}
      <ConfirmacaoDialog
        aberto={confirmarCancelamento && podeEditar}
        titulo="Cancelar inventário?"
        descricao="A contagem será descartada e o saldo não muda."
        textoConfirmar="Cancelar inventário"
        enviando={ocupado}
        onClose={() => setConfirmarCancelamento(false)}
        onConfirmar={cancelar}
      />
    </>
  )
}
