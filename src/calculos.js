// Dinheiro: sempre em centavos (inteiro). Datas: sempre texto 'AAAA-MM-DD'.

// ---------- datas ----------
const p2 = n => String(n).padStart(2, '0')
const paraData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12) }
const paraTexto = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`
export const hoje = () => paraTexto(new Date())
export const agora = () => { const d = new Date(); return `${p2(d.getHours())}:${p2(d.getMinutes())}` }
export const somarDias = (s, n) => { const d = paraData(s); d.setDate(d.getDate() + n); return paraTexto(d) }
export const diasEntre = (a, b) => Math.round((paraData(b) - paraData(a)) / 864e5)
// diaBase mantém o vencimento original: 31/jan -> 28/fev -> 31/mar
export function somarMeses(s, n, diaBase = Number(s.slice(8))) {
  const [a, m] = s.split('-').map(Number)
  const ultimo = new Date(a, m - 1 + n + 1, 0, 12)
  return paraTexto(new Date(ultimo.getFullYear(), ultimo.getMonth(), Math.min(diaBase, ultimo.getDate()), 12))
}

// ---------- dinheiro ----------
export const formatar = (centavos, moeda = 'BRL') =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: moeda }).format(centavos / 100)
export const emBRL = (e, centavos, moeda) => Math.round(centavos * (moeda === 'BRL' ? 1 : e.cambio[moeda]))
// Calculadora: '10+5,50×2' -> 2100 centavos. × e ÷ antes de + e -. Nunca usar eval.
export function calcular(texto) {
  // ponto seguido de 3 algarismos é separador de milhar: '1.234,56' = 1234,56
  const t = texto.replace(/\.(?=\d{3}(?!\d))/g, '').replace(/,/g, '.').match(/\d+\.?\d*|[+\-×÷]/g) || []
  while (t.length && /^[+\-×÷]$/.test(t.at(-1))) t.pop()
  const termos = []
  let sinal = 1
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '+' || t[i] === '-') { sinal = t[i] === '-' ? -1 : 1; continue }
    if (t[i] === '×') termos[termos.length - 1] *= Number(t[++i])
    else if (t[i] === '÷') termos[termos.length - 1] /= Number(t[++i])
    else { termos.push(sinal * Number(t[i])); sinal = 1 }
  }
  const total = Math.round(termos.reduce((s, v) => s + v, 0) * 100)
  return Number.isFinite(total) ? total : 0
}

// ---------- contas e saldo ----------
export const conta = (e, id) => e.contas.find(c => c.id === id)
export function saldoConta(e, id, ate = '9999-12-31') {
  return e.registros.filter(r => r.data <= ate).reduce((s, r) => {
    if (r.contaId === id) s += r.tipo === 'receita' ? r.valor : -r.valor
    if (r.tipo === 'transferencia' && r.contaDestinoId === id) s += r.valorDestino ?? r.valor
    return s
  }, conta(e, id).saldoInicial)
}
export const saldoTotal = (e, ate) =>
  e.contas.reduce((s, c) => s + emBRL(e, saldoConta(e, c.id, ate), c.moeda), 0)

// ---------- estatísticas ----------
// Transferências e movimentos de dívida mexem no saldo, mas não são receita nem despesa.
export const contaComoGasto = r => r.tipo !== 'transferencia' && !r.dividaId
export const valorRegistro = (e, r) => emBRL(e, r.valor, conta(e, r.contaId).moeda)
export const registrosEm = (e, { inicio, fim }) =>
  e.registros.filter(r => contaComoGasto(r) && r.data >= inicio && r.data <= fim)
export const somar = (e, registros, tipo) =>
  registros.filter(r => r.tipo === tipo).reduce((s, r) => s + valorRegistro(e, r), 0)

// Períodos: 7D, 30D, 12S, 6M, 1A. Inclui o dia de hoje (30D = 31 dias).
const recuar = { '7D': s => somarDias(s, -7), '30D': s => somarDias(s, -30), '12S': s => somarDias(s, -84), '6M': s => somarMeses(s, -6), '1A': s => somarMeses(s, -12) }
export function periodo(chave, ref = hoje()) {
  const inicio = recuar[chave](ref), dias = diasEntre(inicio, ref) + 1
  return {
    inicio, fim: ref, dias,
    anterior: { inicio: somarDias(inicio, -dias), fim: somarDias(inicio, -1) },
    anoPassado: { inicio: somarMeses(inicio, -12), fim: somarMeses(ref, -12) },
    proximo: { inicio: ref, fim: somarDias(ref, dias - 1) },
  }
}
// null aparece na tela como "—"
export const variacao = (atual, antes) => antes ? Math.round((atual - antes) / Math.abs(antes) * 100) : null

// ---------- pagamentos planejados ----------
const passo = (p, data) => p.unidade === 'dia' ? somarDias(data, p.intervalo)
  : p.unidade === 'semana' ? somarDias(data, 7 * p.intervalo)
  : somarMeses(data, p.intervalo * (p.unidade === 'ano' ? 12 : 1), p.diaBase)
export const proximaData = p => p.unidade ? passo(p, p.proxima) : null // null: era único, pode sair da lista
// Vencidos e não confirmados contam a partir de "hoje": continuam pendentes.
export function ocorrencias(p, inicio, fim, ref = hoje()) {
  const datas = []
  for (let d = p.proxima; d && d <= fim; d = p.unidade ? passo(p, d) : null) {
    const efetiva = d < ref ? ref : d
    if (efetiva >= inicio && efetiva <= fim) datas.push(d)
  }
  return datas
}
export const valorPlanejado = (e, p) => emBRL(e, p.valor, conta(e, p.contaId).moeda)

// ---------- orçamentos ----------
export function periodoOrcamento(o, desloc = 0, ref = hoje()) {
  if (o.periodo === 'unica') return { inicio: o.inicio, fim: o.fim }
  if (o.periodo === 'semanal') {
    const inicio = somarDias(ref, -((paraData(ref).getDay() + 6) % 7) + 7 * desloc) // segunda-feira
    return { inicio, fim: somarDias(inicio, 6) }
  }
  const meses = o.periodo === 'anual' ? 12 : 1
  const inicio = somarMeses(o.periodo === 'anual' ? ref.slice(0, 4) + '-01-01' : ref.slice(0, 7) + '-01', meses * desloc)
  return { inicio, fim: somarDias(somarMeses(inicio, meses), -1) }
}
// categoria 'comida' cobre também 'comida/mercado'. Lista vazia = todas.
const casa = (lista, valor) => !lista.length || lista.some(x => valor === x || valor?.startsWith(x + '/'))
const serveAo = o => x => x.tipo === 'despesa' && casa(o.categorias, x.categoria) && casa(o.contas, x.contaId) &&
  (!o.etiquetas.length || o.etiquetas.some(t => x.etiquetas?.includes(t)))
export const registrosOrcamento = (e, o, desloc = 0, ref = hoje()) =>
  registrosEm(e, periodoOrcamento(o, desloc, ref)).filter(serveAo(o))
export function situacaoOrcamento(e, o, desloc = 0, ref = hoje()) {
  const per = periodoOrcamento(o, desloc, ref), limite = emBRL(e, o.valor, o.moeda)
  const serve = serveAo(o)
  const gasto = somar(e, registrosOrcamento(e, o, desloc, ref), 'despesa')
  const aVencer = e.planejados.filter(serve).reduce((s, p) => s + ocorrencias(p, per.inicio, per.fim, ref).length * valorPlanejado(e, p), 0)
  const previsto = gasto + aVencer
  return { ...per, limite, gasto, previsto, restante: limite - gasto, status: gasto > limite ? 'excedido' : previsto > limite ? 'tendendo' : 'dentro' }
}

// ---------- previsão de saldo ----------
// Gasto/receita esperados = o que aconteceu no período anterior sem vir de pagamento planejado.
export function previsaoSaldo(e, chave, ref = hoje()) {
  const per = periodo(chave, ref), inicial = saldoTotal(e, ref)
  const planejados = e.planejados.filter(p => p.tipo !== 'transferencia').reduce((s, p) =>
    s + ocorrencias(p, per.proximo.inicio, per.proximo.fim, ref).length * valorPlanejado(e, p) * (p.tipo === 'receita' ? 1 : -1), 0)
  const base = registrosEm(e, per).filter(r => !r.planejadoId)
  const gasto = -somar(e, base, 'despesa'), receita = somar(e, base, 'receita')
  return { inicial, planejados, gasto, receita, final: inicial + planejados + gasto + receita }
}

// ---------- dívidas ----------
export const restanteDivida = (e, d) => d.valor -
  e.registros.filter(r => r.dividaId === d.id && r.dividaPapel === 'pagamento').reduce((s, r) => s + valorRegistro(e, r), 0)

// ---------- exclusões e resumos ----------
export const subtotal = (e, contas) => contas.reduce((s, c) => s + emBRL(e, saldoConta(e, c.id), c.moeda), 0)
export const doRegistro = (r, contaId) => r.contaId === contaId || r.contaDestinoId === contaId
export function excluirRegistro(e, id) {
  const antigo = e.registros.find(r => r.id === id)
  e.registros = e.registros.filter(r => r.id !== id)
  e.garantias = e.garantias.filter(g => g.registroId !== id)
  if (antigo?.dividaPapel === 'pagamento') atualizarDivida(e, antigo.dividaId)
}
export function excluirConta(e, id) {
  // transferências apagadas não podem mudar o saldo das outras contas
  const outras = e.contas.filter(c => c.id !== id).map(c => [c, saldoConta(e, c.id)])
  e.registros.filter(r => doRegistro(r, id)).forEach(r => excluirRegistro(e, r.id))
  outras.forEach(([c, antes]) => { c.saldoInicial += antes - saldoConta(e, c.id) })
  e.contas = e.contas.filter(c => c.id !== id)
  e.planejados = e.planejados.filter(p => !doRegistro(p, id))
  e.modelos = e.modelos.filter(m => !doRegistro(m, id))
  e.orcamentos.forEach(o => { if (o.contas.length > 1) o.contas = o.contas.filter(c => c !== id) })
}
// orçamentos que passaram a "tendendo" ou "excedido" e têm o aviso ligado
export const orcamentosPiorados = (antes, depois, ref = hoje()) => depois.orcamentos.flatMap(o => {
  const { status } = situacaoOrcamento(depois, o, 0, ref)
  const avisar = status === 'excedido' ? o.avisarExcedido : status === 'tendendo' && o.avisarTendencia
  return avisar && status !== situacaoOrcamento(antes, o, 0, ref).status ? [{ nome: o.nome, status }] : []
})

// ---------- confirmar ou pular um pagamento planejado ----------
export const moedasDiferentes = (e, v) => v.tipo === 'transferencia' && !!v.contaDestinoId &&
  conta(e, v.contaId)?.moeda !== conta(e, v.contaDestinoId)?.moeda
export function avancar(e, id) {
  const p = e.planejados.find(x => x.id === id)
  if (!p) return
  const proxima = proximaData(p)
  if (proxima) p.proxima = proxima
  else e.planejados = e.planejados.filter(x => x !== p) // era de uma vez só
}
export const registroDoPlanejado = (p, data = hoje(), hora = agora()) => ({
  tipo: p.tipo, valor: p.valor, contaId: p.contaId, contaDestinoId: p.contaDestinoId ?? '', categoria: p.categoria ?? '',
  nota: p.nome, etiquetas: [...(p.etiquetas ?? [])], beneficiario: '', data, hora,
  pagamento: 'debito', status: 'compensado', local: '', anexos: [], planejadoId: p.id,
})
export function confirmarPlanejado(e, id, registroId, data, hora) {
  const p = e.planejados.find(x => x.id === id)
  if (!p) return
  e.registros.push({ id: registroId, ...registroDoPlanejado(p, data, hora) })
  avancar(e, id)
}
export const vencidos = (e, ref = hoje()) => e.planejados.filter(p => p.proxima <= ref)

export const porcento = (parte, todo) => todo > 0 ? Math.round(parte / todo * 100) : 0
export function totalOrcamentos(situacoes) {
  const soma = campo => situacoes.reduce((s, x) => s + x[campo], 0)
  return { limite: soma('limite'), gasto: soma('gasto'), restante: soma('restante') }
}
// guardar (valor positivo) ou retirar (negativo); a meta não mexe nas contas
export const guardarNaMeta = (e, id, valor) => {
  const m = e.metas.find(x => x.id === id)
  m.guardado = Math.max(0, m.guardado + valor)
}

// ---------- dívidas: registros ligados ----------
// emprestar sai da conta e o pagamento volta; pegar emprestado é o contrário
const tipoNaDivida = (d, papel) => (d.sentido === 'emprestei') === (papel === 'inicial') ? 'despesa' : 'receita'
export function registroDeDivida(d, papel, { id, valor, contaId, data }, hora = agora()) {
  const tipo = tipoNaDivida(d, papel)
  const nota = papel === 'pagamento' ? `Pagamento: ${d.pessoa}` : d.sentido === 'emprestei' ? `Emprestei para ${d.pessoa}` : `Peguei com ${d.pessoa}`
  return {
    id, tipo, valor, contaId, contaDestinoId: '', categoria: tipo === 'receita' ? 'receita' : 'outros', nota, etiquetas: [], beneficiario: '',
    data, hora, pagamento: 'transferencia', status: 'compensado', local: '', anexos: [], dividaId: d.id, dividaPapel: papel,
  }
}
// fecha quando não falta nada e reabre se um pagamento sair
export function atualizarDivida(e, id) {
  const d = e.dividas.find(x => x.id === id)
  if (d) d.fechada = restanteDivida(e, d) <= 0
}
export function excluirDivida(e, id) {
  e.registros.filter(r => r.dividaId === id).forEach(r => excluirRegistro(e, r.id))
  e.dividas = e.dividas.filter(d => d.id !== id)
}
export const faltaNasDividas = (e, lista) => lista.reduce((s, d) => s + Math.max(0, restanteDivida(e, d)), 0)

// ---------- listas de compras ----------
export const totalLista = l => l.itens.reduce((s, i) => s + i.preco, 0)
export const itensOrdenados = itens => [...itens.filter(i => !i.feito), ...itens.filter(i => i.feito)]
export function moverItem(itens, id, paraId) {
  const lista = [...itens], de = lista.findIndex(i => i.id === id), para = lista.findIndex(i => i.id === paraId)
  if (de >= 0 && para >= 0) lista.splice(para, 0, ...lista.splice(de, 1))
  return lista
}

// ---------- séries e resumos das estatísticas ----------
// Map.groupBy não existe em celulares mais antigos
const agrupar = (lista, chaveDe) => lista.reduce((m, x) => m.set(chaveDe(x), [...(m.get(chaveDe(x)) ?? []), x]), new Map())
export const acumular = valores => valores.reduce((lista, v) => [...lista, (lista.at(-1) ?? 0) + v], [])
const dias = (inicio, n) => Array.from({ length: n }, (_, i) => somarDias(inicio, i))
// saldo de cada dia, passando uma vez só pelos registros
export function serieSaldo(e, inicio, fim, contas = e.contas) {
  const saldos = new Map(contas.map(c => [c.id, saldoConta(e, c.id, somarDias(inicio, -1))]))
  const porDia = agrupar(e.registros.filter(r => r.data >= inicio && r.data <= fim), r => r.data)
  return dias(inicio, diasEntre(inicio, fim) + 1).map(data => {
    for (const r of porDia.get(data) ?? []) {
      if (saldos.has(r.contaId)) saldos.set(r.contaId, saldos.get(r.contaId) + (r.tipo === 'receita' ? r.valor : -r.valor))
      if (r.tipo === 'transferencia' && saldos.has(r.contaDestinoId)) saldos.set(r.contaDestinoId, saldos.get(r.contaDestinoId) + (r.valorDestino ?? r.valor))
    }
    return { data, total: contas.reduce((s, c) => s + emBRL(e, saldos.get(c.id), c.moeda), 0) }
  })
}
// pedaços do período para os gráficos: dias, semanas ou meses
export function baldes(chave, per) {
  if (chave === '7D' || chave === '30D') return dias(per.inicio, per.dias).map(d => ({ inicio: d, fim: d }))
  const lista = []
  for (let inicio = per.inicio; inicio <= per.fim;) {
    const prox = chave === '12S' ? somarDias(inicio, 7) : somarMeses(inicio.slice(0, 7) + '-01', 1)
    const fim = somarDias(prox, -1)
    lista.push({ inicio, fim: fim > per.fim ? per.fim : fim })
    inicio = prox
  }
  return lista
}
export function fluxo(e, intervalo) {
  const rs = registrosEm(e, intervalo), receita = somar(e, rs, 'receita'), despesa = somar(e, rs, 'despesa')
  return { receita, despesa, saldo: receita - despesa }
}
// acumulado dia a dia; tipo: 'saldo' (receita - despesa), 'receita' ou 'despesa'
export function serieAcumulada(e, inicio, n, tipo) {
  const porDia = agrupar(registrosEm(e, { inicio, fim: somarDias(inicio, n - 1) }), r => r.data)
  return acumular(dias(inicio, n).map(d => {
    const rs = porDia.get(d) ?? []
    return tipo === 'saldo' ? somar(e, rs, 'receita') - somar(e, rs, 'despesa') : somar(e, rs, tipo)
  }))
}
// soma por chave (categoria, etiqueta...). Um registro pode ter várias chaves.
export function somaPor(e, registros, chavesDe) {
  const soma = new Map()
  for (const r of registros) for (const k of chavesDe(r)) soma.set(k, (soma.get(k) ?? 0) + valorRegistro(e, r))
  return [...soma].sort((a, b) => b[1] - a[1])
}
export const maiores = (e, registros, n) => [...registros].sort((a, b) => valorRegistro(e, b) - valorRegistro(e, a)).slice(0, n)
export function tabelaFluxo(e, per) {
  const rs = registrosEm(e, per)
  return ['receita', 'despesa'].map(tipo => {
    const contagem = rs.filter(r => r.tipo === tipo).length, total = somar(e, rs, tipo)
    return { tipo, contagem, total, porDia: Math.round(total / per.dias), porRegistro: contagem ? Math.round(total / contagem) : 0 }
  })
}
export const ocorrenciasPlanejadas = (e, inicio, fim, ref = hoje()) =>
  e.planejados.flatMap(p => ocorrencias(p, inicio, fim, ref).map(data => ({ p, data, valor: valorPlanejado(e, p) })))
    .sort((a, b) => a.data.localeCompare(b.data))
export const saldoPorMoeda = e => [...agrupar(e.contas, c => c.moeda)].map(([moeda, contas]) =>
  ({ moeda, original: contas.reduce((s, c) => s + saldoConta(e, c.id), 0), reais: subtotal(e, contas) }))

// ---------- crédito e ativos ----------
const usado = saldo => Math.max(0, -saldo)
export function usoDoLimite(e) {
  const contas = e.contas.filter(c => c.limite > 0)
  const limite = contas.reduce((s, c) => s + emBRL(e, c.limite, c.moeda), 0)
  const gasto = contas.reduce((s, c) => s + usado(emBRL(e, saldoConta(e, c.id), c.moeda)), 0)
  return { limite, usado: gasto, disponivel: Math.max(0, limite - gasto), pct: porcento(gasto, limite) }
}
export const usoPorConta = (e, per) => e.contas.filter(c => c.limite > 0).map(c => {
  const usos = serieSaldo(e, per.inicio, per.fim, [c]).map(d => usado(d.total))
  const limite = emBRL(e, c.limite, c.moeda)
  return { conta: c, medio: porcento(usos.reduce((s, v) => s + v, 0) / usos.length, limite), maximo: porcento(Math.max(...usos), limite) }
})
export const DIVIDAS_RECORRENTES = ['moradia/financiamento', 'veiculo/financiamento', 'financeiras/juros']
export function dividaRenda(e, per) {
  const rs = registrosEm(e, per), renda = somar(e, rs, 'receita')
  const porTipo = DIVIDAS_RECORRENTES.map(c => [c, somar(e, rs.filter(r => r.categoria === c), 'despesa')])
  const total = porTipo.reduce((s, x) => s + x[1], 0)
  return { renda, total, porTipo, pct: renda ? porcento(total, renda) : null }
}
export function ativos(e, per) {
  const emReais = (c, ate) => emBRL(e, saldoConta(e, c.id, ate), c.moeda)
  const positivos = e.contas.reduce((s, c) => s + Math.max(0, emReais(c)), 0)
  const contas = e.contas.filter(c => c.tipo === 'investimento').map(c =>
    ({ conta: c, saldo: emReais(c), variacao: variacao(emReais(c), emReais(c, per.anterior.fim)) }))
  const investido = contas.reduce((s, x) => s + Math.max(0, x.saldo), 0)
  return { investido, outros: positivos - investido, pct: porcento(investido, positivos), contas }
}

// ---------- início ----------
// o que o sino mostra: pagamentos vencidos ou de hoje e orçamentos estourando
export const alertas = (e, ref = hoje()) => ({
  pagamentos: [...vencidos(e, ref)].sort((a, b) => a.proxima.localeCompare(b.proxima)),
  orcamentos: orcamentosAtuais(e, ref).filter(x => x.s.status !== 'dentro'),
})
export const orcamentosAtuais = (e, ref = hoje()) => e.orcamentos
  .filter(o => o.periodo !== 'unica' || (o.inicio <= ref && ref <= o.fim))
  .map(o => ({ o, s: situacaoOrcamento(e, o, 0, ref) }))
export function moverCartao(painel, id, passo) {
  const lista = [...painel], de = lista.indexOf(id), para = de + passo
  if (de >= 0 && para >= 0 && para < lista.length) [lista[de], lista[para]] = [lista[para], lista[de]]
  return lista
}

// ---------- categorias ----------
// ficam sempre: o app usa como reserva ou nos cartões de dívidas
export const CATEGORIAS_FIXAS = ['outros', 'receita', 'moradia', 'veiculo', 'financeiras', ...DIVIDAS_RECORRENTES]
export function categoriaValida(e, id, reserva = 'outros') {
  const [g, s] = (id ?? '').split('/')
  const grupo = e.categorias.find(x => x.id === g)
  return grupo && (!s || grupo.subs.some(x => x.id === s)) ? id : reserva
}
// para onde vai o que usava a categoria excluída: a principal dela, ou "Outros"/"Receita"
export const destinoCategoria = (e, id) => id.includes('/') ? id.split('/')[0]
  : e.categorias.find(x => x.id === id)?.receita ? 'receita' : 'outros'
const usa = (valor, id) => valor === id || !!valor?.startsWith(id + '/')
export const usoDaCategoria = (e, id) => [...e.registros, ...e.planejados, ...e.modelos].filter(x => usa(x.categoria, id)).length +
  e.orcamentos.filter(o => o.categorias.some(c => usa(c, id))).length
export function excluirCategoria(e, id) {
  if (CATEGORIAS_FIXAS.includes(id)) return
  const destino = destinoCategoria(e, id), [g, s] = id.split('/')
  for (const x of [...e.registros, ...e.planejados, ...e.modelos]) if (usa(x.categoria, id)) x.categoria = destino
  for (const o of e.orcamentos) o.categorias = [...new Set(o.categorias.map(c => usa(c, id) ? destino : c))]
  if (s) {
    const grupo = e.categorias.find(x => x.id === g)
    grupo.subs = grupo.subs.filter(x => x.id !== s)
  } else e.categorias = e.categorias.filter(x => x.id !== g)
}
