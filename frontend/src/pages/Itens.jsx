
import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { Plus, Search, X } from "lucide-react"
import { useAuth } from "../auth/AuthContext.jsx"
import { api, ApiError, lista } from "../lib/api.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"
import Paginacao from "../components/Paginacao.jsx"
import EstadoVazio from "../components/EstadoVazio.jsx"
import ConfirmacaoDialog from "../components/ConfirmacaoDialog.jsx"

const POR = 20

const UNIDADES = ["kg", "L", "m", "m2", "m3", "un"]

const ou = (s) => (s.trim() ? s.trim() : null)

function ItemDialog({
  item,
  categorias,
  ehAdmin,
  onClose,
  onSalvo,
}) {
  const [f, setF] = useState(() => ({
    nome: item?.nome ?? "",
    tipo: item?.tipo ?? "consumo",
    categoria_id: item?.categoria_id ?? "",
    unidade: item?.unidade ?? "un",
    granel: item?.granel ?? false,
    tolerancia_pct: item?.tolerancia_pct ?? "",
    descricao: item?.descricao ?? "",
  }))

  const [erro, setErro] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  const set = (k) => (e) => {
    const valor =
      e.target.type === "checkbox"
        ? e.target.checked
        : e.target.value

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
      const body = {
        nome: f.nome.trim(),
        tipo: f.tipo,
        categoria_id: Number(f.categoria_id) || 0,
        unidade: f.unidade,
        granel: f.granel,
        descricao: ou(String(f.descricao)),

        tolerancia_pct:
          ehAdmin &&
          f.granel &&
          String(f.tolerancia_pct).trim()
            ? String(f.tolerancia_pct).replace(",", ".")
            : null,
      }

      await api(
        item ? `/itens/${item.id}` : "/itens",
        {
          method: item ? "PUT" : "POST",
          body,
        }
      )

      onSalvo(
        item
          ? "Material atualizado."
          : "Material cadastrado."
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
      aberto={item !== undefined}
      titulo={item ? "Editar material" : "Novo material"}
      onClose={onClose}
      onSubmit={enviar}
      enviando={enviando}
      erro={erro}
    >
      <Campo rotulo="Nome" erro={campos.nome}>
        <input
          value={f.nome}
          onChange={set("nome")}
        />
      </Campo>

      <Campo rotulo="Tipo" erro={campos.tipo}>
        <select
          value={f.tipo}
          onChange={set("tipo")}
        >
          <option value="consumo">
            Consumo (acaba com o uso)
          </option>

          <option value="equipamento">
            Equipamento (volta ao almoxarifado)
          </option>
        </select>
      </Campo>

      <Campo
        rotulo="Categoria"
        erro={campos.categoria_id}
      >
        <select
          value={f.categoria_id}
          onChange={set("categoria_id")}
        >
          <option value="">Selecione</option>

          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </Campo>

      <Campo
        rotulo="Unidade"
        erro={campos.unidade}
        ajuda={
          item
            ? "Não muda depois da primeira movimentação."
            : undefined
        }
      >
        <select
          value={f.unidade}
          onChange={set("unidade")}
        >
          {UNIDADES.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </Campo>

      <label className="check">
        <input
          type="checkbox"
          checked={f.granel}
          onChange={set("granel")}
        />

        Material a granel (areia, brita, etc.)
      </label>

      {ehAdmin && f.granel && (
        <Campo
          rotulo="Tolerância (%)"
          erro={campos.tolerancia_pct}
          ajuda="Variação natural aceita de 0 a 100."
        >
          <input
            inputMode="decimal"
            value={f.tolerancia_pct}
            onChange={set("tolerancia_pct")}
          />
        </Campo>
      )}

      <Campo
        rotulo="Descrição"
        erro={campos.descricao}
      >
        <textarea
          rows="2"
          value={f.descricao}
          onChange={set("descricao")}
        />
      </Campo>
    </FormDialog>
  )
}

export default function Itens() {
  const { ehAdmin } = useAuth()
  const [sp] = useSearchParams()

  const [busca, setBusca] = useState(
    sp.get("busca") ?? ""
  )

  const [ativo, setAtivo] = useState("true")
  const [tipo, setTipo] = useState("")
  const [categoria, setCategoria] = useState("")

  const [pagina, setPagina] = useState(1)
  const [res, setRes] = useState(null)
  const [categorias, setCategorias] = useState([])
  const [edit, setEdit] = useState(undefined)

  const [aviso, setAviso] = useState("")
  const [erro, setErro] = useState("")
  const [erroCategorias, setErroCategorias] =
    useState("")

  const [carregando, setCarregando] = useState(true)
  const [alterando, setAlterando] = useState(null)
  const [confirmacao, setConfirmacao] = useState(null)
  const [revisao, setRevisao] = useState(0)

  const carregar = useCallback(() => {
    setRevisao((anterior) => anterior + 1)
  }, [])

  // Carrega os materiais de acordo com os filtros.
  useEffect(() => {
    let vigente = true

    setErro("")
    setCarregando(true)

    const t = setTimeout(() => {
      api("/itens", {
        params: {
          busca: busca.trim(),
          ativo,
          tipo,
          categoria_id: categoria,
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
  }, [
    busca,
    ativo,
    tipo,
    categoria,
    pagina,
    revisao,
  ])

  // Preserva a busca recebida pela URL.
  useEffect(() => {
    setBusca(sp.get("busca") ?? "")
    setPagina(1)
  }, [sp])

  // Carrega categorias ativas e inativas.
  useEffect(() => {
    let vigente = true

    api("/categorias")
      .then((r) => {
        if (vigente) {
          setCategorias(lista(r))
        }
      })
      .catch(() => {
        if (vigente) {
          setErroCategorias(
            "Não foi possível carregar as categorias. " +
            "Recarregue a página para tentar novamente."
          )
        }
      })

    return () => {
      vigente = false
    }
  }, [])

  // Apenas categorias ativas podem ser usadas
  // no cadastro e na edição de materiais.
  const categoriasAtivas = categorias.filter(
    (c) => c.ativo !== false
  )

  const temFiltros = Boolean(
    busca || tipo || categoria || ativo !== "true"
  )

  function limparFiltros() {
    setBusca("")
    setTipo("")
    setCategoria("")
    setAtivo("true")
    setPagina(1)
  }

  
function solicitarAlternancia(i) {
  if (!ehAdmin || alterando !== null) return

  if (i.ativo) {
    setConfirmacao(i)
  } else {
    alternar(i)
  }
}

async function alternar(i) {
  if (!ehAdmin || alterando !== null) return

  setErro("")
  setAviso("")
  setAlterando(i.id)

  try {
    await api(
      `/itens/${i.id}/${
        i.ativo ? "desativar" : "reativar"
      }`,
      {
        method: "POST",
      }
    )

    setAviso(
      i.ativo
        ? "Material desativado."
        : "Material reativado."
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

  const itens = lista(res)
  const total = res?.total ?? itens.length

  return (
    <>
      <div className="cabecalho">
        <h1>Materiais</h1>

        <button
          className="btn primario"
          onClick={() => setEdit(null)}
        >
          <Plus aria-hidden /> Novo material
        </button>
      </div>

      {aviso && (
        <p role="status" className="aviso">
          {aviso}
        </p>
      )}

      {erroCategorias && (
        <p role="alert" className="erro">
          {erroCategorias}
        </p>
      )}

      <div className="filtros filtros-materiais">
        <label className="busca">
          <Search aria-hidden />

          <span className="so-leitor">
            Buscar material por nome ou código
          </span>

          <input
            id="busca-materiais"
            type="search"
            placeholder="Buscar materiais por nome ou código…"
            value={busca}
            autoComplete="off"
            onChange={(e) => {
              setBusca(e.target.value)
              setPagina(1)
            }}
          />

          <kbd className="atalho" aria-hidden>
            Ctrl K
          </kbd>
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

        <label className="campo">
          <span>Tipo</span>

          <select
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value)
              setPagina(1)
            }}
          >
            <option value="">Todos os tipos</option>

            <option value="consumo">
              Material de consumo
            </option>

            <option value="equipamento">
              Equipamento/ferramenta
            </option>
          </select>
        </label>

        <label className="campo">
          <span>Categoria</span>

          <select
            value={categoria}
            disabled={Boolean(erroCategorias)}
            onChange={(e) => {
              setCategoria(e.target.value)
              setPagina(1)
            }}
          >
            <option value="">
              Todas as categorias
            </option>

            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
                {c.ativo === false ? " (Inativa)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      {temFiltros && (
        <button
          type="button"
          className="btn-link"
          onClick={limparFiltros}
        >
          <X aria-hidden /> Limpar filtros
        </button>
      )}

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
            ? "1 material encontrado."
            : `${total} materiais encontrados.`}
        </p>
      )}
      
      {!carregando &&
        res &&
        itens.length === 0 && (
          <EstadoVazio
            icone={temFiltros ? Search : undefined}
            titulo={
              temFiltros
                ? "Nenhum resultado encontrado"
                : "Nenhum material ativo"
            }
            descricao={
              temFiltros
                ? "Nenhum material corresponde aos filtros selecionados. Experimente alterar ou limpar os filtros."
                : "Cadastre um material ou consulte os materiais inativos utilizando o filtro de situação."
            }
          >
            {temFiltros ? (
              <button
                className="btn secundario"
                onClick={limparFiltros}
              >
                <X aria-hidden /> Limpar filtros
              </button>
            ) : (
              <button
                className="btn primario"
                onClick={() => setEdit(null)}
              >
                <Plus aria-hidden /> Novo material
              </button>
            )}
          </EstadoVazio>
        )}

      {!carregando && (
        <ul className="saldos">
          {itens.map((i) => (
            <li
              key={i.id}
              className="cartao saldo"
            >
              <div>
                <strong>
                  {i.nome}{" "}

                  {!i.ativo && (
                    <span className="selo">
                      Inativo
                    </span>
                  )}
                </strong>

                <span className="suave">
                  {i.codigo} · {i.categoria} ·{" "}
                  {i.unidade} ·{" "}

                  {i.tipo === "consumo"
                    ? "Consumo"
                    : "Equipamento"}

                  {i.granel ? " · Granel" : ""}
                </span>
              </div>

              {ehAdmin && (
                <div className="linha-acoes">
                  <button
                    className="btn-link"
                    disabled={alterando === i.id}
                    onClick={() => setEdit(i)}
                  >
                    Editar
                  </button>

                  <button
                    className="btn-link"
                    disabled={alterando !== null}
                    onClick={() => solicitarAlternancia(i)}
                  >
                    {alterando === i.id
                      ? "Aguarde…"
                      : i.ativo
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
      titulo="Desativar material?"
      descricao={
        `Deseja desativar o material "${confirmacao?.nome ?? ""}"?\n\n` +
        "Ele não estará disponível para novas movimentações, " +
        "mas continuará aparecendo no histórico."
      }
      textoConfirmar="Desativar"
      enviando={alterando !== null}
      onClose={() => setConfirmacao(null)}
      onConfirmar={() => {
        if (confirmacao) alternar(confirmacao)
      }}
    />

      <ItemDialog
        key={
          edit === undefined
            ? "fechado"
            : edit?.id ?? "novo"
        }
        item={edit}
        categorias={categoriasAtivas}
        ehAdmin={ehAdmin}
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
