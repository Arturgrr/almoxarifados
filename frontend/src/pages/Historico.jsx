
import { useCallback, useEffect, useState } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { ArrowLeft, Undo2, X } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { data, qtd } from "../lib/format.js"
import { useAuth } from "../auth/AuthContext.jsx"
import EstornoDialog from "../components/EstornoDialog.jsx"

const TIPOS = [
  ["", "Todos"],
  ["entrada", "Entradas"],
  ["saida", "Saídas"],
  ["perda", "Perdas"],
  ["ajuste", "Ajustes de inventário"],
  ["estorno", "Estornos"],
]

const ROTULO = {
  entrada: "Entrada",
  saida: "Saída",
  perda: "Perda",
  ajuste: "Ajuste",
  estorno: "Estorno",
}

const MOTIVOS = {
  quebra: "Quebra ou avaria",
  vencimento: "Vencimento ou deterioração",
  intemperie: "Intempérie (chuva, vento)",
  extravio: "Extravio ou furto",
  variacao_medida: "Variação de medida",
  variacao_natural: "Variação natural",
  outro: "Outro",
}

const POR_PAGINA = 20

function quantidadeMovimentacao(valor, unidade) {
  const quantidade = Number(valor)

  const sinal =
    quantidade > 0 ? "+" :
    quantidade < 0 ? "−" : ""

  return `${sinal}${qtd(Math.abs(quantidade), unidade)}`
}

function horaLancamento(iso) {
  if (!iso) return "—"

  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  })
}

function detalhe(m) {
  const p = []

  if (m.subtipo === "compra") {
    p.push("Compra")
  }

  if (m.subtipo === "devolucao") {
    p.push("Devolução de serviço")
  }

  if (m.fornecedor) {
    p.push(m.fornecedor)
  }

  if (m.nota_fiscal) {
    p.push(`NF ${m.nota_fiscal}`)
  }

  if (m.destino) {
    p.push(
      m.subtipo === "devolucao"
        ? `Serviço de origem: ${m.destino}`
        : `Destino: ${m.destino}`
    )
  }

  if (m.retirado_por) {
    p.push(`Retirado por ${m.retirado_por}`)
  }

  if (m.motivo) {
    p.push(
      MOTIVOS[m.motivo] ??
      m.motivo.replaceAll("_", " ")
    )
  }

  if (m.descricao) {
    p.push(m.descricao)
  }

  return p.join(" · ")
}

// Carrega todas as páginas de uma listagem da API.
async function listarTudo(path) {
  const resultado = []
  const tamanho = 200
  let pagina = 1

  while (true) {
    const res = await api(path, {
      params: {
        pagina,
        por_pagina: tamanho,
      },
    })

    const dados = lista(res)

    resultado.push(...dados)

    if (
      Array.isArray(res) ||
      dados.length < tamanho ||
      (res?.total != null && resultado.length >= res.total)
    ) {
      break
    }

    pagina++
  }

  return resultado
}

function ordenarPorNome(a, b) {
  return (a.nome || "").localeCompare(
    b.nome || "",
    "pt-BR"
  )
}

