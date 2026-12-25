import { useState } from 'react'
import { Confirmar, Folha, Formulario, ListaRegistros, Tela, Vazio, avisar, ir, voltar } from '../ui.jsx'
import { CORES, MOEDAS, TIPOS_CONTA } from '../constantes.js'
import { doRegistro, excluirConta, formatar, saldoConta, subtotal } from '../calculos.js'
import { mudar, novoId, useDados } from '../dados.js'

const lerCotacao = t => Number(String(t ?? '').replace(',', '.'))

export function FormConta({ conta, fechar }) {
  const e = useDados()
  const temRegistros = conta && e.registros.some(r => doRegistro(r, conta.id))
  const inicial = conta
    ? { ...conta, saldo: saldoConta(e, conta.id), cotacao: String(e.cambio[conta.moeda] ?? '').replace('.', ',') }
    : { nome: '', tipo: 'corrente', moeda: 'BRL', saldo: 0, cor: CORES[0], limite: 0, cotacao: '' }
  const campos = [
    { nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
    { nome: 'tipo', rotulo: 'Tipo', tipo: 'lista', opcoes: TIPOS_CONTA },
    { nome: 'moeda', rotulo: 'Moeda', tipo: 'lista', opcoes: MOEDAS, quando: () => !temRegistros },
    { nome: 'cotacao', rotulo: 'Cotação', tipo: 'texto', teclado: 'decimal', quando: v => v.moeda !== 'BRL' },
    { nome: 'saldo', rotulo: 'Saldo atual', tipo: 'valor', negativo: true },
    { nome: 'limite', rotulo: 'Limite (opcional)', tipo: 'valor', quando: v => v.tipo === 'credito' || v.tipo === 'corrente' },
    { nome: 'cor', rotulo: 'Cor', tipo: 'cor', opcoes: CORES },
  ]
  // a pergunta da cotação muda com a moeda
  const comPergunta = v => campos.map(c => c.nome === 'cotacao'
    ? { ...c, rotulo: `1 ${MOEDAS.find(m => m[0] === v.moeda)[2]} vale quantos reais?` } : c)

  function salvar({ saldo, cotacao, ...v }) {
    const desfazer = mudar(d => {
      if (v.moeda !== 'BRL') d.cambio[v.moeda] = lerCotacao(cotacao)
      const dados = { nome: v.nome.trim(), tipo: v.tipo, moeda: v.moeda, cor: v.cor, limite: v.tipo === 'credito' || v.tipo === 'corrente' ? Math.abs(v.limite) : 0 }
      if (!conta) return void d.contas.push({ id: novoId(), saldoInicial: saldo, ...dados })
      const c = d.contas.find(x => x.id === conta.id)
      c.saldoInicial += saldo - saldoConta(d, c.id)
      Object.assign(c, dados)
    })
    avisar('Conta salva', desfazer)
    fechar()
  }
  return (
    <Folha titulo={conta ? 'Editar conta' : 'Nova conta'} fechar={fechar}>
      <Formulario campos={comPergunta} inicial={inicial} aoSalvar={salvar}
        validar={v => v.moeda !== 'BRL' && !(lerCotacao(v.cotacao) > 0) ? { cotacao: 'Digite a cotação, por exemplo 5,40' } : {}} />
    </Folha>
  )
}

function UmaConta({ conta }) {
  const e = useDados()
  const [folha, setFolha] = useState(null)
  const quantos = e.registros.filter(r => doRegistro(r, conta.id)).length
  function excluir() {
    voltar()
    mudar(d => excluirConta(d, conta.id))
    avisar('Conta excluída')
  }
  return (
    <Tela titulo={conta.nome} comVoltar>
      <div className="cartao destaque" style={{ borderLeftColor: conta.cor }}>
        <small>Saldo</small><strong className="saldo">{formatar(saldoConta(e, conta.id), conta.moeda)}</strong>
        {conta.limite > 0 && <small>Limite: {formatar(conta.limite, conta.moeda)}</small>}
      </div>
      <div className="linha">
        <button type="button" className="secundario" onClick={() => setFolha('editar')}>Editar</button>
        <button type="button" className="secundario despesa" onClick={() => setFolha('excluir')}>Excluir</button>
      </div>
      <ListaRegistros contaId={conta.id} />
      {folha === 'editar' && <FormConta conta={conta} fechar={() => setFolha(null)} />}
      {folha === 'excluir' && (
        <Confirmar titulo="Excluir conta?" fechar={() => setFolha(null)} botao="Excluir" sim={excluir}
          texto={`${conta.nome} será excluída junto com ${quantos} ${quantos === 1 ? 'registro' : 'registros'}. Não dá para desfazer.${e.registros.some(r => r.dividaId && doRegistro(r, conta.id)) ? ' Há registros de dívidas nesta conta: os pagamentos apagados voltam a ser devidos.' : ''}`} />
      )}
    </Tela>
  )
}

export default function Contas({ id }) {
  const e = useDados()
  const [criando, setCriando] = useState(false)
  const uma = e.contas.find(c => c.id === id)
  if (uma) return <UmaConta conta={uma} />
  return (
    <Tela titulo="Contas" rodape={e.contas.length > 0 && <button type="button" className="principal" onClick={() => setCriando(true)}>Adicionar conta</button>}>
      {!e.contas.length && <Vazio frase="Nenhuma conta ainda." botao="Adicionar conta" aoTocar={() => setCriando(true)} />}
      {TIPOS_CONTA.map(([tipo, nome]) => {
        const contas = e.contas.filter(c => c.tipo === tipo)
        if (!contas.length) return null
        return (
          <details key={tipo} className="secao" open>
            <summary><span>{nome} ({contas.length})</span><span className="valor">{formatar(subtotal(e, contas))}</span></summary>
            {contas.map(c => (
              <button key={c.id} type="button" className="item conta" style={{ borderLeftColor: c.cor }} onClick={() => ir('contas/' + c.id)}>
                <span className="texto"><strong>{c.nome}</strong></span>
                <span className="valor">{formatar(saldoConta(e, c.id), c.moeda)}</span>
              </button>
            ))}
          </details>
        )
      })}
      {criando && <FormConta fechar={() => setCriando(false)} />}
    </Tela>
  )
}
