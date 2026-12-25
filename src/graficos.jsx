import { useState } from 'react'
import { formatar } from './calculos.js'

const L = 320, A = 150
export const SemDados = () => <p className="sem-dados">Sem registros neste período</p>

// no máximo 4 rótulos no eixo de baixo
const Eixo = ({ rotulos }) => {
  const n = Math.min(4, rotulos.length)
  const indices = Array.from({ length: n }, (_, i) => n === 1 ? 0 : Math.round(i * (rotulos.length - 1) / (n - 1)))
  return <div className="eixo" aria-hidden>{indices.map(i => <span key={i}>{rotulos[i]}</span>)}</div>
}
function useToque(n, centrado) {
  const [sel, setSel] = useState(null)
  const tocar = ev => {
    const r = ev.currentTarget.getBoundingClientRect()
    const x = (ev.clientX - r.left) / r.width
    setSel(Math.max(0, Math.min(n - 1, centrado ? Math.floor(x * n) : Math.round(x * (n - 1)))))
  }
  return [sel !== null && sel < n ? sel : null, tocar]
}

export function Rosca({ fatias, centro }) {
  const validas = fatias.filter(f => f.valor > 0)
  const total = validas.reduce((s, f) => s + f.valor, 0)
  if (!total) return <SemDados />
  const pct = f => Math.round(f.valor / total * 100)
  let inicio = 0
  return (
    <>
      <svg className="rosca" viewBox="0 0 42 42" role="img" aria-label={validas.map(f => `${f.rotulo}: ${formatar(f.valor)}, ${pct(f)}%`).join('; ')}>
        {validas.map(f => {
          const parte = f.valor / total * 100, de = inicio
          inicio += parte
          return <circle key={f.rotulo} cx="21" cy="21" r="15.915" fill="none" stroke={f.cor} strokeWidth="7"
            strokeDasharray={validas.length > 1 ? `${Math.max(parte - .7, .2)} ${100 - Math.max(parte - .7, .2)}` : undefined} strokeDashoffset={25 - de} />
        })}
        {centro && <text x="21" y="22.5" textAnchor="middle">{centro}</text>}
      </svg>
      <ul className="legenda">
        {validas.map(f => <li key={f.rotulo}><i style={{ background: f.cor }} /><span>{f.rotulo}</span><span className="valor">{formatar(f.valor)} · {pct(f)}%</span></li>)}
      </ul>
    </>
  )
}

// itens: { rotulo, partes: [{ valor, cor, nome }], texto }. "deitadas" é para nomes compridos.
export function Barras({ itens, deitadas }) {
  const [sel, tocar] = useToque(itens.length, true)
  const soma = i => i.partes.reduce((s, p) => s + p.valor, 0)
  if (!itens.some(i => i.partes.some(p => p.valor))) return <SemDados />
  const texto = i => i.texto ?? formatar(soma(i))
  const resumo = itens.filter(i => soma(i)).map(i => `${i.rotulo}: ${texto(i)}`).join('; ')
  const maximo = Math.max(0, ...itens.map(soma)), minimo = Math.min(0, ...itens.map(soma))
  if (deitadas) {
    const maior = Math.max(maximo, -minimo)
    return (
      <div className="deitadas" role="img" aria-label={resumo}>
        {itens.map(i => (
          <div key={i.rotulo}>
            <div className="par"><span>{i.rotulo}</span><span>{texto(i)}</span></div>
            <div className="trilho"><span style={{ width: `${Math.abs(soma(i)) / maior * 100}%`, background: i.partes[0].cor }} /></div>
          </div>
        ))}
      </div>
    )
  }
  const faixa = maximo - minimo, zero = maximo / faixa * A, passo = L / itens.length
  return (
    <>
      <p className="dica" aria-live="polite">{sel === null ? 'Toque em uma barra para ver o valor' :
        `${itens[sel].rotulo}: ${itens[sel].partes.length > 1 ? itens[sel].partes.map(p => `${p.nome} ${formatar(p.valor)}`).join(', ') : texto(itens[sel])}`}</p>
      <small aria-hidden>{formatar(maximo)}</small>
      <svg className="grafico" viewBox={`0 0 ${L} ${A}`} preserveAspectRatio="none" role="img" aria-label={resumo} onPointerDown={tocar}>
        {itens.map((item, i) => {
          let base = zero
          return item.partes.map((p, j) => {
            const h = Math.abs(p.valor) / faixa * A
            const y = p.valor >= 0 ? base - h : base
            if (p.valor >= 0) base -= h
            return h > 0 && <rect key={`${i}-${j}`} x={i * passo + 1} width={Math.max(passo - 2, 1)} y={y} height={Math.max(h - (j ? 1 : 0), 1)} rx="1.5"
              fill={p.cor} opacity={sel === null || sel === i ? 1 : .45} />
          })
        })}
        <line x1="0" x2={L} y1={zero} y2={zero} className="zero" />
      </svg>
      {minimo < 0 && <small aria-hidden>{formatar(minimo)}</small>}
      <Eixo rotulos={itens.map(i => i.rotulo)} />
    </>
  )
}

// series: { nome, valores, cor, traco }
export function Linha({ rotulos, series }) {
  const [sel, tocar] = useToque(rotulos.length)
  const todos = series.flatMap(s => s.valores)
  if (!todos.some(v => v)) return <SemDados />
  const maximo = Math.max(...todos), minimo = Math.min(...todos), faixa = maximo - minimo || 1
  const x = i => rotulos.length > 1 ? i / (rotulos.length - 1) * (L - 8) + 4 : L / 2
  const y = v => A - 6 - (v - minimo) / faixa * (A - 12)
  return (
    <>
      <p className="dica" aria-live="polite">{sel === null ? 'Toque no gráfico para ver o valor' :
        `${rotulos[sel]}: ${series.map(s => (series.length > 1 ? s.nome + ' ' : '') + formatar(s.valores[sel])).join(' · ')}`}</p>
      <small aria-hidden>{formatar(maximo)}</small>
      <svg className="grafico" viewBox={`0 0 ${L} ${A}`} role="img" onPointerDown={tocar}
        aria-label={series.map(s => `${s.nome}: de ${formatar(s.valores[0])} a ${formatar(s.valores.at(-1))}`).join('; ')}>
        {series.map(s => <polyline key={s.nome} fill="none" stroke={s.cor} strokeWidth="2" strokeDasharray={s.traco} points={s.valores.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />)}
        {sel !== null && <>
          <line x1={x(sel)} x2={x(sel)} y1="0" y2={A} className="zero" />
          {series.map(s => <circle key={s.nome} cx={x(sel)} cy={y(s.valores[sel])} r="4" fill={s.cor} />)}
        </>}
      </svg>
      <small aria-hidden>{formatar(minimo)}</small>
      <Eixo rotulos={rotulos} />
      {series.length > 1 && <ul className="legenda linhas">{series.map(s => <li key={s.nome}>
        <svg width="24" height="8" aria-hidden><line x1="0" x2="24" y1="4" y2="4" stroke={s.cor} strokeWidth="3" strokeDasharray={s.traco} /></svg>{s.nome}</li>)}</ul>}
    </>
  )
}
