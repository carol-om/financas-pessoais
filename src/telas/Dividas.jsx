import { useState } from 'react'
import { Search } from 'lucide-react'
import { Confirmar, Folha, Formulario, Item, Segmentos, Tela, Vazio, avisar, dataPorExtenso, ir, semAcento } from '../ui.jsx'
import { atualizarDivida, excluirDivida, faltaNasDividas, formatar, hoje, registroDeDivida, restanteDivida } from '../calculos.js'
import { mudar, novoId, useDados } from '../dados.js'

const SENTIDOS = [['emprestei', 'Eu emprestei'], ['peguei', 'Eu peguei emprestado']]
const positivo = (v, maximo) => !(v > 0) ? 'Digite um valor maior que zero' : v > maximo ? `Falta só ${formatar(maximo)}` : ''

function FormDivida({ divida, fechar }) {
  const e = useDados()
  const contas = e.contas.filter(c => c.moeda === 'BRL').map(c => [c.id, c.nome])
  const temRegistros = divida && e.registros.some(r => r.dividaId === divida.id)
  const campos = [
    { nome: 'sentido', rotulo: 'Tipo', tipo: 'segmentos', opcoes: SENTIDOS, quando: () => !temRegistros },
    { nome: 'pessoa', rotulo: 'Pessoa', tipo: 'texto', obrigatorio: true },
    { nome: 'motivo', rotulo: 'Motivo', tipo: 'texto' },
    { nome: 'valor', rotulo: 'Valor (R$)', tipo: 'valor' },
    { nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true, erro: 'Escolha a data' },
    { nome: 'movimentar', rotulo: 'Movimentar uma conta', tipo: 'chave', quando: () => !divida && contas.length },
    { nome: 'contaId', rotulo: 'Conta', tipo: 'lista', opcoes: contas, quando: v => !divida && v.movimentar },
  ]
  function salvar({ movimentar, contaId, ...v }) {
    const d = { fechada: false, ...v, id: divida?.id ?? novoId(), pessoa: v.pessoa.trim() }
    avisar('Dívida salva', mudar(estado => {
      const i = estado.dividas.findIndex(x => x.id === d.id)
      if (i < 0) {
        estado.dividas.push(d)
        if (movimentar) estado.registros.push(registroDeDivida(d, 'inicial', { id: novoId(), valor: d.valor, contaId, data: d.data }))
        return
      }
      estado.dividas[i] = d
      // o lançamento inicial acompanha a dívida, para o saldo continuar certo
      const inicial = estado.registros.find(r => r.dividaId === d.id && r.dividaPapel === 'inicial')
      if (inicial) Object.assign(inicial, { valor: d.valor, data: d.data })
      if (divida.valor !== d.valor) atualizarDivida(estado, d.id)
    }))
    fechar()
  }
  const inicial = divida ?? { sentido: 'emprestei', pessoa: '', motivo: '', valor: 0, data: hoje(), movimentar: false, contaId: contas[0]?.[0] }
  return (
    <Folha titulo={divida ? 'Editar dívida' : 'Nova dívida'} fechar={fechar}>
      <Formulario campos={campos} inicial={inicial} aoSalvar={salvar}
        validar={v => positivo(v.valor) ? { valor: positivo(v.valor) } : {}} />
    </Folha>
  )
}

function Pagamento({ divida, fechar }) {
  const e = useDados()
  const contas = e.contas.filter(c => c.moeda === 'BRL').map(c => [c.id, c.nome])
  const falta = restanteDivida(e, divida)
  function salvar(v) {
    let quitou
    const desfazer = mudar(estado => {
      estado.registros.push(registroDeDivida(divida, 'pagamento', { ...v, id: novoId() }))
      atualizarDivida(estado, divida.id)
      quitou = estado.dividas.find(d => d.id === divida.id).fechada
    })
    avisar(quitou ? 'Dívida quitada' : 'Pagamento registrado', desfazer)
    fechar()
  }
  return (
    <Folha titulo="Registrar pagamento" fechar={fechar}>
      {!contas.length ? <Vazio frase="Crie uma conta em reais primeiro." botao="Criar conta" aoTocar={() => ir('contas')} /> : (
        <Formulario inicial={{ valor: falta, contaId: contas[0][0], data: hoje() }} aoSalvar={salvar}
          campos={[
            { nome: 'valor', rotulo: `Valor (falta ${formatar(falta)})`, tipo: 'valor' },
            { nome: 'contaId', rotulo: 'Conta', tipo: 'lista', opcoes: contas },
            { nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true, erro: 'Escolha a data' },
          ]}
          validar={v => positivo(v.valor, falta) ? { valor: positivo(v.valor, falta) } : {}} />
      )}
    </Folha>
  )
}

