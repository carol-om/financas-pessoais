import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Barra, Confirmar, Folha, Formulario, ListaRegistros, Segmentos, Tela, Vazio, avisar, dataPorExtenso, ir, voltar } from '../ui.jsx'
import { MOEDAS } from '../constantes.js'
import { formatar, hoje, porcento, registrosOrcamento, situacaoOrcamento, totalOrcamentos } from '../calculos.js'
import { mudar, novoId, useDados } from '../dados.js'

const PERIODOS = [['semanal', 'Semanal'], ['mensal', 'Mensal'], ['anual', 'Anual'], ['unica', 'Única vez']]
export const STATUS = { dentro: ['Dentro do limite', 'receita'], tendendo: ['Tendendo a exceder', 'alerta'], excedido: ['Excedido', 'despesa'] }
const lembrado = { aba: 'mensal', desloc: 0 } // mantém a aba ao voltar para esta tela

function nomePeriodo(periodo, s) {
  if (periodo === 'anual') return s.inicio.slice(0, 4)
  if (periodo === 'mensal') {
    const [a, m] = s.inicio.split('-').map(Number)
    const nome = new Date(a, m - 1, 15).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
    return nome[0].toUpperCase() + nome.slice(1)
  }
  return `${dataPorExtenso(s.inicio)} a ${dataPorExtenso(s.fim)}`
}
const sobra = s => s.restante < 0 ? `Passou ${formatar(-s.restante)}` : `Restam ${formatar(s.restante)}`

export function CartaoOrcamento({ orcamento, s, modo = 'gasto', aoTocar }) {
  const [texto, classe] = STATUS[s.status]
  return (
    <button type="button" className="item orcamento" onClick={aoTocar}>
      <span className="par"><strong>{orcamento.nome}</strong><strong>{modo === 'gasto' ? `${porcento(s.gasto, s.limite)}%` : sobra(s)}</strong></span>
      <Barra pct={porcento(s.gasto, s.limite)} classe={classe} texto={texto} />
      <small>Gasto {formatar(s.gasto)} de {formatar(s.limite)}</small>
      <small>Previsto no final: {formatar(s.previsto)} ({porcento(s.previsto, s.limite)}%)</small>
    </button>
  )
}

