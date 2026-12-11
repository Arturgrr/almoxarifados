import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { ArrowLeftRight, Building2, ChevronRight, Package, Plus, TriangleAlert } from "lucide-react"
import { api, lista } from "../lib/api.js"
import { dataHora, qtd } from "../lib/format.js"
import Campo from "../components/Campo.jsx"
import FormDialog from "../components/FormDialog.jsx"
import Grafico from "../components/Grafico.jsx"

const DIAS = 30
const ROTULO = { entrada: "Entrada", saida: "Saída", perda: "Perda", ajuste: "Ajuste", estorno: "Estorno" }
const sigla = (nome = "") => nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("")
const num = (n) => Number(n).toLocaleString("pt-BR")

function diasDoPeriodo() {
  return Array.from({ length: DIAS }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (DIAS - 1 - i))
    return d.toLocaleDateString("sv-SE") // aaaa-mm-dd no fuso local
  })
}

function detalhe(m) {
  if (m.tipo === "saida") return m.destino || "—"
  if (m.tipo === "perda") return m.motivo ? m.motivo.replace("_", " ") : "—"
  return m.fornecedor || m.destino || "—"
}

function NovaMovimentacao({ aberto, obras, onClose }) {
  const nav = useNavigate()
  const [obra, setObra] = useState("")
  const [tipo, setTipo] = useState("entrada")
  function ir(e) {
    e.preventDefault()
    if (!obra) return
    nav(`/obras/${obra}/movimentar/${tipo}`)
  }
  return (
    <FormDialog aberto={aberto} titulo="Nova movimentação" enviar="Continuar" onClose={onClose} onSubmit={ir}>
      <Campo rotulo="Obra">
        <select value={obra} onChange={(e) => setObra(e.target.value)} required>
          <option value="">Selecione a obra</option>
          {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
        </select>
      </Campo>
      <Campo rotulo="Tipo de movimentação">
        <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="entrada">Entrada</option>
          <option value="saida">Saída</option>
          <option value="perda">Perda</option>
        </select>
      </Campo>
    </FormDialog>
  )
}

export default function Painel() {
  const [obras, setObras] = useState(null)
  const [movs, setMovs] = useState([])
  const [parcial, setParcial] = useState(false)
  const [erro, setErro] = useState("")
  const [nova, setNova] = useState(false)

  useEffect(() => {
    let vivo = true
    async function carregar() {
      const ob = lista(await api("/admin/painel"))
      const ini = diasDoPeriodo()[0]
      const por = await Promise.all(ob.map((o) =>
        api(`/empreendimentos/${o.id}/movimentacoes`, { params: { data_inicio: ini, por_pagina: 200 } })
          .then((r) => ({ o, itens: lista(r), total: r?.total ?? lista(r).length }))
          .catch(() => ({ o, itens: [], total: 0 }))))
      if (!vivo) return
      setObras(ob)
      setParcial(por.some((p) => p.total > p.itens.length))
      setMovs(por.flatMap((p) => p.itens.map((m) => ({ ...m, obra: p.o }))))
    }
    carregar().catch((e) => vivo && setErro(e.message))
    return () => { vivo = false }
  }, [])

  const r = useMemo(() => {
    const dias = diasDoPeriodo().map((dia) => ({ dia, entradas: 0, saidas: 0 }))
    const idx = Object.fromEntries(dias.map((d, i) => [d.dia, i]))
    let perdas = 0
    for (const m of movs) {
      if (m.estornada || m.tipo === "estorno") continue
      const i = idx[String(m.data).slice(0, 10)]
      if (i == null) continue
      if (m.tipo === "entrada") dias[i].entradas++
      else if (m.tipo === "saida") dias[i].saidas++
      else if (m.tipo === "perda") perdas++
    }
    const entradas = dias.reduce((s, d) => s + d.entradas, 0)
    const saidas = dias.reduce((s, d) => s + d.saidas, 0)
    const recentes = [...movs].sort((a, b) => new Date(b.lancado_em) - new Date(a.lancado_em)).slice(0, 8)
    return { dias, entradas, saidas, perdas, recentes }
  }, [movs])

  const totalItens = (obras || []).reduce((s, o) => s + o.itens_em_estoque, 0)
  const perdasMes = (obras || []).reduce((s, o) => s + o.perdas_no_mes, 0)
  const comPerdas = (obras || []).filter((o) => o.perdas_no_mes > 0).sort((a, b) => b.perdas_no_mes - a.perdas_no_mes)
  const maxPerdas = Math.max(1, ...comPerdas.map((o) => o.perdas_no_mes))

  return (
    <>
      <div className="pagina-topo">
        <div>
          <h1>Visão geral</h1>
          <p className="suave">Acompanhe o estoque e as movimentações de todas as obras em andamento.</p>
        </div>
        <button className="btn primario" onClick={() => setNova(true)} disabled={!obras?.length}><Plus aria-hidden /> Nova movimentação</button>
      </div>

      {erro && <p role="alert" className="erro">{erro}</p>}
      {!obras && !erro && <p role="status">Carregando…</p>}

      {obras && (<>
        <section className="kpis" aria-label="Indicadores">
          <div className="cartao kpi">
            <div className="kpi-topo"><span className="kpi-icone verde"><Package aria-hidden /></span></div>
            <span className="kpi-rotulo">Itens em estoque</span>
            <strong className="kpi-valor">{num(totalItens)}</strong>
            <span className="kpi-nota">somando todas as obras em andamento</span>
          </div>
          <div className="cartao kpi">
            <div className="kpi-topo"><span className="kpi-icone grafite"><ArrowLeftRight aria-hidden /></span></div>
            <span className="kpi-rotulo">Movimentações em {DIAS} dias</span>
            <strong className="kpi-valor">{num(r.entradas + r.saidas)}</strong>
            <span className="kpi-nota">{num(r.saidas)} saídas · {num(r.entradas)} entradas</span>
          </div>
          <div className={`cartao kpi ${perdasMes > 0 ? "destaque" : ""}`}>
            <div className="kpi-topo">
              <span className="kpi-icone ambar"><TriangleAlert aria-hidden /></span>
              {perdasMes > 0 && <span className="pilula atencao">Atenção</span>}
            </div>
            <span className="kpi-rotulo">Perdas no mês</span>
            <strong className="kpi-valor">{num(perdasMes)}</strong>
            <span className="kpi-nota">{comPerdas.length === 0 ? "nenhuma perda registrada" : `em ${comPerdas.length} ${comPerdas.length === 1 ? "obra" : "obras"}`}</span>
          </div>
          <div className="cartao kpi">
            <div className="kpi-topo"><span className="kpi-icone azul"><Building2 aria-hidden /></span></div>
            <span className="kpi-rotulo">Obras em andamento</span>
            <strong className="kpi-valor">{num(obras.length)}</strong>
            <span className="kpi-nota">com almoxarifado próprio</span>
          </div>
        </section>

        <div className="painel-grade">
          <section className="cartao" aria-labelledby="t-fluxo">
            <div className="cartao-cab">
              <div>
                <h2 id="t-fluxo">Fluxo de movimentações</h2>
                <p className="suave">Entradas e saídas registradas por dia, últimos {DIAS} dias</p>
              </div>
            </div>
            <Grafico dias={r.dias} />
            <dl className="resumo-grafico">
              <div><dt>Entradas no período</dt><dd>{num(r.entradas)}</dd></div>
              <div><dt>Saídas no período</dt><dd>{num(r.saidas)}</dd></div>
              <div><dt>Perdas no período</dt><dd>{num(r.perdas)}</dd></div>
            </dl>
            {parcial && <p className="suave">Mostrando as 200 movimentações mais recentes de cada obra.</p>}
          </section>

          <section className="cartao" aria-labelledby="t-alertas">
            <div className="cartao-cab">
              <div>
                <h2 id="t-alertas">Alertas de perdas</h2>
                <p className="suave">Obras com perdas registradas neste mês</p>
              </div>
              {comPerdas.length > 0 && <span className="pilula atencao">{comPerdas.length}</span>}
            </div>
            {comPerdas.length === 0 && <p className="vazio">Nenhuma perda registrada neste mês.</p>}
            <ul className="alertas">
              {comPerdas.map((o) => (
                <li key={o.id}>
                  <Link to={`/obras/${o.id}/historico?tipo=perda`} className="alerta-linha">
                    <span className="alerta-icone"><TriangleAlert aria-hidden /></span>
                    <span className="alerta-corpo">
                      <strong>{o.nome}</strong>
                      <span className="suave">{o.perdas_no_mes} {o.perdas_no_mes === 1 ? "perda" : "perdas"} no mês</span>
                      <span className="barra" aria-hidden><i style={{ width: `${(o.perdas_no_mes / maxPerdas) * 100}%` }} /></span>
                    </span>
                    <ChevronRight aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <Link to="/perdas-anormais" className="ver-todos">Ver perdas anormais <ChevronRight aria-hidden /></Link>
          </section>
        </div>

        <section className="cartao tabela-cartao" aria-labelledby="t-recentes">
          <div className="cartao-cab">
            <div>
              <h2 id="t-recentes">Movimentações recentes</h2>
              <p className="suave">Últimos lançamentos em todas as obras</p>
            </div>
          </div>
          {r.recentes.length === 0 ? <p className="vazio">Nenhuma movimentação nos últimos {DIAS} dias.</p> : (
            <div className="tabela-wrap">
              <table className="tabela">
                <thead>
                  <tr><th>Material</th><th>Tipo</th><th>Quantidade</th><th>Obra</th><th>Destino / origem</th><th>Data e hora</th></tr>
                </thead>
                <tbody>
                  {r.recentes.map((m) => (
                    <tr key={`${m.obra.id}-${m.id}`}>
                      <td data-label="Material">
                        <Link to={`/obras/${m.obra.id}/historico?item=${m.item_id}`} className="mat-celula">
                          <span className="mat-sigla" aria-hidden>{sigla(m.item)}</span>
                          <span><strong>{m.item}</strong><br /><span className="suave">{m.usuario}</span></span>
                        </Link>
                      </td>
                      <td data-label="Tipo"><span className={`tipo tipo-${m.tipo}`}>{ROTULO[m.tipo] ?? m.tipo}</span>{m.estornada && <span className="selo">Estornada</span>}</td>
                      <td data-label="Quantidade"><strong>{qtd(m.quantidade, m.unidade)}</strong></td>
                      <td data-label="Obra">{m.obra.nome}</td>
                      <td data-label="Destino / origem">{detalhe(m)}</td>
                      <td data-label="Data e hora">{dataHora(m.lancado_em)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <h2>Estoque por obra</h2>
        {obras.length === 0 && <p className="vazio">Nenhuma obra em andamento.</p>}
        <ul className="grade">
          {obras.map((o) => (
            <li key={o.id} className="cartao painel-obra">
              <strong>{o.nome}</strong>
              <span className="suave">{o.cidade || "Cidade não informada"}</span>
              <dl className="metricas">
                <div><dt>Itens em estoque</dt><dd>{num(o.itens_em_estoque)}</dd></div>
                <div className={o.perdas_no_mes > 0 ? "alerta" : ""}>
                  <dt>Perdas no mês</dt>
                  <dd>{o.perdas_no_mes > 0 && <TriangleAlert aria-hidden />} {num(o.perdas_no_mes)}</dd>
                </div>
              </dl>
              <div className="linha-acoes">
                <Link className="btn-link" to={`/obras/${o.id}`}>Ver saldo</Link>
                <Link className="btn-link" to={`/obras/${o.id}/historico`}>Histórico</Link>
              </div>
            </li>
          ))}
        </ul>
      </>)}

      <NovaMovimentacao key={nova ? "aberto" : "fechado"} aberto={nova} obras={obras ?? []} onClose={() => setNova(false)} />
    </>
  )
}
