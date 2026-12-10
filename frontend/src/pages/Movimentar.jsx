
import { useEffect, useState } from "react"
import { Link, Navigate, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"
import { api, ApiError, lista } from "../lib/api.js"
import { qtd } from "../lib/format.js"
import Campo from "../components/Campo.jsx"
import ItemPicker from "../components/ItemPicker.jsx"

const TITULOS = {
  entrada: "Registrar entrada",
  saida: "Registrar saída",
  perda: "Registrar perda",
}

const ROTAS = {
  entrada: "entradas",
  saida: "saidas",
  perda: "perdas",
}

const AVISOS = {
  entrada: "Entrada registrada.",
  saida: "Saída registrada.",
  perda: "Perda registrada.",
}

const MOTIVOS = [
  ["quebra", "Quebra ou avaria"],
  ["vencimento", "Vencimento ou deterioração"],
  ["intemperie", "Intempérie (chuva, vento)"],
  ["extravio", "Extravio ou furto"],
  ["variacao_medida", "Variação de medida"],
  ["outro", "Outro"],
]

const hoje = () =>
  new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  })

const novoItem = () => ({
  chave: crypto.randomUUID(),
  item: null,
  quantidade: "",
  valor_unitario: "",
})

const vazio = () => ({
  item: null,
  quantidade: "",
  data: hoje(),
  observacoes: "",
  tipoEntrada: "compra",
  fornecedor_id: "",
  origem_compra: "obra",
  nota_fiscal: "",
  servico: "",
  destino: "",
  retirado_por: "",
  motivo: "quebra",
  descricao: "",
})

const num = (s) => String(s).trim().replace(",", ".")

const ou = (s) =>
  String(s).trim() ? String(s).trim() : null

function validarQuantidade(valor, unidade) {
  const quantidade = num(valor)

  if (!quantidade) {
    return "Informe a quantidade."
  }

  if (
    !/^\d+(\.\d+)?$/.test(quantidade) ||
    !Number.isFinite(Number(quantidade)) ||
    Number(quantidade) <= 0
  ) {
    return "Informe uma quantidade maior que zero."
  }

  if (unidade === "un" && quantidade.includes(".")) {
    return "Este material aceita apenas números inteiros."
  }

  const decimais = quantidade.split(".")[1] || ""

  if (decimais.length > 3) {
    return "Informe no máximo 3 casas decimais."
  }

  return ""
}

function montar(tipo, f, itens) {
  if (tipo === "saida") {
    return {
      item_id: f.item?.id,
      quantidade: num(f.quantidade),
      destino: f.destino.trim(),
      retirado_por: f.retirado_por.trim(),
      data: f.data,
      observacoes: ou(f.observacoes),
    }
  }

  if (tipo === "perda") {
    return {
      item_id: f.item?.id,
      quantidade: num(f.quantidade),
      motivo: f.motivo,
      descricao: ou(f.descricao),
      data: f.data,
    }
  }

  const compra = f.tipoEntrada === "compra"

  return {
    tipo: f.tipoEntrada,
    data: f.data,
    observacoes: ou(f.observacoes),

    ...(compra
      ? {
          fornecedor_id: Number(f.fornecedor_id),
          origem_compra: f.origem_compra,
          nota_fiscal: ou(f.nota_fiscal),
        }
      : {
          servico: ou(f.servico),
        }),

    itens: itens.map((linha) => ({
      item_id: linha.item.id,
      quantidade: num(linha.quantidade),
      valor_unitario:
        compra && linha.valor_unitario.trim()
          ? num(linha.valor_unitario)
          : null,
    })),
  }
}