export function FormOrcamento({ orcamento, fechar }) {
  const e = useDados()
  const moedas = MOEDAS.filter(([m]) => m === 'BRL' || e.cambio[m] || m === orcamento?.moeda)
  const inicial = orcamento ? { inicio: hoje(), fim: hoje(), ...orcamento, contas: orcamento.contas.filter(id => e.contas.some(c => c.id === id)) }
    : { nome: '', periodo: lembrado.aba, inicio: hoje(), fim: hoje(), valor: 0, moeda: 'BRL', categorias: [], contas: [], etiquetas: [], avisarTendencia: true, avisarExcedido: true }
  const campos = [
    { nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
    { nome: 'periodo', rotulo: 'Período', tipo: 'segmentos', opcoes: PERIODOS },
    { nome: 'inicio', rotulo: 'Início', tipo: 'data', quando: v => v.periodo === 'unica', obrigatorio: true, erro: 'Escolha a data' },
    { nome: 'fim', rotulo: 'Fim', tipo: 'data', quando: v => v.periodo === 'unica', obrigatorio: true, erro: 'Escolha a data' },
    { nome: 'valor', rotulo: 'Valor limite', tipo: 'valor' },
    { nome: 'moeda', rotulo: 'Moeda', tipo: 'lista', opcoes: moedas, quando: () => moedas.length > 1 },
    { nome: 'categorias', rotulo: 'Categorias', tipo: 'categorias' },
    { nome: 'contas', rotulo: 'Contas (nenhuma marcada = todas)', tipo: 'multi', opcoes: e.contas.map(c => [c.id, c.nome]), quando: () => e.contas.length },
    { nome: 'etiquetas', rotulo: 'Etiquetas', tipo: 'etiquetas', sugestoes: [...new Set(e.registros.flatMap(r => r.etiquetas ?? []))] },
    { nome: 'avisarTendencia', rotulo: 'Avisar se tender a exceder', tipo: 'chave' },
    { nome: 'avisarExcedido', rotulo: 'Avisar se exceder', tipo: 'chave' },
  ]
  const validar = v => ({
    ...(!(v.valor > 0) && { valor: 'Digite um valor maior que zero' }),
    ...(v.periodo === 'unica' && v.fim < v.inicio && { fim: 'O fim precisa ser depois do início' }),
  })
  function salvar(v) {
    const o = { ...v, id: orcamento?.id ?? novoId(), nome: v.nome.trim() }
    lembrado.aba = o.periodo
    lembrado.desloc = 0
    avisar('Orçamento salvo', mudar(d => {
      const i = d.orcamentos.findIndex(x => x.id === o.id)
      if (i < 0) d.orcamentos.push(o)
      else d.orcamentos[i] = o
    }))
    fechar(o.periodo)
  }
  return (
    <Folha titulo={orcamento ? 'Editar orçamento' : 'Novo orçamento'} fechar={() => fechar()}>
      <Formulario campos={campos} inicial={inicial} validar={validar} aoSalvar={salvar} />
    </Folha>
  )
}

function UmOrcamento({ orcamento, desloc }) {
  const e = useDados()
  const [folha, setFolha] = useState(null)
  const s = situacaoOrcamento(e, orcamento, desloc)
  function excluir() {
    voltar()
    avisar('Excluído.', mudar(d => { d.orcamentos = d.orcamentos.filter(o => o.id !== orcamento.id) }))
  }
  return (
    <Tela titulo={orcamento.nome} comVoltar>
      <p><small>{nomePeriodo(orcamento.periodo, s)}</small></p>
      <CartaoOrcamento orcamento={orcamento} s={s} modo="restante" />
      {orcamento.contas.length > 0 && !orcamento.contas.some(id => e.contas.some(c => c.id === id)) &&
        <p className="erro">A conta deste orçamento foi excluída. Toque em Editar e escolha outra.</p>}
      <div className="linha">
        <button type="button" className="secundario" onClick={() => setFolha('editar')}>Editar</button>
        <button type="button" className="secundario despesa" onClick={excluir}>Excluir</button>
      </div>
      <h3>Registros que entraram na conta</h3>
      <ListaRegistros ids={new Set(registrosOrcamento(e, orcamento, desloc).map(r => r.id))} />
      {folha === 'editar' && <FormOrcamento orcamento={orcamento} fechar={() => setFolha(null)} />}
    </Tela>
  )
}

export default function Orcamentos({ id, extra }) {
  const e = useDados()
  const [aba, setAba] = useState(lembrado.aba)
  const [desloc, setDesloc] = useState(lembrado.desloc)
  const [modo, setModo] = useState('gasto')
  const [ordem, setOrdem] = useState('nome')
  const [criando, setCriando] = useState(false)
  const um = e.orcamentos.find(o => o.id === id)
  if (um) return <UmOrcamento orcamento={um} desloc={Number(extra) || 0} />

  const trocarAba = a => { lembrado.aba = a; lembrado.desloc = 0; setAba(a); setDesloc(0) }
  const andar = n => { lembrado.desloc = desloc + n; setDesloc(desloc + n) }
  const itens = e.orcamentos.filter(o => o.periodo === aba)
    .map(o => ({ o, s: situacaoOrcamento(e, o, desloc) }))
    .sort((a, b) => ordem === 'nome' ? a.o.nome.localeCompare(b.o.nome, 'pt-BR') : b.s.gasto / b.s.limite - a.s.gasto / a.s.limite)
  const total = totalOrcamentos(itens.map(i => i.s))
  const rotulo = aba !== 'unica' && nomePeriodo(aba, situacaoOrcamento(e, { periodo: aba, valor: 0, moeda: 'BRL', categorias: [], contas: [], etiquetas: [] }, desloc))

  return (
    <Tela titulo="Orçamentos" comVoltar rodape={e.orcamentos.length > 0 && <button type="button" className="principal" onClick={() => setCriando(true)}>Criar orçamento</button>}>
      <Segmentos opcoes={PERIODOS} valor={aba} mudar={trocarAba} />
      {rotulo && (
        <div className="periodo">
          <button type="button" className="icone" aria-label="Período anterior" onClick={() => andar(-1)}><ChevronLeft aria-hidden /></button>
          <strong>{rotulo}</strong>
          <button type="button" className="icone" aria-label="Próximo período" onClick={() => andar(1)}><ChevronRight aria-hidden /></button>
        </div>
      )}
      {!itens.length && <Vazio frase="Nenhum orçamento neste tipo de período." botao={!e.orcamentos.length && 'Criar orçamento'} aoTocar={() => setCriando(true)} />}
      {itens.length > 0 && (
        <>
          <Segmentos opcoes={[['gasto', 'Gasto (%)'], ['restante', 'Restante (R$)']]} valor={modo} mudar={setModo} />
          <div className="cartao total">
            <small>Total do período</small>
            <strong className="saldo">{modo === 'gasto' ? `${porcento(total.gasto, total.limite)}%` : formatar(total.restante)}</strong>
            <small>Gasto {formatar(total.gasto)} de {formatar(total.limite)}</small>
          </div>
          <label className="ordem">Ordenar por
            <select value={ordem} onChange={ev => setOrdem(ev.target.value)}><option value="nome">Nome</option><option value="uso">Uso</option></select>
          </label>
          {itens.map(({ o, s }) => <CartaoOrcamento key={o.id} orcamento={o} s={s} modo={modo} aoTocar={() => ir(`orcamentos/${o.id}/${desloc}`)} />)}
        </>
      )}
      {criando && <FormOrcamento fechar={periodo => { setCriando(false); if (periodo) trocarAba(periodo) }} />}
    </Tela>
  )
}
