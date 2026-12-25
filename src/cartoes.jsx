import { useState } from 'react'
import { Barra, Item, Segmentos, categoria, dataPorExtenso, ir } from './ui.jsx'
import { Barras, Linha, Rosca, SemDados } from './graficos.jsx'
import { CORES } from './constantes.js'
import * as c from './calculos.js'

const { formatar } = c
const DUAS = ['#0F5C63', '#C2620E', '#7A4FB5'] // cores conferidas para daltonismo
const VERDE = '#1B7F50', VERMELHO = '#BF3B2B', PRINCIPAL = DUAS[0]
const CORES_NATUREZA = [['O', 'Obrigatório', DUAS[0]], ['N', 'Necessário', DUAS[1]], ['D', 'Desejo', DUAS[2]]]

export const pct = v => v === null ? '—' : `${v > 0 ? '+' : ''}${v}%`
const curta = d => `${d.slice(8)}/${d.slice(5, 7)}`
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const rotulo = (chave, b) => chave === '6M' || chave === '1A' ? `${MESES[b.inicio.slice(5, 7) - 1]}/${b.inicio.slice(2, 4)}` : curta(b.inicio)
const grupoDe = r => [(r.categoria || 'outros').split('/')[0]]
const naturezaDe = (e, r) => {
  const [g, s] = (r.categoria || 'outros').split('/')
  const grupo = e.categorias.find(x => x.id === g) ?? e.categorias.find(x => x.id === 'outros')
  return grupo.subs.find(x => x.id === s)?.natureza || grupo.natureza
}
const barra = (nome, valor, cor = PRINCIPAL, texto) => ({ rotulo: nome, partes: [{ valor, cor }], texto })
const linhas = lista => lista.map(([a, b]) => `${a}: ${b}`).join('\n')
const Numero = ({ titulo, valor, classe = '' }) => <p className="numero"><small>{titulo}</small><strong className={classe}>{valor}</strong></p>

// ---------- saldo ----------
function dadosTendencia(e, chave) {
  const per = c.periodo(chave)
  return { saldo: c.saldoTotal(e, c.hoje()), muda: c.variacao(c.saldoTotal(e, c.hoje()), c.saldoTotal(e, per.anterior.fim)), serie: c.serieSaldo(e, per.inicio, per.fim) }
}
function Tendencia({ e, chave }) {
  const d = dadosTendencia(e, chave)
  return <>
    <Numero titulo="Saldo de hoje" valor={formatar(d.saldo)} />
    <small>Variação no período: <strong>{pct(d.muda)}</strong></small>
    <Linha rotulos={d.serie.map(x => curta(x.data))} series={[{ nome: 'Saldo', valores: d.serie.map(x => x.total), cor: PRINCIPAL }]} />
  </>
}
const porConta = e => e.contas.map(x => ({ x, reais: c.emBRL(e, c.saldoConta(e, x.id), x.moeda) })).sort((a, b) => b.reais - a.reais)
const SaldoContas = ({ e }) => <Barras deitadas itens={porConta(e).map(({ x, reais }) => barra(x.nome, reais, reais < 0 ? VERMELHO : x.cor))} />
const textoMoeda = m => m.moeda === 'BRL' ? formatar(m.reais) : `${formatar(m.original, m.moeda)} = ${formatar(m.reais)}`
const SaldoMoedas = ({ e }) => <Barras deitadas itens={c.saldoPorMoeda(e).map(m => barra(m.moeda, m.reais, m.reais < 0 ? VERMELHO : PRINCIPAL, textoMoeda(m)))} />