export default function Movimentar() {
  const { id, tipo } = useParams()
  const nav = useNavigate()

  const [f, setF] = useState(vazio)
  const [itens, setItens] = useState(() => [novoItem()])
  const [fornecedores, setFornecedores] = useState([])
  const [destinos, setDestinos] = useState([])
  const [saldos, setSaldos] = useState({})
  const [saldosCarregados, setSaldosCarregados] = useState(false)
  const [erro, setErro] = useState("")
  const [erroCarga, setErroCarga] = useState("")
  const [campos, setCampos] = useState({})
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let ativo = true

    setF(vazio())
    setItens([novoItem()])
    setCampos({})
    setErro("")
    setErroCarga("")
    setSaldos({})
    setSaldosCarregados(false)
    setFornecedores([])
    setDestinos([])

    if (tipo === "entrada") {
      api("/fornecedores", {
        params: { ativo: "true" },
      })
        .then((r) => {
          if (ativo) setFornecedores(lista(r))
        })
        .catch(() => {
          if (ativo) {
            setErroCarga("Não foi possível carregar os fornecedores.")
          }
        })
    }

    if (tipo === "saida") {
      api(`/empreendimentos/${id}/destinos`)
        .then((r) => {
          if (ativo) {
            setDestinos(lista(r).map((d) => d.destino ?? d))
          }
        })
        .catch(() => {})
    }

    if (tipo === "saida" || tipo === "perda") {
      api(`/empreendimentos/${id}/saldos`)
        .then((r) => {
          if (ativo) {
            setSaldos(
              Object.fromEntries(
                lista(r).map((s) => [s.item_id, s])
              )
            )
            setSaldosCarregados(true)
          }
        })
        .catch(() => {
          if (ativo) {
            setErroCarga(
              "Não foi possível consultar o saldo. Recarregue a página."
            )
          }
        })
    }

    return () => {
      ativo = false
    }
  }, [id, tipo])

  if (!ROTAS[tipo]) {
    return <Navigate to={`/obras/${id}`} replace />
  }

  const compra = f.tipoEntrada === "compra"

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

  const e = (k) => campos[k]

  function atualizarItem(chave, campo, valor) {
    setItens((anterior) =>
      anterior.map((linha) =>
        linha.chave === chave
          ? { ...linha, [campo]: valor }
          : linha
      )
    )

    setCampos({})
  }

  function adicionarItem() {
    setItens((anterior) => [...anterior, novoItem()])
  }

  function removerItem(chave) {
    setItens((anterior) =>
      anterior.length > 1
        ? anterior.filter((linha) => linha.chave !== chave)
        : anterior
    )

    setCampos({})
  }

  const saldo = f.item ? saldos[f.item.id] : null

  const mostraSaldo =
    f.item && tipo !== "entrada" && saldosCarregados

  const ajudaSaldo = mostraSaldo
    ? saldo
      ? `Disponível: ${qtd(saldo.quantidade, saldo.unidade)}`
      : "Este material não tem saldo nesta obra."
    : undefined

  const excede =
    mostraSaldo &&
    f.quantidade &&
    Number(num(f.quantidade)) >
      Number(saldo?.quantidade ?? 0)
      ? "A quantidade é maior que o saldo disponível."
      : undefined

  function validar() {
    const erros = {}

    if (!f.data) {
      erros.data = "Informe a data."
    } else if (f.data > hoje()) {
      erros.data = "A data não pode ser futura."
    }

    if (tipo === "entrada") {
      if (compra) {
        if (!f.fornecedor_id) {
          erros.fornecedor_id = "Selecione o fornecedor."
        }

        if (!f.origem_compra) {
          erros.origem_compra = "Informe a origem da compra."
        }
      } else if (!f.servico.trim()) {
        erros.servico = "Informe de qual serviço o material voltou."
      }

      const selecionados = new Set()

      itens.forEach((linha, index) => {
        const prefixo = `itens.${index}`

        if (!linha.item) {
          erros[`${prefixo}.item_id`] = "Selecione um material."
        } else {
          if (selecionados.has(linha.item.id)) {
            erros[`${prefixo}.item_id`] =
              "Este material já foi adicionado à entrada."
          }

          selecionados.add(linha.item.id)
        }

        const erroQtd = validarQuantidade(
          linha.quantidade,
          linha.item?.unidade
        )

        if (erroQtd) {
          erros[`${prefixo}.quantidade`] = erroQtd
        }

        if (compra && linha.valor_unitario.trim()) {
          const valor = num(linha.valor_unitario)

          if (
            !/^\d+(\.\d+)?$/.test(valor) ||
            !Number.isFinite(Number(valor)) ||
            Number(valor) < 0
          ) {
            erros[`${prefixo}.valor_unitario`] =
              "Informe um valor unitário válido."
          }
        }
      })
    } else {
      if (!f.item) {
        erros.item_id = "Selecione um material."
      }

      const erroQtd = validarQuantidade(
        f.quantidade,
        f.item?.unidade
      )

      if (erroQtd) {
        erros.quantidade = erroQtd
      } else if (excede) {
        erros.quantidade = excede
      }
    }

    if (tipo === "saida") {
      if (!f.destino.trim()) {
        erros.destino = "Informe o destino ou serviço."
      }

      if (!f.retirado_por.trim()) {
        erros.retirado_por = "Informe quem retirou o material."
      }
    }

    if (tipo === "perda") {
      if (!f.motivo) {
        erros.motivo = "Selecione o motivo da perda."
      }

      if (f.motivo === "outro" && !f.descricao.trim()) {
        erros.descricao = "Descreva o motivo da perda."
      }
    }

    return erros
  }

  async function enviar(ev) {
    ev.preventDefault()

    if (enviando) return

    setErro("")
    setCampos({})

    const erros = validar()

  if (Object.keys(erros).length > 0) {
    setCampos(erros)

    const temDuplicado = Object.values(erros).some(
      (mensagem) =>
        mensagem === "Este material já foi adicionado à entrada."
    )

    if (temDuplicado) {
      setErro(
        "Não é possível adicionar o mesmo material duas vezes. " +
        "Remova o material duplicado ou ajuste a quantidade do material já adicionado."
      )
    } else {
      setErro("Confira os campos destacados antes de continuar.")
    }

    return
  }

    if (tipo !== "entrada" && !saldosCarregados) {
      setErro("Aguarde a consulta do saldo disponível.")
      return
    }

    setEnviando(true)

    try {
      await api(
        `/empreendimentos/${id}/${ROTAS[tipo]}`,
        {
          method: "POST",
          body: montar(tipo, f, itens),
        }
      )

      nav(`/obras/${id}`, {
        state: { aviso: AVISOS[tipo] },
      })
    } catch (err) {
      setErro(
        err instanceof ApiError
          ? err.message
          : "Sem conexão com o servidor."
      )

      if (err instanceof ApiError) {
        setCampos(err.campos)
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Link to={`/obras/${id}`} className="voltar">
        <ArrowLeft aria-hidden /> Saldo
      </Link>

      <h1>{TITULOS[tipo]}</h1>

      {erroCarga && (
        <p role="alert" className="erro">
          {erroCarga}
        </p>
      )}

      <form onSubmit={enviar} className="form" noValidate>
        {tipo === "entrada" && (
          <>
            <Campo rotulo="Tipo de entrada">
              <select
                value={f.tipoEntrada}
                onChange={set("tipoEntrada")}
              >
                <option value="compra">Compra</option>
                <option value="devolucao">
                  Devolução de serviço
                </option>
              </select>
            </Campo>

            {compra ? (
              <>
                <Campo
                  rotulo="Fornecedor"
                  erro={e("fornecedor_id")}
                >
                  <select
                    value={f.fornecedor_id}
                    onChange={set("fornecedor_id")}
                  >
                    <option value="">Selecione</option>

                    {fornecedores.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.nome}
                      </option>
                    ))}
                  </select>
                </Campo>

                <Campo
                  rotulo="Origem da compra"
                  erro={e("origem_compra")}
                >
                  <select
                    value={f.origem_compra}
                    onChange={set("origem_compra")}
                  >
                    <option value="obra">
                      Feita pela obra
                    </option>
                    <option value="administracao">
                      Feita pela administração
                    </option>
                  </select>
                </Campo>

                <Campo
                  rotulo="Nota fiscal"
                  erro={e("nota_fiscal")}
                >
                  <input
                    value={f.nota_fiscal}
                    onChange={set("nota_fiscal")}
                  />
                </Campo>
              </>
            ) : (
              <Campo
                rotulo="Serviço de onde o material voltou"
                erro={e("servico")}
              >
                <input
                  value={f.servico}
                  onChange={set("servico")}
                />
              </Campo>
            )}

            <h2>Materiais da entrada</h2>

            <p className="suave">
              Adicione todos os materiais recebidos nesta entrada.
            </p>

            {e("itens") && (
              <p role="alert" className="erro">
                {e("itens")}
              </p>
            )}

            {itens.map((linha, index) => (
              <section
                className="cartao form"
                key={linha.chave}
                aria-label={`Material ${index + 1}`}
              >
                <div className="cabecalho">
                  <h3>Material {index + 1}</h3>

                  {itens.length > 1 && (
                    <button
                      type="button"
                      className="btn-link"
                      onClick={() => removerItem(linha.chave)}
                      aria-label={`Remover material ${index + 1}`}
                    >
                      <Trash2 aria-hidden /> Remover
                    </button>
                  )}
                </div>

                <ItemPicker
                  value={linha.item}
                  onChange={(item) =>
                    atualizarItem(linha.chave, "item", item)
                  }
                  erro={
                    e(`itens.${index}.item_id`) ||
                    e(`itens[${index}].item_id`)
                  }
                />

                <Campo
                  rotulo={`Quantidade${
                    linha.item ? ` (${linha.item.unidade})` : ""
                  }`}
                  erro={
                    e(`itens.${index}.quantidade`) ||
                    e(`itens[${index}].quantidade`)
                  }
                >
                  <input
                    inputMode={
                      linha.item?.unidade === "un"
                        ? "numeric"
                        : "decimal"
                    }
                    value={linha.quantidade}
                    onChange={(ev) =>
                      atualizarItem(
                        linha.chave,
                        "quantidade",
                        ev.target.value
                      )
                    }
                    placeholder="0"
                  />
                </Campo>

                {compra && (
                  <Campo
                    rotulo="Valor unitário (R$)"
                    ajuda="Opcional"
                    erro={
                      e(`itens.${index}.valor_unitario`) ||
                      e(`itens[${index}].valor_unitario`)
                    }
                  >
                    <input
                      inputMode="decimal"
                      value={linha.valor_unitario}
                      onChange={(ev) =>
                        atualizarItem(
                          linha.chave,
                          "valor_unitario",
                          ev.target.value
                        )
                      }
                      placeholder="0,00"
                    />
                  </Campo>
                )}
              </section>
            ))}

            <button
              type="button"
              className="btn secundario"
              onClick={adicionarItem}
            >
              <Plus aria-hidden /> Adicionar material
            </button>
          </>
        )}

        {tipo !== "entrada" && (
          <>
            <ItemPicker
              value={f.item}
              onChange={(item) => {
                setF((anterior) => ({
                  ...anterior,
                  item,
                  quantidade: "",
                }))
                setCampos({})
              }}
              erro={e("item_id")}
            />

            <Campo
              rotulo={`Quantidade${
                f.item ? ` (${f.item.unidade})` : ""
              }`}
              erro={e("quantidade") || excede}
              ajuda={ajudaSaldo}
            >
              <input
                inputMode={
                  f.item?.unidade === "un"
                    ? "numeric"
                    : "decimal"
                }
                value={f.quantidade}
                onChange={set("quantidade")}
                placeholder="0"
              />
            </Campo>
          </>
        )}

        {tipo === "saida" && (
          <>
            <Campo
              rotulo="Destino (serviço ou local)"
              erro={e("destino")}
            >
              <input
                list="destinos"
                value={f.destino}
                onChange={set("destino")}
              />

              <datalist id="destinos">
                {destinos.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </Campo>

            <Campo
              rotulo="Retirado por"
              erro={e("retirado_por")}
            >
              <input
                value={f.retirado_por}
                onChange={set("retirado_por")}
              />
            </Campo>
          </>
        )}

        {tipo === "perda" && (
          <>
            <Campo rotulo="Motivo" erro={e("motivo")}>
              <select
                value={f.motivo}
                onChange={set("motivo")}
              >
                {MOTIVOS.map(([v, t]) => (
                  <option key={v} value={v}>
                    {t}
                  </option>
                ))}
              </select>
            </Campo>

            <Campo
              rotulo="Descrição"
              erro={e("descricao")}
              ajuda={
                f.motivo === "outro"
                  ? "Obrigatória quando o motivo é outro."
                  : undefined
              }
            >
              <textarea
                rows="3"
                value={f.descricao}
                onChange={set("descricao")}
              />
            </Campo>
          </>
        )}

        <Campo rotulo="Data" erro={e("data")}>
          <input
            type="date"
            max={hoje()}
            value={f.data}
            onChange={set("data")}
          />
        </Campo>

        {tipo !== "perda" && (
          <Campo
            rotulo="Observações"
            erro={e("observacoes")}
          >
            <textarea
              rows="2"
              value={f.observacoes}
              onChange={set("observacoes")}
            />
          </Campo>
        )}

        {erro && (
          <p role="alert" className="erro">
            {erro}
          </p>
        )}

        <button
          type="submit"
          className="btn primario"
          disabled={
            enviando ||
            Boolean(excede) ||
            (tipo !== "entrada" && !saldosCarregados)
          }
        >
          {enviando ? "Salvando…" : TITULOS[tipo]}
        </button>
      </form>
    </>
  )
}
