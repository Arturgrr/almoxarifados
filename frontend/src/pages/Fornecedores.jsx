import { useCallback, useEffect, useState } from "react"
import { Plus, Search } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, ApiError, lista } from "../lib/api.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"
import Paginacao from "../components/Paginacao.jsx"
import EstadoVazio from "../components/EstadoVazio.jsx"
import ConfirmacaoDialog from "../components/ConfirmacaoDialog.jsx"

const POR = 20

const CAMPOS = [
  ["nome", "Razão social ou nome"],
  ["nome_fantasia", "Nome fantasia"],
  ["documento", "CNPJ ou CPF"],
  ["telefone", "Telefone"],
  ["email", "E-mail"],
  ["cidade", "Cidade"],
]

function FornecedorDialog({ forn, onClose, onSalvo }) {
  const [f, setF] = useState(() =>
    Object.fromEntries(
      [...CAMPOS.map(([k]) => k), "observacoes"].map(
        (k) => [k, forn?.[k] ?? ""]
      )
    )
  )

  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  const set = (k) => (e) => {
    const valor = e.target.value

    setF((anterior) => ({
      ...anterior,
      [k]: valor,
    }))

    setCampos((anterior) => ({
      ...anterior,
      [k]: undefined,
    }))
  }

  async function enviar(ev) {
    ev.preventDefault()

    if (enviando) return

    setErro("")
    setCampos({})
    setEnviando(true)

    try {
      const body = Object.fromEntries(
        Object.entries(f).map(([k, v]) => [
          k,
          v.trim() || null,
        ])
      )

      body.nome = f.nome.trim()

      await api(
        forn ? `/fornecedores/${forn.id}` : "/fornecedores",
        {
          method: forn ? "PUT" : "POST",
          body,
        }
      )

      onSalvo(
        forn
          ? "Fornecedor atualizado."
          : "Fornecedor cadastrado."
      )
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
      setEnviando(false)
    }
  }

  return (
    <FormDialog
      aberto={forn !== undefined}
      titulo={
        forn
          ? "Editar fornecedor"
          : "Novo fornecedor"
      }
      onClose={onClose}
      onSubmit={enviar}
      enviando={enviando}
      erro={erro}
    >
      {CAMPOS.map(([k, r]) => (
        <Campo
          key={k}
          rotulo={r}
          erro={campos[k]}
        >
          <input
            type={k === "email" ? "email" : "text"}
            value={f[k]}
            onChange={set(k)}
          />
        </Campo>
      ))}

      <Campo
        rotulo="Observações"
        erro={campos.observacoes}
      >
        <textarea
          rows="2"
          value={f.observacoes}
          onChange={set("observacoes")}
        />
      </Campo>
    </FormDialog>
  )
}