// ---------- perspectiva ----------
function proximos(e, chave) {
  const { proximo } = c.periodo(chave)
  return c.ocorrenciasPlanejadas(e, proximo.inicio, proximo.fim)
}
function dadosPorCategoria(e, chave) {
  const despesas = proximos(e, chave).filter(o => o.p.tipo === 'despesa')
  const soma = new Map()
  despesas.forEach(o => soma.set(o.p.categoria, (soma.get(o.p.categoria) ?? 0) + o.valor))
  return { total: despesas.reduce((s, o) => s + o.valor, 0), itens: [...soma].sort((a, b) => b[1] - a[1]) }
}
function PlanejadosCategoria({ e, chave }) {
  const d = dadosPorCategoria(e, chave)
  return <>
    <Numero titulo="Total a pagar no próximo período" valor={formatar(d.total)} />
    <Barras deitadas itens={d.itens.map(([id, v]) => barra(categoria(id).nome, v, categoria(id).cor))} />
  </>
}
const valorOcorrencia = o => (o.p.tipo === 'receita' ? '+ ' : o.p.tipo === 'despesa' ? '− ' : '') + formatar(o.valor)
function LinhaDoTempo({ e, chave }) {
  const lista = proximos(e, chave)
  if (!lista.length) return <p className="sem-dados">Nenhum pagamento planejado no período</p>
  return lista.slice(0, 30).map(o => <Item key={o.p.id + o.data} titulo={o.p.nome} valor={valorOcorrencia(o)} aoTocar={() => ir('planejados/' + o.p.id)}
    apoio={dataPorExtenso(o.data) + (o.data < c.hoje() ? ' (atrasado)' : '')} />)
}
function dadosPrevisao(e, chave) {
  const p = c.previsaoSaldo(e, chave)
  return [['Saldo inicial', p.inicial], ['Planejados', p.planejados], ['Gasto esperado', p.gasto], ['Receita esperada', p.receita], ['Saldo final', p.final]]
}
const Previsao = ({ e, chave }) => <>
  <Barras deitadas itens={dadosPrevisao(e, chave).map(([n, v]) => barra(n, v, v < 0 ? VERMELHO : PRINCIPAL))} />
  <small>O esperado repete o que aconteceu no período anterior.</small>
</>

// ---------- fluxo de caixa ----------
function dadosFluxo(e, chave) {
  const per = c.periodo(chave), atual = c.fluxo(e, per)
  return { ...atual, muda: c.variacao(atual.saldo, c.fluxo(e, per.anterior).saldo) }
}
function Fluxo({ e, chave }) {
  const d = dadosFluxo(e, chave)
  return <>
    <Barras deitadas itens={[barra('Receita', d.receita, VERDE), barra('Despesa', d.despesa, VERMELHO)]} />
    <Numero titulo="Diferença" valor={formatar(d.saldo)} classe={d.saldo < 0 ? 'despesa' : 'receita'} />
    <small>Contra o período anterior: <strong>{pct(d.muda)}</strong></small>
  </>
}
const porBalde = (e, chave) => c.baldes(chave, c.periodo(chave)).map(b => ({ rotulo: rotulo(chave, b), ...c.fluxo(e, b) }))
function FluxoTendencia({ e, chave }) {
  const [modo, setModo] = useState('periodo')
  const dados = porBalde(e, chave)
  const valores = modo === 'periodo' ? dados.map(d => d.saldo) : c.acumular(dados.map(d => d.saldo))
  return <>
    <Segmentos opcoes={[['periodo', 'Por período'], ['acumulado', 'Acumulado']]} valor={modo} mudar={setModo} />
    <Barras itens={dados.map((d, i) => barra(d.rotulo, valores[i], valores[i] < 0 ? VERMELHO : VERDE))} />
  </>
}
function series(e, chave, tipo) {
  const per = c.periodo(chave)
  return [['Atual', per.inicio], ['Anterior', per.anterior.inicio], ['Ano passado', per.anoPassado.inicio]]
    .map(([nome, inicio], i) => ({ nome, valores: c.serieAcumulada(e, inicio, per.dias, tipo), cor: DUAS[i], traco: [undefined, '6 4', '2 3'][i] }))
}
function Comparacao({ e, chave }) {
  const [tipo, setTipo] = useState('saldo')
  const { inicio, dias } = c.periodo(chave)
  return <>
    <Segmentos opcoes={[['saldo', 'Fluxo'], ['despesa', 'Despesa'], ['receita', 'Receita']]} valor={tipo} mudar={setTipo} />
    <Linha rotulos={Array.from({ length: dias }, (_, i) => curta(c.somarDias(inicio, i)))} series={series(e, chave, tipo)} />
  </>
}

