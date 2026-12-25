import { useState } from 'react'
import { Barra, Folha, Formulario, Tela, Vazio, avisar } from '../ui.jsx'
import { CORES, ICONES } from '../constantes.js'
import { formatar, guardarNaMeta, porcento } from '../calculos.js'
import { mudar, novoId, useDados } from '../dados.js'

const AVISO = 'A meta é uma anotação. O dinheiro continua nas suas contas.'

export function CartaoMeta({ meta, aoTocar }) {
  const Icone = ICONES[meta.icone] ?? ICONES.alvo
  const pct = porcento(meta.guardado, meta.alvo)
  return (
    <button type="button" className="item orcamento" onClick={aoTocar}>
      <span className="par"><span className="bolha" style={{ background: meta.cor }}><Icone aria-hidden /></span><strong>{meta.nome}</strong><strong>{pct}%</strong></span>
      <Barra pct={pct} texto={`${formatar(meta.guardado)} de ${formatar(meta.alvo)}`} />
    </button>
  )
}

export function FormMeta({ meta, fechar }) {
  const campos = [
    { nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
    { nome: 'alvo', rotulo: 'Quanto quer juntar', tipo: 'valor' },
    { nome: 'guardado', rotulo: 'Já guardado', tipo: 'valor' },
    { nome: 'icone', rotulo: 'Ícone', tipo: 'icone' },
    { nome: 'cor', rotulo: 'Cor', tipo: 'cor', opcoes: CORES },
  ]
  function salvar(v) {
    const m = { ...v, id: meta?.id ?? novoId(), nome: v.nome.trim(), guardado: Math.abs(v.guardado) }
    avisar('Meta salva', mudar(d => {
      const i = d.metas.findIndex(x => x.id === m.id)
      if (i < 0) d.metas.push(m)
      else d.metas[i] = m
    }))
    fechar()
  }
  return (
    <Folha titulo={meta ? 'Editar meta' : 'Nova meta'} fechar={fechar}>
      <p><small>{AVISO}</small></p>
      <Formulario campos={campos} inicial={meta ?? { nome: '', alvo: 0, guardado: 0, icone: 'alvo', cor: CORES[0] }} aoSalvar={salvar}
        validar={v => !(v.alvo > 0) ? { alvo: 'Digite um valor maior que zero' } : {}} />
    </Folha>
  )
}

export default function Metas({ id }) {
  const e = useDados()
  const [aberto, setAberto] = useState(id)
  const [folha, setFolha] = useState(null) // 'guardar', 'retirar', 'editar' ou 'nova'
  const meta = e.metas.find(m => m.id === aberto)
  const fechar = () => { setFolha(null); setAberto(null) }

  function movimentar({ valor }) {
    const sinal = folha === 'guardar' ? 1 : -1
    avisar(folha === 'guardar' ? 'Valor guardado' : 'Valor retirado', mudar(d => guardarNaMeta(d, meta.id, sinal * valor)))
    fechar()
  }
  function excluir() {
    avisar('Excluído.', mudar(d => { d.metas = d.metas.filter(m => m.id !== meta.id) }))
    fechar()
  }
  return (
    <Tela titulo="Metas" comVoltar rodape={e.metas.length > 0 && <button type="button" className="principal" onClick={() => setFolha('nova')}>Criar meta</button>}>
      {!e.metas.length && <Vazio frase="Nenhuma meta ainda." botao="Criar meta" aoTocar={() => setFolha('nova')} />}
      {e.metas.map(m => <CartaoMeta key={m.id} meta={m} aoTocar={() => setAberto(m.id)} />)}
      {meta && !folha && (
        <Folha titulo={meta.nome} fechar={() => setAberto(null)}>
          <p><strong>{formatar(meta.guardado)}</strong> de {formatar(meta.alvo)}<small>{AVISO}</small></p>
          <button type="button" className="principal" onClick={() => setFolha('guardar')}>Guardar</button>
          <button type="button" className="secundario" onClick={() => setFolha('retirar')}>Retirar</button>
          <div className="linha">
            <button type="button" className="secundario" onClick={() => setFolha('editar')}>Editar</button>
            <button type="button" className="secundario despesa" onClick={excluir}>Excluir</button>
          </div>
        </Folha>
      )}
      {meta && (folha === 'guardar' || folha === 'retirar') && (
        <Folha titulo={folha === 'guardar' ? 'Guardar' : 'Retirar'} fechar={fechar}>
          <p><small>{AVISO}</small></p>
          <Formulario campos={[{ nome: 'valor', rotulo: 'Valor', tipo: 'valor' }]} inicial={{ valor: 0 }} aoSalvar={movimentar}
            validar={v => !(v.valor > 0) ? { valor: 'Digite um valor maior que zero' }
              : folha === 'retirar' && v.valor > meta.guardado ? { valor: `Você só guardou ${formatar(meta.guardado)}` } : {}} />
        </Folha>
      )}
      {(folha === 'nova' || (folha === 'editar' && meta)) && <FormMeta meta={folha === 'editar' ? meta : null} fechar={fechar} />}
    </Tela>
  )
}