export default function Dividas({ id }) {
  const e = useDados()
  const [aba, setAba] = useState('ativo')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState(id)
  const [folha, setFolha] = useState(null) // 'nova', 'editar', 'pagar' ou 'excluir'
  const divida = e.dividas.find(d => d.id === aberto)
  const fechar = () => { setFolha(null); setAberto(null) }
  const daAba = e.dividas.filter(d => d.fechada === (aba === 'fechado'))
  const lista = daAba.filter(d => semAcento(`${d.pessoa} ${d.motivo}`).includes(semAcento(busca))).sort((a, b) => b.data.localeCompare(a.data))

  function alternar() {
    avisar(divida.fechada ? 'Dívida reaberta' : 'Dívida fechada', mudar(d => { const x = d.dividas.find(i => i.id === divida.id); x.fechada = !x.fechada }))
    fechar()
  }
  function excluir() {
    avisar('Dívida excluída', mudar(d => excluirDivida(d, divida.id)))
    fechar()
  }

  return (
    <Tela titulo="Dívidas" comVoltar rodape={e.dividas.length > 0 && <button type="button" className="principal" onClick={() => setFolha('nova')}>Adicionar dívida</button>}>
      <Segmentos opcoes={[['ativo', 'Ativo'], ['fechado', 'Fechado']]} valor={aba} mudar={setAba} />
      {!daAba.length && <Vazio frase={aba === 'ativo' ? 'Nenhuma dívida em aberto.' : 'Nenhuma dívida fechada.'} botao={!e.dividas.length && 'Adicionar dívida'} aoTocar={() => setFolha('nova')} />}
      {daAba.length > 0 && <label className="busca"><Search aria-hidden /><input type="search" placeholder="Buscar" aria-label="Buscar dívidas" value={busca} onChange={ev => setBusca(ev.target.value)} /></label>}
      {daAba.length > 0 && !lista.length && <p className="vazio">Nada encontrado.</p>}
      {SENTIDOS.map(([sentido, nome]) => {
        const itens = lista.filter(d => d.sentido === sentido)
        if (!itens.length) return null
        return (
          <section key={sentido}>
            <h3 className="par"><span>{nome}</span><span>{formatar(faltaNasDividas(e, itens))}</span></h3>
            {itens.map(d => <Item key={d.id} titulo={d.pessoa} aoTocar={() => setAberto(d.id)}
              apoio={<>{d.motivo}{d.motivo && <br />}{dataPorExtenso(d.data)} · total {formatar(d.valor)}</>}
              valor={formatar(Math.max(0, restanteDivida(e, d)))} />)}
          </section>
        )
      })}
      {divida && !folha && (
        <Folha titulo={divida.pessoa} fechar={() => setAberto(null)}>
          <p><strong>Falta {formatar(Math.max(0, restanteDivida(e, divida)))}</strong> de {formatar(divida.valor)}<small>{divida.motivo}</small></p>
          {!divida.fechada && restanteDivida(e, divida) > 0 && <button type="button" className="principal" onClick={() => setFolha('pagar')}>Registrar pagamento</button>}
          <button type="button" className="secundario" onClick={alternar}>{divida.fechada ? 'Reabrir' : 'Fechar dívida'}</button>
          <div className="linha">
            <button type="button" className="secundario" onClick={() => setFolha('editar')}>Editar</button>
            <button type="button" className="secundario despesa" onClick={() => setFolha('excluir')}>Excluir</button>
          </div>
          {e.registros.filter(r => r.dividaId === divida.id).map(r => (
            <Item key={r.id} titulo={r.nota} apoio={dataPorExtenso(r.data)} valor={formatar(r.valor)} aoTocar={() => ir('registro/' + r.id)} />
          ))}
        </Folha>
      )}
      {divida && folha === 'pagar' && <Pagamento divida={divida} fechar={fechar} />}
      {divida && folha === 'excluir' && (
        <Confirmar titulo="Excluir dívida?" botao="Excluir" sim={excluir} fechar={() => setFolha(null)}
          texto={`Os registros ligados a ela (${e.registros.filter(r => r.dividaId === divida.id).length}) também serão apagados, e os saldos voltam ao que eram.`} />
      )}
      {(folha === 'nova' || (folha === 'editar' && divida)) && <FormDivida divida={folha === 'editar' ? divida : null} fechar={fechar} />}
    </Tela>
  )
}
