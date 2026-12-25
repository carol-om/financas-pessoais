import { useState } from 'react'
import { Search } from 'lucide-react'
import { Folha, Formulario, Item, Tela, Vazio, avisar, dataPorExtenso, ir, semAcento } from '../ui.jsx'
import { diasEntre, formatar, conta, hoje } from '../calculos.js'
import { mudar, novoId, useDados } from '../dados.js'
import { Recibo } from './Registro.jsx'

function situacao(validade) {
  const n = diasEntre(hoje(), validade)
  if (n < 0) return ['Vencida', 'despesa']
  if (n === 0) return ['Vence hoje', 'alerta']
  return [`Vence em ${n} ${n === 1 ? 'dia' : 'dias'}`, n <= 30 ? 'alerta' : '']
}

function FormGarantia({ garantia, fechar }) {
  const e = useDados()
  const registros = e.registros.filter(r => r.tipo === 'despesa').sort((a, b) => b.data.localeCompare(a.data))
    .map(r => [r.id, `${dataPorExtenso(r.data)} · ${r.nota ? r.nota + ' · ' : ''}${formatar(r.valor, conta(e, r.contaId).moeda)}`])
  const campos = [
    { nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
    { nome: 'compra', rotulo: 'Data da compra', tipo: 'data', obrigatorio: true, erro: 'Escolha a data' },
    { nome: 'validade', rotulo: 'Válida até', tipo: 'data', obrigatorio: true, erro: 'Escolha a data' },
    { nome: 'registroId', rotulo: 'Registro ligado (opcional)', tipo: 'lista', opcoes: [['', 'Nenhum'], ...registros] },
  ]
  function salvar(v) {
    const g = { ...v, id: garantia?.id ?? novoId(), nome: v.nome.trim() }
    avisar('Garantia salva', mudar(d => {
      const i = d.garantias.findIndex(x => x.id === g.id)
      if (i < 0) d.garantias.push(g)
      else d.garantias[i] = g
    }))
    fechar()
  }
  return (
    <Folha titulo={garantia ? 'Editar garantia' : 'Nova garantia'} fechar={fechar}>
      <Formulario campos={campos} inicial={garantia ?? { nome: '', compra: hoje(), validade: '', registroId: '' }} aoSalvar={salvar}
        validar={v => v.validade && v.validade < v.compra ? { validade: 'A validade precisa ser depois da compra' } : {}} />
    </Folha>
  )
}

export default function Garantias({ id }) {
  const e = useDados()
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState(id)
  const [editando, setEditando] = useState(null) // 'nova' ou a garantia
  const garantia = e.garantias.find(g => g.id === aberto)
  const registro = e.registros.find(r => r.id === garantia?.registroId)
  const lista = e.garantias.filter(g => semAcento(g.nome).includes(semAcento(busca))).sort((a, b) => a.validade.localeCompare(b.validade))

  function excluir() {
    avisar('Excluído.', mudar(d => { d.garantias = d.garantias.filter(g => g.id !== garantia.id) }))
    setAberto(null)
  }
  return (
    <Tela titulo="Garantias" comVoltar rodape={e.garantias.length > 0 && <button type="button" className="principal" onClick={() => setEditando('nova')}>Adicionar garantia</button>}>
      {!e.garantias.length && <Vazio frase="Nenhuma garantia guardada." botao="Adicionar garantia" aoTocar={() => setEditando('nova')} />}
      {e.garantias.length > 0 && <label className="busca"><Search aria-hidden /><input type="search" placeholder="Buscar" aria-label="Buscar garantias" value={busca} onChange={ev => setBusca(ev.target.value)} /></label>}
      {e.garantias.length > 0 && !lista.length && <p className="vazio">Nada encontrado.</p>}
      {lista.map(g => {
        const [texto, classe] = situacao(g.validade)
        return <Item key={g.id} titulo={g.nome} aoTocar={() => setAberto(g.id)}
          apoio={<><span className={classe}>{texto}</span><br />até {dataPorExtenso(g.validade)}</>} />
      })}
      {garantia && (
        <Folha titulo={garantia.nome} fechar={() => setAberto(null)}>
          <p>{situacao(garantia.validade)[0]}<small>Comprado em {dataPorExtenso(garantia.compra)} · válida até {dataPorExtenso(garantia.validade)}</small></p>
          {registro && <button type="button" className="principal" onClick={() => ir('registro/' + registro.id)}>Abrir registro</button>}
          {registro?.anexos.map(n => <Recibo key={n} nome={n} />)}
          <div className="linha">
            <button type="button" className="secundario" onClick={() => { setEditando(garantia); setAberto(null) }}>Editar</button>
            <button type="button" className="secundario despesa" onClick={excluir}>Excluir</button>
          </div>
        </Folha>
      )}
      {editando && <FormGarantia garantia={editando === 'nova' ? null : editando} fechar={() => setEditando(null)} />}
    </Tela>
  )
}