// ---------- gastos ----------
const despesas = (e, chave) => c.registrosEm(e, c.periodo(chave)).filter(r => r.tipo === 'despesa')
const porGrupo = (e, rs) => c.somaPor(e, rs, grupoDe).map(([id, valor]) => ({ rotulo: categoria(id).nome, valor, cor: categoria(id).cor }))
function porEtiqueta(e, rs) {
  const todas = c.somaPor(e, rs, r => r.etiquetas?.length ? r.etiquetas : ['Sem etiqueta'])
  const fatias = todas.slice(0, 7)
  if (todas.length > 7) fatias.push(['Outras', todas.slice(7).reduce((s, x) => s + x[1], 0)])
  return fatias.map(([nome, valor], i) => ({ rotulo: nome, valor, cor: CORES[i] }))
}
function ListaDeRegistros({ e, registros }) {
  return registros.map(r => {
    const { nome, Icone, cor } = categoria(r.categoria)
    const sinal = r.tipo === 'receita' ? '+ ' : r.tipo === 'despesa' ? '− ' : ''
    return <Item key={r.id} Icone={Icone} cor={cor} titulo={r.nota || nome} apoio={dataPorExtenso(r.data)} valor={sinal + formatar(r.valor, c.conta(e, r.contaId).moeda)}
      classe={r.tipo === 'transferencia' ? '' : r.tipo} aoTocar={() => ir('registro/' + r.id)} />
  })
}
function GastosCategoria({ e, chave }) {
  const [por, setPor] = useState('categoria')
  const rs = despesas(e, chave)
  if (!rs.length) return <SemDados />
  return <>
    <Segmentos opcoes={[['categoria', 'Categoria'], ['etiqueta', 'Etiqueta']]} valor={por} mudar={setPor} />
    <Rosca fatias={por === 'categoria' ? porGrupo(e, rs) : porEtiqueta(e, rs)} />
    {por === 'etiqueta' && <small>Um gasto com duas etiquetas conta nas duas, então a soma pode passar do total.</small>}
    <h3>Tendência</h3>
    <Barras itens={porBalde(e, chave).map(d => barra(d.rotulo, d.despesa, VERMELHO))} />
    <h3>5 maiores despesas</h3>
    <ListaDeRegistros e={e} registros={c.maiores(e, rs, 5)} />
  </>
}
const porNatureza = (e, rs) => CORES_NATUREZA.map(([n, nome, cor]) => ({ n, nome, cor, valor: c.somar(e, rs.filter(r => naturezaDe(e, r) === n), 'despesa') }))
function Natureza({ e, chave }) {
  const [filtro, setFiltro] = useState('tudo')
  const rs = despesas(e, chave).filter(r => filtro === 'tudo' || naturezaDe(e, r) === filtro)
  const itens = c.baldes(chave, c.periodo(chave)).map(b => ({
    rotulo: rotulo(chave, b),
    partes: porNatureza(e, rs.filter(r => r.data >= b.inicio && r.data <= b.fim)).map(x => ({ valor: x.valor, cor: x.cor, nome: x.nome })),
  }))
  return <>
    <Segmentos opcoes={[['tudo', 'Tudo'], ...CORES_NATUREZA.map(([n, nome]) => [n, nome])]} valor={filtro} mudar={setFiltro} />
    <Barras itens={itens} />
    <ul className="legenda">{porNatureza(e, rs).map(x => <li key={x.n}><i style={{ background: x.cor }} /><span>{x.nome}</span><span className="valor">{formatar(x.valor)}</span></li>)}</ul>
    {rs.length > 0 && <><h3>Principais categorias</h3>
      <Barras deitadas itens={c.somaPor(e, rs, r => [r.categoria]).slice(0, 5).map(([id, v]) => barra(categoria(id).nome, v, categoria(id).cor))} /></>}
  </>
}