export default function Fornecedores() {
  const { ehAdmin } = useAuth()

  const [busca, setBusca] = useState("")
  const [ativo, setAtivo] = useState("true")
  const [pagina, setPagina] = useState(1)
  const [res, setRes] = useState(null)
  const [edit, setEdit] = useState(undefined)

  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")
  const [alterando, setAlterando] = useState(null)
  const [confirmacao, setConfirmacao] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [revisao, setRevisao] = useState(0)

  const carregar = useCallback(() => {
    setRevisao((anterior) => anterior + 1)
  }, [])

  useEffect(() => {
    let vigente = true

    setErro("")
    setCarregando(true)

    const t = setTimeout(() => {
      api("/fornecedores", {
        params: {
          busca: busca.trim(),
          ativo,
          pagina,
          por_pagina: POR,
        },
      })
        .then((resultado) => {
          if (vigente) {
            setRes(resultado)
          }
        })
        .catch((e) => {
          if (vigente) {
            setErro(e.message)
            setRes(null)
          }
        })
        .finally(() => {
          if (vigente) {
            setCarregando(false)
          }
        })
    }, 250)

    return () => {
      vigente = false
      clearTimeout(t)
    }
  }, [busca, ativo, pagina, revisao])

  
function solicitarAlternancia(x) {
  if (!ehAdmin || alterando !== null) return

  if (x.ativo) {
    setConfirmacao(x)
  } else {
    alternar(x)
  }
}

async function alternar(x) {
  if (!ehAdmin || alterando !== null) return

  setErro("")
  setAviso("")
  setAlterando(x.id)

  try {
    await api(
      `/fornecedores/${x.id}/${
        x.ativo ? "desativar" : "reativar"
      }`,
      {
        method: "POST",
      }
    )

    setAviso(
      x.ativo
        ? "Fornecedor desativado."
        : "Fornecedor reativado."
    )

    setPagina(1)
    carregar()
  } catch (e) {
    setErro(e.message)
  } finally {
    setAlterando(null)
    setConfirmacao(null)
  }
}


  const lista_ = lista(res)
  const total = res?.total ?? lista_.length

  const temFiltros = Boolean(
    busca || ativo !== "true"
  )

function limparFiltros() {
  setBusca("")
  setAtivo("true")
  setPagina(1)
}

  return (
    <>
      <div className="cabecalho">
        <h1>Fornecedores</h1>

        <button
          className="btn primario"
          onClick={() => setEdit(null)}
        >
          <Plus aria-hidden /> Novo fornecedor
        </button>
      </div>

      {aviso && (
        <p role="status" className="aviso">
          {aviso}
        </p>
      )}

      <div className="filtros">
        <label className="busca">
          <Search aria-hidden />

          <span className="so-leitor">
            Buscar fornecedor
          </span>

          <input
            type="search"
            placeholder="Nome ou documento"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value)
              setPagina(1)
            }}
          />
        </label>

        <label className="campo">
          <span>Situação</span>

          <select
            value={ativo}
            onChange={(e) => {
              setAtivo(e.target.value)
              setPagina(1)
            }}
          >
            <option value="true">Ativos</option>
            <option value="false">Inativos</option>
            <option value="">Todos</option>
          </select>
        </label>
      </div>

      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}

      {carregando && (
        <p role="status">Carregando…</p>
      )}

      {!carregando && res && (
        <p className="suave" role="status">
          {total === 1
            ? "1 fornecedor encontrado."
            : `${total} fornecedores encontrados.`}
        </p>
      )}

      
      {!carregando && res && lista_.length === 0 && (
        <EstadoVazio
          icone={temFiltros ? Search : undefined}
          titulo={
            temFiltros
              ? "Nenhum resultado encontrado"
              : "Nenhum fornecedor ativo"
          }
          descricao={
            temFiltros
              ? "Nenhum fornecedor corresponde à pesquisa realizada. Experimente alterar os filtros."
              : "Cadastre um fornecedor ou consulte os fornecedores inativos pelo filtro de situação."
          }
        >
          {temFiltros ? (
            <button
              className="btn secundario"
              onClick={limparFiltros}
            >
              Limpar filtros
            </button>
          ) : (
            <button
              className="btn primario"
              onClick={() => setEdit(null)}
            >
              <Plus aria-hidden /> Novo fornecedor
            </button>
          )}
        </EstadoVazio>
      )}

      {!carregando && (
        <ul className="saldos">
          {lista_.map((x) => (
            <li
              key={x.id}
              className="cartao saldo"
            >
              <div>
                <strong>
                  {x.nome}{" "}

                  {!x.ativo && (
                    <span className="selo">
                      Inativo
                    </span>
                  )}
                </strong>

                <span className="suave">
                  {[
                    x.documento,
                    x.cidade,
                    x.telefone,
                  ]
                    .filter(Boolean)
                    .join(" · ") ||
                    "Sem dados de contato"}
                </span>
              </div>

              {ehAdmin && (
                <div className="linha-acoes">
                  <button
                    className="btn-link"
                    disabled={alterando === x.id}
                    onClick={() => setEdit(x)}
                  >
                    Editar
                  </button>

                  <button
                    className="btn-link"
                    disabled={alterando !== null}
                    onClick={() => solicitarAlternancia(x)}
                  >
                    {alterando === x.id
                      ? "Aguarde…"
                      : x.ativo
                        ? "Desativar"
                        : "Reativar"}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {!carregando && res && (
        <Paginacao
          pagina={pagina}
          total={total}
          porPagina={POR}
          onChange={setPagina}
        />
      )}

    <ConfirmacaoDialog
      aberto={confirmacao !== null}
      titulo="Desativar fornecedor?"
      descricao={
        `Deseja desativar o fornecedor "${confirmacao?.nome ?? ""}"?\n\n` +
        "Ele não estará disponível para novas compras, " +
        "mas seus registros anteriores serão preservados."
      }
      textoConfirmar="Desativar"
      enviando={alterando !== null}
      onClose={() => setConfirmacao(null)}
      onConfirmar={() => {
        if (confirmacao) alternar(confirmacao)
      }}
    />

      <FornecedorDialog
        key={
          edit === undefined
            ? "fechado"
            : edit?.id ?? "novo"
        }
        forn={edit}
        onClose={() => setEdit(undefined)}
        onSalvo={(msg) => {
          setEdit(undefined)
          setAviso(msg)
          carregar()
        }}
      />
    </>
  )
}
