import test from 'node:test'
import assert from 'node:assert/strict'
import * as c from './calculos.js'

const REF = '2026-12-25'
const e = {
  cambio: { USD: 5 },
  contas: [
    { id: 'din', moeda: 'BRL', tipo: 'dinheiro', saldoInicial: 0 },
    { id: 'a', moeda: 'BRL', tipo: 'corrente', saldoInicial: 40000 },
    { id: 'b', moeda: 'BRL', tipo: 'corrente', saldoInicial: 60000 },
  ],
  registros: [
    { id: '1', tipo: 'receita', valor: 80000, contaId: 'din', categoria: 'receita', data: REF },
    { id: '2', tipo: 'despesa', valor: 5000, contaId: 'din', categoria: 'comida/mercado', data: REF },
  ],
  planejados: [{ id: 'p', tipo: 'despesa', valor: 2900, contaId: 'a', categoria: 'comunicacao/apps', proxima: REF, intervalo: 1, unidade: 'mes', diaBase: 25 }],
}
const orc = { periodo: 'mensal', valor: 80000, moeda: 'BRL', categorias: [], contas: [], etiquetas: [] }

test('datas', () => {
  assert.equal(c.somarDias('2026-12-31', 1), '2027-01-01')
  assert.equal(c.somarMeses('2027-01-31', 1), '2027-02-28')
  assert.equal(c.somarMeses('2027-02-28', 1, 31), '2027-03-31')
  assert.equal(c.somarMeses('2026-12-25', -12), '2025-12-25')
})
test('calculadora', () => {
  assert.equal(c.calcular('10+5,50×2'), 2100)
  assert.equal(c.calcular('100÷4-5'), 2000)
  assert.equal(c.calcular('0,1+0,2'), 30)
  assert.equal(c.calcular('12+'), 1200)
  assert.equal(c.calcular('5÷0'), 0)
  assert.equal(c.calcular(''), 0)
})
test('saldo e variação', () => {
  const p = c.periodo('30D', REF)
  assert.equal(p.dias, 31)
  assert.equal(p.inicio, '2026-11-25')
  assert.equal(c.saldoTotal(e), 175000)
  assert.equal(c.variacao(c.saldoTotal(e), c.saldoTotal(e, p.anterior.fim)), 75)
  assert.equal(c.variacao(100, 0), null)
})
test('médias da tabela de fluxo de caixa', () => {
  const p = c.periodo('30D', REF), rs = c.registrosEm(e, p)
  assert.equal(Math.round(c.somar(e, rs, 'receita') / p.dias), 2581)
  assert.equal(Math.round(c.somar(e, rs, 'despesa') / p.dias), 161)
})
test('orçamento: gasto 6%, previsto 10%', () => {
  const s = c.situacaoOrcamento(e, orc, 0, REF)
  assert.deepEqual([s.inicio, s.fim], ['2026-12-01', '2026-12-31'])
  assert.equal(Math.round(s.gasto / s.limite * 100), 6)
  assert.equal(Math.round(s.previsto / s.limite * 100), 10)
  assert.equal(s.restante, 75000)
  assert.equal(s.status, 'dentro')
  assert.equal(c.situacaoOrcamento(e, { ...orc, valor: 6000 }, 0, REF).status, 'tendendo')
  assert.equal(c.situacaoOrcamento(e, { ...orc, valor: 4000 }, 0, REF).status, 'excedido')
  assert.equal(c.situacaoOrcamento(e, { ...orc, categorias: ['comida'] }, 0, REF).previsto, 5000)
  assert.equal(c.situacaoOrcamento(e, orc, -1, REF).gasto, 0)
})
test('semana começa na segunda', () => {
  assert.deepEqual(c.periodoOrcamento({ periodo: 'semanal' }, 0, REF), { inicio: '2026-12-21', fim: '2026-12-27' })
  assert.deepEqual(c.periodoOrcamento({ periodo: 'anual' }, 1, REF), { inicio: '2027-01-01', fim: '2027-12-31' })
})
test('planejado atrasado continua pendente e o dia 31 não se perde', () => {
  const p = { proxima: '2027-01-31', intervalo: 1, unidade: 'mes', diaBase: 31 }
  assert.deepEqual(c.ocorrencias(p, '2027-01-01', '2027-04-30', '2027-01-01'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  assert.equal(c.ocorrencias({ ...p, proxima: '2027-01-10', unidade: null }, '2027-02-01', '2027-02-28', '2027-02-05').length, 1)
})
test('transferência e dívida mexem no saldo, não nas estatísticas', () => {
  const x = structuredClone(e)
  x.contas.push({ id: 'usd', moeda: 'USD', saldoInicial: 0 })
  x.registros.push({ tipo: 'transferencia', valor: 10000, contaId: 'a', contaDestinoId: 'usd', valorDestino: 2000, data: REF })
  x.registros.push({ tipo: 'despesa', valor: 30000, contaId: 'b', data: REF, dividaId: 'd', dividaPapel: 'inicial' })
  x.registros.push({ tipo: 'receita', valor: 10000, contaId: 'b', data: REF, dividaId: 'd', dividaPapel: 'pagamento' })
  assert.equal(c.saldoTotal(x), 155000)
  assert.equal(c.somar(x, c.registrosEm(x, c.periodo('30D', REF)), 'despesa'), 5000)
  assert.equal(c.restanteDivida(x, { id: 'd', valor: 30000 }), 20000)
})
test('previsão de saldo', () => {
  const s = c.previsaoSaldo(e, '30D', REF)
  assert.equal(s.planejados, -2900)
  assert.equal(s.final, 175000 - 2900 - 5000 + 80000)
})
test('calculadora entende separador de milhar', () => {
  assert.equal(c.calcular('1.234,56'), 123456)
  assert.equal(c.calcular('1.234.567,89'), 123456789)
  assert.equal(c.calcular('10.5'), 1050)
})
test('excluir conta não muda o saldo das outras', () => {
  const x = { ...structuredClone(e), modelos: [], garantias: [{ registroId: 't' }], orcamentos: [] }
  x.registros.push({ id: 't', tipo: 'transferencia', valor: 1000, contaId: 'a', contaDestinoId: 'b', data: REF })
  const antes = c.saldoConta(x, 'b')
  c.excluirConta(x, 'a')
  assert.equal(c.saldoConta(x, 'b'), antes)
  assert.equal(x.registros.length, 2)
  assert.equal(x.planejados.length + x.garantias.length, 0)
})
test('aviso quando o orçamento piora', () => {
  const depois = { ...e, orcamentos: [{ ...orc, nome: 'Mês', valor: 4000, avisarExcedido: true }] }
  assert.deepEqual(c.orcamentosPiorados({ ...depois, registros: [] }, depois, REF), [{ nome: 'Mês', status: 'excedido' }])
  assert.deepEqual(c.orcamentosPiorados(depois, depois, REF), [])
})
test('confirmar cria o registro e avança a data; dia 31 em fevereiro', () => {
  const x = structuredClone(e)
  x.planejados = [{ id: 'm', nome: 'Aluguel', tipo: 'despesa', valor: 100, contaId: 'a', categoria: 'moradia/aluguel', proxima: '2027-01-31', intervalo: 1, unidade: 'mes', diaBase: 31 }]
  c.confirmarPlanejado(x, 'm', 'r1', '2027-01-31', '10:00')
  assert.equal(x.planejados[0].proxima, '2027-02-28')
  assert.deepEqual([x.registros.at(-1).planejadoId, x.registros.at(-1).nota, x.registros.at(-1).data], ['m', 'Aluguel', '2027-01-31'])
  c.avancar(x, 'm')
  assert.equal(x.planejados[0].proxima, '2027-03-31')
  x.planejados[0].unidade = null
  c.confirmarPlanejado(x, 'm', 'r2', '2027-03-31', '10:00')
  assert.equal(x.planejados.length, 0)
})
test('total dos orçamentos, porcentagem e metas', () => {
  const s = c.situacaoOrcamento(e, orc, 0, REF)
  assert.deepEqual(c.totalOrcamentos([s, s]), { limite: 160000, gasto: 10000, restante: 150000 })
  assert.equal(c.porcento(5000, 80000), 6)
  assert.equal(c.porcento(1, 0), 0)
  assert.equal(c.registrosOrcamento(e, orc, 0, REF).length, 1)
  const x = { metas: [{ id: 'm', guardado: 100 }] }
  c.guardarNaMeta(x, 'm', 50)
  c.guardarNaMeta(x, 'm', -500)
  assert.equal(x.metas[0].guardado, 0)
})
test('dívida paga em duas partes fecha sozinha e não altera as estatísticas', () => {
  const x = { ...structuredClone(e), garantias: [], dividas: [{ id: 'd', sentido: 'emprestei', pessoa: 'Ana', valor: 30000, fechada: false }] }
  const d = x.dividas[0], p = c.periodo('30D', REF)
  const despesa = c.somar(x, c.registrosEm(x, p), 'despesa')
  const lancar = (papel, id, valor) => x.registros.push(c.registroDeDivida(d, papel, { id, valor, contaId: 'b', data: REF }, '10:00'))
  lancar('inicial', 'i', 30000)
  assert.equal(c.saldoConta(x, 'b'), 30000)
  lancar('pagamento', 'p1', 10000); c.atualizarDivida(x, 'd')
  assert.deepEqual([d.fechada, c.restanteDivida(x, d)], [false, 20000])
  lancar('pagamento', 'p2', 20000); c.atualizarDivida(x, 'd')
  assert.deepEqual([d.fechada, c.saldoConta(x, 'b')], [true, 60000])
  assert.equal(c.somar(x, c.registrosEm(x, p), 'despesa'), despesa)
  c.excluirRegistro(x, 'p2')
  assert.equal(d.fechada, false)
  c.excluirDivida(x, 'd')
  assert.equal(x.registros.length, 2)
})
test('lista de compras: total, marcados no fim e reordenar', () => {
  const itens = [{ id: '1', preco: 500, feito: true }, { id: '2', preco: 250 }, { id: '3', preco: 0 }]
  assert.equal(c.totalLista({ itens }), 750)
  assert.deepEqual(c.itensOrdenados(itens).map(i => i.id), ['2', '3', '1'])
  assert.deepEqual(c.moverItem(itens, '3', '1').map(i => i.id), ['3', '1', '2'])
})
test('cenário de conferência nas estatísticas', () => {
  const x = { ...e, garantias: [] }, p = c.periodo('30D', REF)
  const serie = c.serieSaldo(x, p.inicio, p.fim)
  assert.deepEqual([serie.length, serie[0].total, serie.at(-1).total], [31, 100000, 175000])
  assert.deepEqual(c.fluxo(x, p), { receita: 80000, despesa: 5000, saldo: 75000 })
  assert.equal(c.serieAcumulada(x, p.inicio, p.dias, 'saldo').at(-1), 75000)
  const [receita, despesa] = c.tabelaFluxo(x, p)
  assert.deepEqual([receita.porDia, despesa.porDia, despesa.contagem], [2581, 161, 1])
  assert.equal(c.ocorrenciasPlanejadas(x, p.proximo.inicio, p.proximo.fim, REF).length, 1)
  assert.equal(c.previsaoSaldo(x, '30D', REF).final, 247100)
  assert.deepEqual(c.somaPor(x, c.registrosEm(x, p), r => [r.categoria]), [['receita', 80000], ['comida/mercado', 5000]])
  assert.deepEqual(c.saldoPorMoeda({ ...x, registros: [] }), [{ moeda: 'BRL', original: 100000, reais: 100000 }])
})
test('pedaços do período', () => {
  assert.equal(c.baldes('7D', c.periodo('7D', REF)).length, 8)
  const semanas = c.baldes('12S', c.periodo('12S', REF))
  assert.deepEqual([semanas.length, semanas.at(-1).fim], [13, REF])
  const meses = c.baldes('6M', c.periodo('6M', REF))
  assert.deepEqual([meses.length, meses[0], meses[1].inicio], [7, { inicio: '2026-06-25', fim: '2026-06-30' }, '2026-07-01'])
})
test('limite, dívida sobre a renda e investimentos', () => {
  const x = {
    cambio: {}, contas: [{ id: 'cc', moeda: 'BRL', limite: 100000, saldoInicial: -25000 }, { id: 'inv', moeda: 'BRL', tipo: 'investimento', saldoInicial: 75000 }],
    registros: [{ tipo: 'receita', valor: 100000, contaId: 'inv', data: REF }, { tipo: 'despesa', valor: 20000, contaId: 'inv', categoria: 'financeiras/juros', data: REF }],
  }
  const p = c.periodo('7D', REF)
  assert.equal(c.usoDoLimite(x).pct, 25)
  assert.deepEqual([c.usoPorConta(x, p)[0].medio, c.usoPorConta(x, p)[0].maximo], [25, 25])
  assert.equal(c.dividaRenda(x, p).pct, 20)
  const a = c.ativos(x, p)
  assert.deepEqual([a.investido, a.pct, a.contas[0].variacao], [155000, 100, 107])
})
test('sino e ordem dos cartões', () => {
  const x = { ...e, orcamentos: [{ ...orc, valor: 4000 }, { ...orc, periodo: 'unica', inicio: '2026-01-01', fim: '2026-01-31' }] }
  const a = c.alertas(x, REF)
  assert.deepEqual([a.pagamentos.length, a.orcamentos.length, a.orcamentos[0].s.status], [1, 1, 'excedido'])
  assert.deepEqual(c.moverCartao(['a', 'b', 'c'], 'c', -1), ['a', 'c', 'b'])
  assert.deepEqual(c.moverCartao(['a', 'b'], 'a', -1), ['a', 'b'])
})
test('excluir categoria não deixa nada sem categoria', () => {
  const g = (id, subs = [], receita = false) => ({ id, receita, subs: subs.map(s => ({ id: s })) })
  const x = { ...structuredClone(e), modelos: [], orcamentos: [{ categorias: ['comida/mercado', 'comida'] }], categorias: [g('comida', ['mercado']), g('outros'), g('receita', [], true)] }
  assert.equal(c.usoDaCategoria(x, 'comida/mercado'), 2)
  c.excluirCategoria(x, 'comida/mercado')
  assert.equal(x.registros[1].categoria, 'comida')
  assert.deepEqual([x.orcamentos[0].categorias, x.categorias[0].subs.length], [['comida'], 0])
  c.excluirCategoria(x, 'comida')
  c.excluirCategoria(x, 'outros')
  assert.equal(x.registros[1].categoria, 'outros')
  assert.deepEqual(x.categorias.map(i => i.id), ['outros', 'receita'])
  assert.equal(c.categoriaValida(x, 'comida/mercado'), 'outros')
})
