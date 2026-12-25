import { useState } from 'react'
import { Search } from 'lucide-react'
import { Folha, Formulario, Item, Segmentos, Tela, Vazio, avisar, categoria, dataPorExtenso, ir, semAcento } from '../ui.jsx'
import { avancar, confirmarPlanejado, conta, diasEntre, formatar, hoje, categoriaValida, moedasDiferentes, orcamentosPiorados, valorPlanejado } from '../calculos.js'
import { dados, mudar, novoId, useDados } from '../dados.js'

const UNIDADES = { dia: ['Todo dia', 'dias'], semana: ['Toda semana', 'semanas'], mes: ['Todo mês', 'meses'], ano: ['Todo ano', 'anos'] }
const repeticao = p => !p.unidade ? 'Não repete' : p.intervalo === 1 ? UNIDADES[p.unidade][0] : `A cada ${p.intervalo} ${UNIDADES[p.unidade][1]}`
function quandoVence(data) {
  const n = diasEntre(hoje(), data)
  if (n === 0) return 'Hoje'
  if (n === 1) return 'Amanhã'
  if (n > 1) return `${dataPorExtenso(data)} (em ${n} dias)`
  return `Atrasado ${-n} ${n === -1 ? 'dia' : 'dias'}`
}

function FormPlanejado({ planejado, fechar }) {
  const e = useDados()
  const contas = e.contas.map(c => [c.id, c.nome])
  const inicial = planejado
    ? { ...planejado, unidade: planejado.unidade ?? '', intervalo: String(planejado.intervalo ?? 1), categoria: planejado.categoria || categoriaValida(e, 'comida/mercado') }
    : { nome: '', tipo: 'despesa', valor: 0, contaId: contas[0][0], contaDestinoId: contas[1]?.[0] ?? '', categoria: categoriaValida(e, 'moradia/contas'), etiquetas: [], proxima: hoje(), unidade: 'mes', intervalo: '1' }
  const campos = v => [
    { nome: 'tipo', rotulo: 'Tipo', tipo: 'segmentos', opcoes: [['despesa', 'Despesa'], ['receita', 'Receita'], ['transferencia', 'Transferência']],
      aoMudar: t => ({ categoria: t === 'receita' ? categoriaValida(e, 'receita/salario', 'receita') : categoriaValida(e, 'moradia/contas') }) },
    { nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
    { nome: 'valor', rotulo: 'Valor', tipo: 'valor' },
    { nome: 'contaId', rotulo: v.tipo === 'transferencia' ? 'De' : 'Conta', tipo: 'lista', opcoes: contas },
    { nome: 'contaDestinoId', rotulo: 'Para', tipo: 'lista', opcoes: contas, quando: () => v.tipo === 'transferencia', obrigatorio: true, erro: 'Escolha a conta de destino' },
    { nome: 'categoria', rotulo: 'Categoria', tipo: 'categoria', receita: v.tipo === 'receita', quando: () => v.tipo !== 'transferencia' },
    { nome: 'etiquetas', rotulo: 'Etiquetas', tipo: 'etiquetas', sugestoes: [...new Set(e.registros.flatMap(r => r.etiquetas ?? []))] },
    { nome: 'proxima', rotulo: planejado ? 'Próximo vencimento' : 'Primeira data', tipo: 'data', obrigatorio: true, erro: 'Escolha a data' },
    { nome: 'unidade', rotulo: 'Repetição', tipo: 'lista', opcoes: [['', 'Não repete'], ['dia', 'A cada alguns dias'], ['semana', 'Semanal'], ['mes', 'Mensal'], ['ano', 'Anual']] },
    { nome: 'intervalo', rotulo: `A cada quantos ${UNIDADES[v.unidade]?.[1]}?`, tipo: 'texto', teclado: 'numeric', quando: () => v.unidade },
  ]
  const validar = v => ({
    ...(!(v.valor > 0) && { valor: 'Digite um valor maior que zero' }),
    ...(v.tipo === 'transferencia' && v.contaId === v.contaDestinoId && { contaDestinoId: 'Escolha uma conta diferente da origem' }),
    ...(v.unidade && !/^[1-9]\d{0,2}$/.test(v.intervalo) && { intervalo: 'Digite um número de 1 a 999' }),
  })
  function salvar(v) {
    const transf = v.tipo === 'transferencia'
    const p = {
      id: planejado?.id ?? novoId(), nome: v.nome.trim(), tipo: v.tipo, valor: v.valor, contaId: v.contaId,
      contaDestinoId: transf ? v.contaDestinoId : '', categoria: transf ? '' : v.categoria, etiquetas: v.etiquetas,
      proxima: v.proxima, unidade: v.unidade || null, intervalo: v.unidade ? Number(v.intervalo) : 1,
      // o dia original só muda se a data for mudada
      diaBase: planejado?.proxima === v.proxima ? planejado.diaBase : Number(v.proxima.slice(8)),
    }
    avisar('Pagamento planejado salvo', mudar(d => {
      const i = d.planejados.findIndex(x => x.id === p.id)
      if (i < 0) d.planejados.push(p)
      else d.planejados[i] = p
      d.dicaPlanejados = false
    }))
    fechar()
  }
  return (
    <Folha titulo={planejado ? 'Editar planejado' : 'Novo planejado'} fechar={fechar}>
      <Formulario campos={campos} inicial={inicial} validar={validar} aoSalvar={salvar} />
    </Folha>
  )
}

function confirmar(p) {
  // com moedas diferentes, ela informa o valor recebido na tela de registro
  if (moedasDiferentes(dados(), p)) return ir('novo/' + p.id)
  const antes = dados()
  const desfazer = mudar(d => confirmarPlanejado(d, p.id, novoId()))
  const [pior] = orcamentosPiorados(antes, dados())
  avisar(pior ? `Orçamento ${pior.nome}: ${pior.status === 'excedido' ? 'excedido' : 'tendendo a exceder'}` : 'Pagamento registrado', desfazer)
}

export default function Planejados({ id }) {
  const e = useDados()
  const [aberto, setAberto] = useState(id)
  const [editando, setEditando] = useState(null) // 'novo' ou o planejado
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState('proxima')
  const [filtro, setFiltro] = useState('tudo')
  const um = e.planejados.find(p => p.id === aberto)
  const novo = () => e.contas.length ? setEditando('novo') : ir('contas')

  const ordens = {
    proxima: (a, b) => a.proxima.localeCompare(b.proxima),
    valor: (a, b) => valorPlanejado(e, b) - valorPlanejado(e, a),
    nome: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR'),
  }
  const lista = e.planejados
    .filter(p => (filtro === 'tudo' || p.tipo === filtro) && semAcento(`${p.nome} ${categoria(p.categoria).nome}`).includes(semAcento(busca)))
    .sort(ordens[ordem])
  const valorDe = p => (p.tipo === 'receita' ? '+ ' : p.tipo === 'despesa' ? '− ' : '') + formatar(p.valor, conta(e, p.contaId)?.moeda)
  const acao = f => { setAberto(null); f() }

  return (
    <Tela titulo="Pagamentos planejados" comVoltar rodape={e.planejados.length > 0 && <button type="button" className="principal" onClick={novo}>Adicionar pagamento</button>}>
      {!e.planejados.length && <Vazio frase={e.contas.length ? 'Nenhum pagamento planejado.' : 'Primeiro crie uma conta.'} botao={e.contas.length ? 'Adicionar pagamento' : 'Criar conta'} aoTocar={novo} />}
      {e.planejados.length > 0 && (
        <>
          <Segmentos opcoes={[['tudo', 'Tudo'], ['receita', 'Receita'], ['despesa', 'Despesa'], ['transferencia', 'Transferência']]} valor={filtro} mudar={setFiltro} />
          <label className="busca"><Search aria-hidden /><input type="search" placeholder="Buscar" aria-label="Buscar pagamentos" value={busca} onChange={ev => setBusca(ev.target.value)} /></label>
          <label className="campo ordem">Ordenar por
            <select value={ordem} onChange={ev => setOrdem(ev.target.value)}><option value="proxima">Vencimento</option><option value="valor">Valor</option><option value="nome">Nome</option></select>
          </label>
          {!lista.length && <p className="vazio">Nada encontrado.</p>}
          {lista.map(p => {
            const { nome, Icone, cor } = categoria(p.categoria)
            return <Item key={p.id} Icone={Icone} cor={cor} titulo={p.nome} valor={valorDe(p)} classe={p.tipo === 'transferencia' ? '' : p.tipo} aoTocar={() => setAberto(p.id)}
              apoio={<>{nome} · {repeticao(p)}<br /><span className={p.proxima < hoje() ? 'despesa' : p.proxima === hoje() ? 'alerta' : ''}>{quandoVence(p.proxima)}</span></>} />
          })}
        </>
      )}
      {um && (
        <Folha titulo={um.nome} fechar={() => setAberto(null)}>
          <p><strong>{valorDe(um)}</strong> · {quandoVence(um.proxima)}<small>{repeticao(um)}</small></p>
          <button type="button" className="principal" onClick={() => acao(() => confirmar(um))}>Confirmar pagamento</button>
          <button type="button" className="secundario" onClick={() => acao(() => avisar('Pagamento pulado', mudar(d => avancar(d, um.id))))}>Pular esta vez</button>
          <div className="linha">
            <button type="button" className="secundario" onClick={() => acao(() => setEditando(um))}>Editar</button>
            <button type="button" className="secundario despesa" onClick={() => acao(() => avisar('Excluído.', mudar(d => { d.planejados = d.planejados.filter(p => p.id !== um.id) })))}>Excluir</button>
          </div>
        </Folha>
      )}
      {editando && <FormPlanejado planejado={editando === 'novo' ? null : editando} fechar={() => setEditando(null)} />}
    </Tela>
  )
}
