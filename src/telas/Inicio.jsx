import { useState } from 'react'
import { Bell, EllipsisVertical, X } from 'lucide-react'
import { Cartao, Folha, Item, Segmentos, Tela, Vazio, avisar, dataPorExtenso, ir } from '../ui.jsx'
import { CARTOES } from '../cartoes.jsx'
import { alertas, conta, formatar, hoje, moverCartao, orcamentosAtuais, saldoConta, saldoTotal } from '../calculos.js'
import { mudar, useDados } from '../dados.js'
import { FormConta } from './Contas.jsx'
import { CartaoOrcamento, FormOrcamento, STATUS } from './Orcamentos.jsx'
import { CartaoMeta, FormMeta } from './Metas.jsx'

const lembrado = { aba: 'contas' }

function Sino({ e }) {
  const [aberto, setAberto] = useState(false)
  const { pagamentos, orcamentos } = alertas(e)
  const quantos = pagamentos.length + orcamentos.length
  return (
    <>
      <button type="button" className="icone sino" aria-label={quantos ? `Avisos: ${quantos}` : 'Avisos'} onClick={() => setAberto(true)}>
        <Bell aria-hidden />{quantos > 0 && <span className="ponto" />}
      </button>
      {aberto && (
        <Folha titulo="Avisos" fechar={() => setAberto(false)}>
          {!quantos && <p className="vazio">Nada para resolver agora.</p>}
          {pagamentos.map(p => <Item key={p.id} titulo={p.nome} valor={formatar(p.valor, conta(e, p.contaId).moeda)}
            apoio={p.proxima < hoje() ? `Atrasado desde ${dataPorExtenso(p.proxima)}` : 'Vence hoje'} aoTocar={() => ir('planejados/' + p.id)} />)}
          {orcamentos.map(({ o, s }) => <Item key={o.id} titulo={o.nome} apoio={'Orçamento: ' + STATUS[s.status][0].toLowerCase()} aoTocar={() => ir(`orcamentos/${o.id}/0`)} />)}
        </Folha>
      )}
    </>
  )
}

function Painel({ e }) {
  const [menu, setMenu] = useState(null) // id do cartão ou 'adicionar'
  const cartoes = e.painel.map(id => CARTOES.find(x => x.id === id)).filter(Boolean)
  const fora = CARTOES.filter(x => !e.painel.includes(x.id))
  const alterar = fn => mudar(d => { d.painel = fn(d.painel) })
  const mover = passo => { alterar(p => moverCartao(p, menu, passo)); setMenu(null) }
  function remover() {
    avisar('Cartão removido', alterar(p => p.filter(id => id !== menu)))
    setMenu(null)
  }
  return (
    <>
      {cartoes.map(x => (
        <Cartao key={x.id} titulo={x.titulo} pergunta={x.pergunta}
          menu={<button type="button" className="icone" aria-label={`Menu de ${x.titulo}`} onClick={() => setMenu(x.id)}><EllipsisVertical aria-hidden /></button>}>
          <x.Conteudo e={e} chave="30D" />
        </Cartao>
      ))}
      {fora.length > 0 && <button type="button" className="secundario" onClick={() => setMenu('adicionar')}>Adicionar cartões</button>}
      {menu && menu !== 'adicionar' && (
        <Folha titulo="Cartão" fechar={() => setMenu(null)}>
          <button type="button" className="secundario" onClick={() => mover(-1)}>Subir</button>
          <button type="button" className="secundario" onClick={() => mover(1)}>Descer</button>
          <button type="button" className="secundario despesa" onClick={remover}>Remover</button>
        </Folha>
      )}
      {menu === 'adicionar' && (
        <Folha titulo="Adicionar cartões" fechar={() => setMenu(null)}>
          {!fora.length && <p className="vazio">Todos os cartões já estão no Início.</p>}
          {fora.map(x => <Item key={x.id} titulo={x.titulo} apoio={x.pergunta} aoTocar={() => alterar(p => [...p, x.id])} />)}
        </Folha>
      )}
    </>
  )
}

export default function Inicio() {
  const e = useDados()
  const [aba, setAba] = useState(lembrado.aba)
  const [criando, setCriando] = useState(null) // 'conta', 'orcamento' ou 'meta'
  const fechar = () => setCriando(null)
  const orcamentos = orcamentosAtuais(e)
  return (
    <Tela titulo="Início" acoes={<Sino e={e} />}>
      <p className="numero"><small>Saldo total</small><strong className="saldo">{formatar(saldoTotal(e))}</strong></p>
      <Segmentos opcoes={[['contas', 'Contas'], ['planos', 'Orçamentos & Metas']]} valor={aba} mudar={a => { lembrado.aba = a; setAba(a) }} />
      {aba === 'contas' ? (
        <>
          <div className="grade contas">
            {e.contas.map(c => (
              <a key={c.id} className="atalho conta" style={{ borderLeftColor: c.cor }} href={`#/contas/${c.id}`}>
                <span>{c.nome}</span><strong>{formatar(saldoConta(e, c.id), c.moeda)}</strong>
              </a>
            ))}
            <button type="button" className="atalho adicionar-conta" onClick={() => setCriando('conta')}>Adicionar conta</button>
          </div>
          {e.dicaPlanejados && !e.planejados.length && (
            <div className="cartao grande dica-planejados">
              <a href="#/planejados">Cadastre seus pagamentos planejados para saber o que vence e quando.</a>
              <button type="button" className="icone" aria-label="Fechar dica" onClick={() => mudar(d => { d.dicaPlanejados = false })}><X aria-hidden /></button>
            </div>
          )}
          <p><small>Os cartões mostram os últimos 30 dias.</small></p>
          <Painel e={e} />
        </>
      ) : (
        <>
          <h3>Orçamentos</h3>
          {!orcamentos.length && <Vazio frase="Nenhum orçamento no período atual." />}
          {orcamentos.map(({ o, s }) => <CartaoOrcamento key={o.id} orcamento={o} s={s} modo="restante" aoTocar={() => ir(`orcamentos/${o.id}/0`)} />)}
          <button type="button" className="secundario" onClick={() => setCriando('orcamento')}>Criar orçamento</button>
          <h3>Metas</h3>
          {!e.metas.length && <Vazio frase="Nenhuma meta ainda." />}
          {e.metas.map(m => <CartaoMeta key={m.id} meta={m} aoTocar={() => ir('metas/' + m.id)} />)}
          <button type="button" className="secundario" onClick={() => setCriando('meta')}>Criar meta</button>
        </>
      )}
      {criando === 'conta' && <FormConta fechar={fechar} />}
      {criando === 'orcamento' && <FormOrcamento fechar={fechar} />}
      {criando === 'meta' && <FormMeta fechar={fechar} />}
    </Tela>
  )
}