// ---------- crédito ----------
function CreditoLimite({ e }) {
  const u = c.usoDoLimite(e)
  if (!u.limite) return <p className="sem-dados">Nenhuma conta com limite</p>
  return <>
    <Numero titulo="Limite usado" valor={`${u.pct}%`} />
    <small>{formatar(u.usado)} de {formatar(u.limite)}</small>
    <Rosca centro={`${u.pct}%`} fatias={[{ rotulo: 'Usado', valor: u.usado, cor: DUAS[1] }, { rotulo: 'Disponível', valor: u.disponivel, cor: PRINCIPAL }]} />
  </>
}
function CreditoContas({ e, chave }) {
  const lista = c.usoPorConta(e, c.periodo(chave))
  if (!lista.length) return <p className="sem-dados">Nenhuma conta com limite</p>
  return lista.map(u => <div key={u.conta.id}><strong>{u.conta.nome}</strong><Barra pct={u.medio} texto={`Uso médio ${u.medio}% · máximo ${u.maximo}%`} /></div>)
}
function DividaRenda({ e, chave }) {
  const d = c.dividaRenda(e, c.periodo(chave))
  return <>
    <Numero titulo="Parte da renda que vai para dívidas" valor={d.pct === null ? '—' : `${d.pct}%`} />
    <small>{formatar(d.total)} de {formatar(d.renda)}</small>
    {d.renda > 0 && <Rosca fatias={[{ rotulo: 'Dívidas', valor: d.total, cor: DUAS[1] }, { rotulo: 'Resto da renda', valor: Math.max(0, d.renda - d.total), cor: PRINCIPAL }]} />}
  </>
}
const DividasRecorrentes = ({ e, chave }) =>
  <Barras deitadas itens={c.dividaRenda(e, c.periodo(chave)).porTipo.map(([id, v]) => barra(categoria(id).nome, v, categoria(id).cor))} />

// ---------- relatórios e ativos ----------
const LINHAS_TABELA = [['Registros', 'contagem', String], ['Média por dia', 'porDia', formatar], ['Média por registro', 'porRegistro', formatar], ['Total', 'total', formatar]]
function Tabela({ e, chave }) {
  const [receita, despesa] = c.tabelaFluxo(e, c.periodo(chave))
  return <table>
    <thead><tr><th /><th>Receita</th><th>Despesa</th></tr></thead>
    <tbody>{LINHAS_TABELA.map(([nome, campo, f]) => <tr key={campo}><th>{nome}</th><td>{f(receita[campo])}</td><td>{f(despesa[campo])}</td></tr>)}</tbody>
  </table>
}
function livro(e, chave) {
  const per = c.periodo(chave)
  return ['receita', 'despesa'].map(tipo => {
    const soma = p => c.somaPor(e, c.registrosEm(e, p).filter(r => r.tipo === tipo), r => [r.categoria])
    const antes = new Map(soma(per.anterior)), agora = new Map(soma(per))
    const ids = [...new Set([...agora.keys(), ...antes.keys()])]
    return [tipo === 'receita' ? 'Receitas' : 'Despesas', ids.map(id => ({ id, nome: categoria(id).nome, valor: agora.get(id) ?? 0, muda: c.variacao(agora.get(id) ?? 0, antes.get(id)) }))]
  })
}
function Livro({ e, chave }) {
  const partes = livro(e, chave)
  if (!partes.some(([, l]) => l.length)) return <SemDados />
  return partes.map(([nome, lista]) => lista.length > 0 && <div key={nome}><h3>{nome}</h3>
    {lista.map(x => <p className="par" key={x.id}><span>{x.nome}</span><span>{formatar(x.valor)} <small>{pct(x.muda)}</small></span></p>)}</div>)
}
function Ativos({ e, chave }) {
  const a = c.ativos(e, c.periodo(chave))
  if (!a.contas.length) return <p className="sem-dados">Nenhuma conta de investimento</p>
  return <>
    <Numero titulo="Investido" valor={formatar(a.investido)} />
    <Rosca centro={`${a.pct}%`} fatias={[{ rotulo: 'Investimentos', valor: a.investido, cor: PRINCIPAL }, { rotulo: 'Outras contas', valor: a.outros, cor: DUAS[1] }]} />
    {a.contas.map(x => <p className="par" key={x.conta.id}><span>{x.conta.nome}</span><span>{formatar(x.saldo)} <small>{pct(x.variacao)}</small></span></p>)}
  </>
}

