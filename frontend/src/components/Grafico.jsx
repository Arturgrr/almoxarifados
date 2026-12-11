// Gráfico de linhas (entradas × saídas por dia) em SVG puro, sem biblioteca.
// A série de saídas é tracejada para não depender só da cor (RNF08).
const L = 640, A = 230, ml = 34, mr = 12, mt = 10, mb = 26

// Curva suave (Catmull-Rom convertida em Bézier)
function suave(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`
  }
  return d
}

const rotuloDia = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`

export default function Grafico({ dias }) {
  if (!dias || dias.length < 2) return null
  const max = Math.max(1, ...dias.flatMap((d) => [d.entradas, d.saidas]))
  const passo = Math.max(1, Math.ceil(max / 4))
  const topo = passo * 4
  const x = (i) => ml + (i * (L - ml - mr)) / (dias.length - 1)
  const y = (v) => mt + (A - mt - mb) * (1 - v / topo)
  const serie = (k) => dias.map((d, i) => [x(i), y(d[k])])
  const linhaE = suave(serie("entradas"))
  const linhaS = suave(serie("saidas"))
  const base = y(0)
  const areaE = `${linhaE} L${x(dias.length - 1)},${base} L${x(0)},${base} Z`
  const totE = dias.reduce((s, d) => s + d.entradas, 0)
  const totS = dias.reduce((s, d) => s + d.saidas, 0)
  const marcas = [0, 7, 14, 21, dias.length - 1]

  return (
    <div className="grafico">
      <div className="legenda" aria-hidden>
        <span><i /> Entradas</span>
        <span><i className="tracejado" /> Saídas</span>
      </div>
      <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Gráfico de linhas dos últimos ${dias.length} dias: ${totE} entradas e ${totS} saídas registradas.`}>
        <defs>
          <linearGradient id="gradEntradas" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#01a583" stopOpacity=".22" />
            <stop offset="1" stopColor="#01a583" stopOpacity="0" />
          </linearGradient>
          <clipPath id="areaGrafico"><rect x={ml} y={mt} width={L - ml - mr} height={A - mt - mb} /></clipPath>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={ml} x2={L - mr} y1={y(i * passo)} y2={y(i * passo)} stroke="#e5e7ec" strokeDasharray={i === 0 ? "0" : "3 4"} />
            <text x={ml - 8} y={y(i * passo) + 4} textAnchor="end" fontSize="11" fill="#5e6070">{i * passo}</text>
          </g>
        ))}
        {marcas.map((i) => (
          <text key={i} x={x(i)} y={A - 6} textAnchor={i === 0 ? "start" : i === dias.length - 1 ? "end" : "middle"} fontSize="11" fill="#5e6070">{rotuloDia(dias[i].dia)}</text>
        ))}
        <g clipPath="url(#areaGrafico)">
          <path d={areaE} fill="url(#gradEntradas)" />
          <path d={linhaE} fill="none" stroke="#01a583" strokeWidth="2.5" strokeLinecap="round" />
          <path d={linhaS} fill="none" stroke="#262630" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 5" />
        </g>
      </svg>
    </div>
  )
}