export default function Historico() {
  const { id } = useParams()
  const { usuario, ehAdmin } = useAuth()
  const [sp, setSp] = useSearchParams()

  const tipo = sp.get("tipo") || ""
  const ini = sp.get("data_inicio") || ""
  const fim = sp.get("data_fim") || ""
  const item = sp.get("item") || ""
  const usuarioId = sp.get("usuario_id") || ""
  const fornecedorId = sp.get("fornecedor_id") || ""

  const pagina = Math.max(
    1,
    Number(sp.get("pagina")) || 1
  )

  const [res, setRes] = useState(null)
  const [erro, setErro] = useState("")
  const [alvo, setAlvo] = useState(null)
  const [aviso, setAviso] = useState("")

  const [materiais, setMateriais] = useState([])
  const [usuarios, setUsuarios] = useState([])
  const [fornecedores, setFornecedores] = useState([])
  const [obra, setObra] = useState(null)

  const [carregandoFiltros, setCarregandoFiltros] =
    useState(true)

  const [erroFiltros, setErroFiltros] = useState("")
  const [revisao, setRevisao] = useState(0)

  const carregar = useCallback(() => {
    setRevisao((anterior) => anterior + 1)
  }, [])

  // Carrega as opções dos filtros.
  useEffect(() => {
    let ativo = true

    async function carregarFiltros() {
      setCarregandoFiltros(true)
      setErroFiltros("")
      setObra(null)
      setMateriais([])
      setUsuarios([])
      setFornecedores([])

      try {
        const [
          listaMateriais,
          listaFornecedores,
          listaUsuarios,
          dadosObra,
        ] = await Promise.all([
          listarTudo("/itens"),
          listarTudo("/fornecedores"),

          ehAdmin
            ? api("/usuarios").then(lista)
            : listarTudo(
                `/empreendimentos/${id}/movimentacoes`
              ).then((movs) => {
                // Usuários de obra não têm acesso à rota
                // administrativa /usuarios.
                // Os autores são obtidos pelo histórico
                // do próprio empreendimento.
                const autores = new Map()

                movs.forEach((m) => {
                  if (m.usuario_id != null) {
                    autores.set(m.usuario_id, {
                      id: m.usuario_id,
                      nome: m.usuario,
                    })
                  }
                })

                return [...autores.values()]
              }),

          api(`/empreendimentos/${id}`),
        ])

        if (!ativo) return

        setMateriais(
          [...listaMateriais].sort(ordenarPorNome)
        )

        setFornecedores(
          [...listaFornecedores].sort(ordenarPorNome)
        )

        setUsuarios(
          [...listaUsuarios].sort(ordenarPorNome)
        )

        setObra(dadosObra)
      } catch (err) {
        if (ativo) {
          setErroFiltros(
            "Não foi possível carregar todas as opções dos filtros."
          )
        }
      } finally {
        if (ativo) {
          setCarregandoFiltros(false)
        }
      }
    }

    carregarFiltros()

    return () => {
      ativo = false
    }
  }, [id, ehAdmin])

  const periodoInvalido = ini && fim && ini > fim

  // Carrega o histórico sempre que um filtro mudar.
  useEffect(() => {
    let ativo = true

    setRes(null)
    setErro("")

    if (periodoInvalido) {
      setErro(
        "A data inicial não pode ser posterior à data final."
      )
      return
    }

    api(`/empreendimentos/${id}/movimentacoes`, {
      params: {
        tipo,
        data_inicio: ini,
        data_fim: fim,
        item_id: item,
        usuario_id: usuarioId,
        fornecedor_id: fornecedorId,
        pagina,
        por_pagina: POR_PAGINA,
      },
    })
      .then((resultado) => {
        if (ativo) setRes(resultado)
      })
      .catch((err) => {
        if (ativo) setErro(err.message)
      })

    return () => {
      ativo = false
    }
  }, [
    id,
    tipo,
    ini,
    fim,
    item,
    usuarioId,
    fornecedorId,
    pagina,
    revisao,
    periodoInvalido,
  ])

  const mudar = (k, v) => {
    const n = new URLSearchParams(sp)

    if (v) {
      n.set(k, v)
    } else {
      n.delete(k)
    }

    if (k !== "pagina") {
      n.delete("pagina")
    }

    setSp(n)
  }

  const limparFiltros = () => {
    setSp(new URLSearchParams())
  }

  const temFiltros = Boolean(
    tipo ||
    ini ||
    fim ||
    item ||
    usuarioId ||
    fornecedorId
  )

  const movs = lista(res)
  const total = res?.total ?? movs.length

  const paginas = Math.max(
    1,
    Math.ceil(total / POR_PAGINA)
  )

  const obraConcluida = obra?.status === "concluido"

  const materialSelecionado = materiais.find(
    (m) => String(m.id) === item
  )

  return (
    <>
      <Link to={`/obras/${id}`} className="voltar">
        <ArrowLeft aria-hidden /> Saldo
      </Link>

      <h1>Histórico de movimentações</h1>

      {aviso && (
        <p role="status" className="aviso">
          {aviso}
        </p>
      )}

      {obraConcluida && (
        <p className="suave">
          Este empreendimento está concluído.
          O histórico está disponível apenas para consulta.
        </p>
      )}

      {erroFiltros && (
        <p role="alert" className="erro">
          {erroFiltros}
        </p>
      )}

      <div className="filtros">
        <label className="campo">
          <span>Tipo</span>

          <select
            value={tipo}
            onChange={(e) => mudar("tipo", e.target.value)}
          >
            {TIPOS.map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label className="campo">
          <span>De</span>

          <input
            type="date"
            value={ini}
            max={fim || undefined}
            onChange={(e) =>
              mudar("data_inicio", e.target.value)
            }
          />
        </label>

        <label className="campo">
          <span>Até</span>

          <input
            type="date"
            value={fim}
            min={ini || undefined}
            onChange={(e) =>
              mudar("data_fim", e.target.value)
            }
          />
        </label>

        <label className="campo">
          <span>Material</span>

          <select
            value={item}
            disabled={carregandoFiltros}
            onChange={(e) =>
              mudar("item", e.target.value)
            }
          >
            <option value="">
              {carregandoFiltros
                ? "Carregando…"
                : "Todos os materiais"}
            </option>

            {item && !materialSelecionado && (
              <option value={item}>
                Material selecionado
              </option>
            )}

            {materiais.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
                {m.codigo ? ` — ${m.codigo}` : ""}
                {m.ativo === false ? " (Inativo)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="campo">
          <span>Usuário</span>

          <select
            value={usuarioId}
            disabled={carregandoFiltros}
            onChange={(e) =>
              mudar("usuario_id", e.target.value)
            }
          >
            <option value="">
              {carregandoFiltros
                ? "Carregando…"
                : "Todos os usuários"}
            </option>

            {usuarioId &&
              !usuarios.some(
                (u) => String(u.id) === usuarioId
              ) && (
                <option value={usuarioId}>
                  Usuário selecionado
                </option>
              )}

            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
                {u.ativo === false ? " (Inativo)" : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="campo">
          <span>Fornecedor</span>

          <select
            value={fornecedorId}
            disabled={carregandoFiltros}
            onChange={(e) =>
              mudar("fornecedor_id", e.target.value)
            }
          >
            <option value="">
              {carregandoFiltros
                ? "Carregando…"
                : "Todos os fornecedores"}
            </option>

            {fornecedorId &&
              !fornecedores.some(
                (f) => String(f.id) === fornecedorId
              ) && (
                <option value={fornecedorId}>
                  Fornecedor selecionado
                </option>
              )}

            {fornecedores.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
                {f.ativo === false ? " (Inativo)" : ""}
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

      {item && (
        <p className="suave">
          Filtrando por:{" "}
          <strong>
            {materialSelecionado?.nome ||
              "Material selecionado"}
          </strong>
        </p>
      )}

      {res && (
        <p className="suave" role="status">
          {total === 1
            ? "1 movimentação encontrada."
            : `${total} movimentações encontradas.`}
        </p>
      )}

      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}

      {!res && !erro && <p>Carregando…</p>}

      {res && movs.length === 0 && (
        <p>Nenhuma movimentação encontrada.</p>
      )}

      <ul className="movs">
        {movs.map((m) => {
          const propriaMovimentacao =
            usuario?.id != null &&
            String(m.usuario_id) === String(usuario.id)

          const podeEstornar =
            Boolean(obra) &&
            !obraConcluida &&
            !m.estornada &&
            m.tipo !== "estorno" &&
            (ehAdmin || propriaMovimentacao)

          const descricao = detalhe(m)

          return (
            <li key={m.id} className="cartao mov">
              <div className="mov-topo">
                <span className={`tipo tipo-${m.tipo}`}>
                  {ROTULO[m.tipo] ?? m.tipo}
                </span>

                {m.estornada && (
                  <span className="selo">
                    Estornada
                  </span>
                )}

                <span className="suave">
                  {data(m.data)} · {m.usuario}
                </span>
              </div>

              <div className="mov-corpo">
                <div>
                  <strong>{m.item}</strong>

                  {descricao && (
                    <span className="suave">
                      {descricao}
                    </span>
                  )}
                </div>

                <div className="saldo-qtd">
                  <strong>
                    {quantidadeMovimentacao(
                      m.quantidade,
                      m.unidade
                    )}
                  </strong>

                  <span className="suave">
                    Saldo após:{" "}
                    {qtd(m.saldo_apos, m.unidade)}
                  </span>
                </div>
              </div>

              {m.lancado_em && (
                <small className="suave">
                  Registrado em {data(m.lancado_em)}
                  {" às "}
                  {horaLancamento(m.lancado_em)}
                </small>
              )}

              {podeEstornar && (
                <button
                  type="button"
                  className="btn-link"
                  onClick={() => setAlvo(m)}
                >
                  <Undo2 aria-hidden /> Estornar
                </button>
              )}
            </li>
          )
        })}
      </ul>

      {(paginas > 1 || pagina > 1) && (
        <nav
          className="paginacao"
          aria-label="Paginação"
        >
          <button
            className="btn secundario"
            disabled={pagina <= 1}
            onClick={() =>
              mudar("pagina", pagina - 1)
            }
          >
            Anterior
          </button>

          <span>
            Página {pagina} de {paginas}
          </span>

          <button
            className="btn secundario"
            disabled={pagina >= paginas}
            onClick={() =>
              mudar("pagina", pagina + 1)
            }
          >
            Próxima
          </button>
        </nav>
      )}

      <EstornoDialog
        key={alvo?.id ?? "fechado"}
        mov={alvo}
        obraId={id}
        onClose={() => setAlvo(null)}
        onFeito={() => {
          setAlvo(null)
          setAviso("Movimentação estornada.")
          carregar()
        }}
      />
    </>
  )
}