// ---------- só no Início ----------
const cincoUltimos = e => [...e.registros].sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora)).slice(0, 5)
function Ultimos({ e }) {
  if (!e.registros.length) return <p className="sem-dados">Nenhum registro ainda</p>
  return <><ListaDeRegistros e={e} registros={cincoUltimos(e)} /><a className="link" href="#/registro">Ver todos</a></>
}
const cincoProximos = e => [...e.planejados].sort((a, b) => a.proxima.localeCompare(b.proxima)).slice(0, 5)
  .map(p => ({ p, data: p.proxima, valor: c.valorPlanejado(e, p) }))
function Proximos({ e }) {
  const lista = cincoProximos(e)
  if (!lista.length) return <p className="sem-dados">Nenhum pagamento planejado</p>
  return lista.map(o => <Item key={o.p.id} titulo={o.p.nome} apoio={dataPorExtenso(o.data)} valor={valorOcorrencia(o)} aoTocar={() => ir('planejados/' + o.p.id)} />)
}

export const SECOES = ['Saldo', 'Perspectiva', 'Fluxo de caixa', 'Gastos', 'Crédito', 'Relatórios', 'Ativos']
const cartao = (id, secao, titulo, pergunta, Conteudo, resumo) => ({ id, secao, titulo, pergunta, Conteudo, resumo })
const textoBalde = (e, chave, campo) => linhas(porBalde(e, chave).filter(d => d[campo]).map(d => [d.rotulo, formatar(d[campo])])) || 'Sem registros neste período'

