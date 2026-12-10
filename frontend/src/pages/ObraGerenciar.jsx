import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, TriangleAlert } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"
import ObraDialog from "../components/ObraDialog.jsx"
import ConfirmacaoDialog from "../components/ConfirmacaoDialog.jsx"

function EncerrarDialog({
  obra,
  aberto,
  onClose,
  onEncerrado,
}) {
  const ref = useRef(null)

  const [saldos, setSaldos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [confirmado, setConfirmado] = useState(false)
  const [erro, setErro] = useState("")
  const [erroCarga, setErroCarga] = useState("")
  const [revisao, setRevisao] = useState(0)

  useEffect(() => {
    const dialog = ref.current

    if (aberto && !dialog.open) {
      dialog.showModal()
    }

    if (!aberto && dialog.open) {
      dialog.close()
    }
  }, [aberto])

  // Consulta o estoque sempre que a janela é aberta.
  useEffect(() => {
    if (!aberto || !obra?.id) return

    let vigente = true

    setSaldos([])
    setConfirmado(false)
    setCarregando(true)
    setErro("")
    setErroCarga("")

    api(`/empreendimentos/${obra.id}/saldos`)
      .then((r) => {
        if (!vigente) return

        const restantes = lista(r)
          .filter((i) => Number(i.quantidade) > 0)
          .sort((a, b) =>
            a.nome.localeCompare(b.nome, "pt-BR")
          )

        setSaldos(restantes)
      })
      .catch((e) => {
        if (vigente) {
          setErroCarga(
            e.message ||
              "Não foi possível consultar o estoque restante."
          )
        }
      })
      .finally(() => {
        if (vigente) {
          setCarregando(false)
        }
      })

    return () => {
      vigente = false
    }
  }, [aberto, obra?.id, revisao])

  async function encerrar(e) {
    e.preventDefault()

    if (
      !confirmado ||
      carregando ||
      enviando ||
      erroCarga
    ) {
      return
    }

    setErro("")
    setEnviando(true)

    try {
      await api(
        `/empreendimentos/${obra.id}/encerrar`,
        { method: "POST" }
      )

      onEncerrado()
    } catch (e) {
      setErro(
        e.message ||
          "Não foi possível encerrar o empreendimento."
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby="encerrar-titulo"
      onClose={onClose}
      onCancel={(e) => {
        if (enviando) {
          e.preventDefault()
        }
      }}
    >
      {aberto && (
        <form
          className="form"
          onSubmit={encerrar}
        >
          <h2 id="encerrar-titulo">
            Encerrar empreendimento
          </h2>

          <p>
            Você está prestes a encerrar{" "}
            <strong>{obra?.nome}</strong>.
          </p>

          {carregando && (
            <p role="status">
              Consultando estoque restante…
            </p>
          )}

          {erroCarga && (
            <>
              <p role="alert" className="erro">
                {erroCarga}
              </p>

              <button
                type="button"
                className="btn secundario"
                onClick={() =>
                  setRevisao((anterior) => anterior + 1)
                }
              >
                Tentar novamente
              </button>
            </>
          )}

          {!carregando && !erroCarga && (
            <>
              {saldos.length > 0 ? (
                <>
                  <div className="encerrar-alerta">
                    <TriangleAlert aria-hidden />

                    <div>
                      <strong>
                        {saldos.length === 1
                          ? "Existe 1 item com saldo restante."
                          : `Existem ${saldos.length} itens com saldo restante.`}
                      </strong>

                      <p>
                        Recomenda-se transferir as sobras
                        para outro empreendimento antes
                        do encerramento.
                      </p>
                    </div>
                  </div>

                  <ul
                    className="encerrar-saldos"
                    aria-label="Estoque restante"
                  >
                    {saldos.map((i) => (
                      <li
                        key={i.item_id}
                        className="encerrar-item"
                      >
                        <div>
                          <strong>{i.nome}</strong>

                          <span className="suave">
                            {i.categoria}
                          </span>
                        </div>

                        <strong className="encerrar-qtd">
                          {qtd(i.quantidade, i.unidade)}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p role="status" className="aviso">
                  Não existem materiais ou equipamentos
                  com saldo restante nesta obra.
                </p>
              )}

              <p className="suave">
                Após o encerramento, o empreendimento
                ficará disponível somente para consulta
                e não aceitará novas movimentações.
                O administrador poderá reabri-lo
                posteriormente.
              </p>

              <label className="check">
                <input
                  type="checkbox"
                  checked={confirmado}
                  disabled={enviando}
                  onChange={(e) =>
                    setConfirmado(e.target.checked)
                  }
                />

                <span>
                  Estou ciente da situação do estoque
                  e desejo encerrar esta obra.
                </span>
              </label>
            </>
          )}

          {erro && (
            <p role="alert" className="erro">
              {erro}
            </p>
          )}

          <div className="acoes-dialogo">
            <button
              type="button"
              className="btn secundario"
              disabled={enviando}
              onClick={onClose}
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="btn perigo"
              disabled={
                !confirmado ||
                carregando ||
                enviando ||
                Boolean(erroCarga)
              }
            >
              {enviando
                ? "Encerrando…"
                : "Encerrar obra"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}

export default function ObraGerenciar() {
  const { id } = useParams()

  const [obra, setObra] = useState(null)
  const [equipe, setEquipe] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [novoMembro, setNovoMembro] = useState("")
  const [edit, setEdit] = useState(undefined)

  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")
  const [erroUsuarios, setErroUsuarios] = useState("")

  const [carregandoUsuarios, setCarregandoUsuarios] =
    useState(true)

  const [ocupado, setOcupado] = useState(false)
  const [confirmacao, setConfirmacao] = useState(null)
  const [encerrarAberto, setEncerrarAberto] =
    useState(false)

  const carregar = useCallback(async () => {
    try {
      const [o, e] = await Promise.all([
        api(`/empreendimentos/${id}`),
        api(`/empreendimentos/${id}/equipe`),
      ])

      setObra(o)
      setEquipe(lista(e))
    } catch (e) {
      setErro(e.message)
    }
  }, [id])

  useEffect(() => {
    let vigente = true

    setObra(null)
    setEquipe([])
    setUsuarios([])
    setNovoMembro("")
    setErro("")
    setAviso("")
    setEncerrarAberto(false)
    setConfirmacao(null)
    setErroUsuarios("")
    setCarregandoUsuarios(true)

    carregar()

    api("/usuarios", {
      params: {
        perfil: "obra",
        ativo: "true",
        por_pagina: 100,
      },
    })
      .then((r) => {
        if (vigente) {
          setUsuarios(lista(r))
        }
      })
      .catch((e) => {
        if (vigente) {
          setErroUsuarios(
            e.message ||
              "Não foi possível carregar os usuários disponíveis."
          )
        }
      })
      .finally(() => {
        if (vigente) {
          setCarregandoUsuarios(false)
        }
      })

    return () => {
      vigente = false
    }
  }, [carregar])

  async function rodar(req, msg) {
    if (ocupado) return false

    setErro("")
    setAviso("")
    setOcupado(true)

    try {
      await req()
      setAviso(msg)
      await carregar()

      return true
    } catch (e) {
      setErro(e.message)

      return false
    } finally {
      setOcupado(false)
    }
  }

  async function adicionarMembro(e) {
    e.preventDefault()

    if (!novoMembro || ocupado) return

    const sucesso = await rodar(
      () =>
        api(`/empreendimentos/${id}/equipe`, {
          method: "POST",
          body: {
            usuario_id: Number(novoMembro),
          },
        }),
      "Membro adicionado."
    )

    if (sucesso) {
      setNovoMembro("")
    }
  }

  function removerMembro(m) {
    if (ocupado) return
    setConfirmacao({ tipo: "remover", membro: m })
  }

  function reabrirObra() {
    if (ocupado || !obra || obra.status === "em_andamento") return
    setConfirmacao({ tipo: "reabrir", nome: obra.nome })
  }

  async function confirmarAcao() {
    if (!confirmacao || ocupado) return

    try {
      if (confirmacao.tipo === "remover") {
        await rodar(
          () => api(`/empreendimentos/${id}/equipe/${confirmacao.membro.id}`, {
            method: "DELETE",
          }),
          "Membro removido."
        )
      } else if (confirmacao.tipo === "reabrir") {
        await rodar(
          () => api(`/empreendimentos/${id}/reabrir`, {
            method: "POST",
          }),
          "Obra reaberta."
        )
      }
    } finally {
      setConfirmacao(null)
    }
  }

  const encerrada =
    obra?.status !== "em_andamento"

  const disponiveis = usuarios.filter(
    (u) => !equipe.some((m) => m.id === u.id)
  )

  return (
    <>
      <Link to="/" className="voltar">
        <ArrowLeft aria-hidden /> Obras
      </Link>

      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}

      {!obra && !erro && <p>Carregando…</p>}

      {obra && (
        <>
          <div className="cabecalho">
            <h1>{obra.nome}</h1>

            <span
              className={`selo ${encerrada ? "" : "ok"}`}
            >
              {encerrada
                ? "Concluída"
                : "Em andamento"}
            </span>
          </div>

          <p className="suave">
            {[obra.cidade, obra.endereco]
              .filter(Boolean)
              .join(" · ") || "Sem endereço"}

            {" · Início: "}

            {data(obra.data_inicio)}
          </p>

          {aviso && (
            <p role="status" className="aviso">
              {aviso}
            </p>
          )}

          {encerrada && (
            <p className="suave">
              Este empreendimento está concluído.
              O estoque e o histórico permanecem
              disponíveis para consulta.
            </p>
          )}

          <div className="acoes">
            <button
              className="btn secundario"
              disabled={ocupado}
              onClick={() => setEdit(obra)}
            >
              Editar dados
            </button>

            {encerrada ? (
              <button
                className="btn primario"
                disabled={ocupado}
                onClick={reabrirObra}
              >
                Reabrir obra
              </button>
            ) : (
              <button
                className="btn perigo"
                disabled={ocupado}
                onClick={() => {
                  setErro("")
                  setAviso("")
                  setEncerrarAberto(true)
                }}
              >
                Encerrar obra
              </button>
            )}

            <Link
              className="btn secundario"
              to={`/obras/${id}`}
            >
              Ver saldo
            </Link>
          </div>

          <h2>Equipe</h2>

          {equipe.length === 0 && (
            <p className="suave">
              Ninguém associado a esta obra ainda.
            </p>
          )}

          <ul className="saldos">
            {equipe.map((m) => (
              <li
                key={m.id}
                className="cartao saldo"
              >
                <div>
                  <strong>
                    {m.nome}{" "}

                    {!m.ativo && (
                      <span className="selo">
                        Inativo
                      </span>
                    )}
                  </strong>

                  <span className="suave">
                    {m.email}
                  </span>
                </div>

                <button
                  className="btn-link"
                  disabled={ocupado}
                  onClick={() => removerMembro(m)}
                >
                  Remover
                </button>
              </li>
            ))}
          </ul>

          {erroUsuarios && (
            <p role="alert" className="erro">
              {erroUsuarios}
            </p>
          )}

          <form
            className="form adicionar"
            onSubmit={adicionarMembro}
          >
            <label className="campo">
              <span>Adicionar à equipe</span>

              <select
                value={novoMembro}
                disabled={
                  ocupado ||
                  carregandoUsuarios ||
                  Boolean(erroUsuarios)
                }
                onChange={(e) =>
                  setNovoMembro(e.target.value)
                }
              >
                <option value="">
                  {carregandoUsuarios
                    ? "Carregando usuários…"
                    : erroUsuarios
                      ? "Erro ao carregar usuários"
                      : disponiveis.length
                        ? "Selecione um usuário de obra"
                        : "Nenhum usuário de obra disponível"}
                </option>

                {disponiveis.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </label>

            <button
              className="btn primario"
              disabled={
                !novoMembro ||
                ocupado ||
                carregandoUsuarios ||
                Boolean(erroUsuarios)
              }
            >
              Adicionar
            </button>
          </form>
        </>
      )}

      <ConfirmacaoDialog
        aberto={confirmacao !== null}
        titulo={confirmacao?.tipo === "reabrir" ? "Reabrir obra?" : "Remover membro?"}
        descricao={
          confirmacao?.tipo === "reabrir"
            ? `Deseja reabrir "${confirmacao.nome}"?\n\n` +
              "O empreendimento voltará a aceitar movimentações."
            : `Remover "${confirmacao?.membro?.nome ?? ""}" da equipe?\n\n` +
              "O usuário perderá o acesso a esta obra, " +
              "mas suas movimentações continuarão no histórico."
        }
        textoConfirmar={confirmacao?.tipo === "reabrir" ? "Reabrir obra" : "Remover membro"}
        perigo={confirmacao?.tipo !== "reabrir"}
        enviando={ocupado}
        onClose={() => setConfirmacao(null)}
        onConfirmar={confirmarAcao}
      />

      <ObraDialog
        key={
          edit === undefined
            ? "fechado"
            : "editar"
        }
        obra={edit}
        responsaveis={usuarios}
        onClose={() => setEdit(undefined)}
        onSalvo={(msg) => {
          setEdit(undefined)
          setAviso(msg)
          carregar()
        }}
      />

      <EncerrarDialog
        key={`${id}-${encerrarAberto}`}
        obra={obra}
        aberto={encerrarAberto}
        onClose={() => setEncerrarAberto(false)}
        onEncerrado={() => {
          setEncerrarAberto(false)
          setAviso("Obra encerrada.")
          carregar()
        }}
      />
    </>
  )
}