export const CARTOES = [
  cartao('saldo-tendencia', 'Saldo', 'Tendência do saldo', 'Tenho mais dinheiro do que antes?', Tendencia,
    (e, k) => { const d = dadosTendencia(e, k); return linhas([['Saldo de hoje', formatar(d.saldo)], ['Variação', pct(d.muda)]]) }),
  cartao('saldo-contas', 'Saldo', 'Saldo por conta', 'Onde está a maior parte do meu dinheiro?', SaldoContas,
    e => linhas(porConta(e).map(({ x, reais }) => [x.nome, formatar(reais)]))),
  cartao('saldo-moedas', 'Saldo', 'Saldo por moeda', 'Quanto tenho em cada moeda?', SaldoMoedas,
    e => linhas(c.saldoPorMoeda(e).map(m => [m.moeda, textoMoeda(m)]))),
  cartao('planejados-categoria', 'Perspectiva', 'Pagamentos por categoria', 'Quais são minhas próximas contas?', PlanejadosCategoria,
    (e, k) => { const d = dadosPorCategoria(e, k); return linhas([['Total', formatar(d.total)], ...d.itens.map(([id, v]) => [categoria(id).nome, formatar(v)])]) }),
  cartao('planejados-linha', 'Perspectiva', 'Linha do tempo', 'Quando e quanto vou pagar?', LinhaDoTempo,
    (e, k) => linhas(proximos(e, k).map(o => [`${dataPorExtenso(o.data)} ${o.p.nome}`, valorOcorrencia(o)])) || 'Nenhum pagamento planejado'),
  cartao('previsao', 'Perspectiva', 'Previsão de saldo', 'Terei dinheiro para as contas?', Previsao,
    (e, k) => linhas(dadosPrevisao(e, k).map(([n, v]) => [n, formatar(v)]))),
  cartao('fluxo', 'Fluxo de caixa', 'Fluxo de caixa', 'Gasto menos do que ganho?', Fluxo,
    (e, k) => { const d = dadosFluxo(e, k); return linhas([['Receita', formatar(d.receita)], ['Despesa', formatar(d.despesa)], ['Diferença', formatar(d.saldo)], ['Contra o período anterior', pct(d.muda)]]) }),
  cartao('fluxo-tendencia', 'Fluxo de caixa', 'Tendência', 'Quando economizei mais?', FluxoTendencia, (e, k) => textoBalde(e, k, 'saldo')),
  cartao('comparacao', 'Fluxo de caixa', 'Comparação', 'Como estou em relação a antes?', Comparacao,
    (e, k) => linhas(series(e, k, 'saldo').map(s => [s.nome, formatar(s.valores.at(-1))]))),
  cartao('gastos-categoria', 'Gastos', 'Gastos por categoria', 'Para onde vai meu dinheiro?', GastosCategoria,
    (e, k) => linhas(porGrupo(e, despesas(e, k)).map(f => [f.rotulo, formatar(f.valor)])) || 'Sem registros neste período'),
  cartao('natureza', 'Gastos', 'Natureza dos gastos', 'Era obrigatório ou desejo?', Natureza,
    (e, k) => linhas(porNatureza(e, despesas(e, k)).map(x => [x.nome, formatar(x.valor)]))),
  cartao('credito-limite', 'Crédito', 'Uso do limite', 'Quanto do meu crédito já usei?', CreditoLimite,
    e => { const u = c.usoDoLimite(e); return linhas([['Usado', formatar(u.usado)], ['Limite', formatar(u.limite)], ['Uso', `${u.pct}%`]]) }),
  cartao('credito-contas', 'Crédito', 'Uso por cartão', 'Qual eu uso mais?', CreditoContas,
    (e, k) => linhas(c.usoPorConta(e, c.periodo(k)).map(u => [u.conta.nome, `médio ${u.medio}%, máximo ${u.maximo}%`])) || 'Nenhuma conta com limite'),
  cartao('divida-renda', 'Crédito', 'Dívida e renda', 'Quanto da renda vai para dívidas?', DividaRenda,
    (e, k) => { const d = c.dividaRenda(e, c.periodo(k)); return linhas([['Dívidas', formatar(d.total)], ['Renda', formatar(d.renda)], ['Parte da renda', d.pct === null ? '—' : `${d.pct}%`]]) }),
  cartao('dividas-recorrentes', 'Crédito', 'Dívidas recorrentes', 'Quais pesam mais?', DividasRecorrentes,
    (e, k) => linhas(c.dividaRenda(e, c.periodo(k)).porTipo.map(([id, v]) => [categoria(id).nome, formatar(v)]))),
  cartao('tabela-fluxo', 'Relatórios', 'Tabela de fluxo de caixa', 'Estou gastando demais?', Tabela,
    (e, k) => c.tabelaFluxo(e, c.periodo(k)).map(t => `${t.tipo === 'receita' ? 'Receita' : 'Despesa'}\n` + linhas(LINHAS_TABELA.map(([n, campo, f]) => [n, f(t[campo])]))).join('\n\n')),
  cartao('livro', 'Relatórios', 'Livro de receitas e despesas', 'De onde vem e para onde vai?', Livro,
    (e, k) => livro(e, k).map(([n, l]) => `${n}\n` + linhas(l.map(x => [x.nome, `${formatar(x.valor)} (${pct(x.muda)})`]))).join('\n\n')),
  cartao('ativos', 'Ativos', 'Ativos financeiros', 'Quanto está investido?', Ativos,
    (e, k) => { const a = c.ativos(e, c.periodo(k)); return linhas([['Investido', formatar(a.investido)], ['Parte do total', `${a.pct}%`], ...a.contas.map(x => [x.conta.nome, `${formatar(x.saldo)} (${pct(x.variacao)})`])]) }),
  cartao('ultimos', null, 'Últimos registros', 'O que lancei por último?', Ultimos,
    e => linhas(cincoUltimos(e).map(r => [`${dataPorExtenso(r.data)} ${r.nota || categoria(r.categoria).nome}`, formatar(r.valor, c.conta(e, r.contaId).moeda)]))),
  cartao('proximos', null, 'Próximos pagamentos', 'O que vem por aí?', Proximos,
    e => linhas(cincoProximos(e).map(o => [`${dataPorExtenso(o.data)} ${o.p.nome}`, valorOcorrencia(o)]))),
]
