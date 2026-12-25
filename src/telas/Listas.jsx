import { useRef, useState } from 'react'
import { EllipsisVertical, GripVertical } from 'lucide-react'
import { Share } from '@capacitor/share'
import { Folha, Formulario, Item, Tela, Vazio, avisar, ir, textoValor, voltar } from '../ui.jsx'
import { calcular, formatar, itensOrdenados, moverItem, totalLista } from '../calculos.js'
import { mudar, novoId, useDados } from '../dados.js'

const contagem = l => `${l.itens.filter(i => i.feito).length} de ${l.itens.length} ${l.itens.length === 1 ? 'item' : 'itens'}`
const naLista = (id, fn) => mudar(d => fn(d.listas.find(l => l.id === id), d))

function FormNome({ titulo, nome = '', salvar, fechar }) {
  return (
    <Folha titulo={titulo} fechar={fechar}>
      <Formulario campos={[{ nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true }]} inicial={{ nome }} aoSalvar={v => { salvar(v.nome.trim()); fechar() }} />
    </Folha>
  )
}

function compartilhar(lista) {
  const linhas = itensOrdenados(lista.itens).map(i => `${i.feito ? '[x]' : '[ ]'} ${i.nome}${i.preco ? ' - ' + formatar(i.preco) : ''}`)
  const texto = [lista.nome, ...linhas, 'Total estimado: ' + formatar(totalLista(lista))].join('\n')
  Share.share({ title: lista.nome, text: texto }).catch(err => {
    if (!/cancel/i.test(err.message)) avisar('Não foi possível compartilhar')
  })
}

function UmaLista({ lista }) {
  const [nome, setNome] = useState('')
  const [preco, setPreco] = useState('')
  const [erro, setErro] = useState('')
  const [folha, setFolha] = useState(null) // 'menu', 'renomear' ou o item
  const [arrasto, setArrasto] = useState(null) // ordem provisória enquanto arrasta
  const campoNome = useRef()
  const itens = itensOrdenados(arrasto ?? lista.itens)
  const item = lista.itens.find(i => i.id === folha?.id)

  function adicionar(ev) {
    ev.preventDefault()
    if (!nome.trim()) return setErro('Digite o nome do item')
    naLista(lista.id, l => l.itens.push({ id: novoId(), nome: nome.trim(), preco: Math.abs(calcular(preco)), feito: false }))
    setNome(''); setPreco(''); setErro('')
    campoNome.current.focus()
  }
  function arrastar(ev, id) {
    ev.preventDefault()
    let ordem = lista.itens
    const mover = m => {
      const alvo = document.elementFromPoint(m.clientX, m.clientY)?.closest('[data-id]')?.dataset.id
      if (alvo && alvo !== id) setArrasto(ordem = moverItem(ordem, id, alvo))
    }
    const soltar = () => {
      removeEventListener('pointermove', mover)
      removeEventListener('pointerup', soltar)
      removeEventListener('pointercancel', soltar)
      if (ordem !== lista.itens) naLista(lista.id, l => { l.itens = ordem })
      setArrasto(null)
    }
    addEventListener('pointermove', mover)
    addEventListener('pointerup', soltar)
    addEventListener('pointercancel', soltar)
  }
  function moverUm(passo) {
    const grupo = itens.filter(i => i.feito === item.feito)
    const vizinho = grupo[grupo.findIndex(i => i.id === item.id) + passo]
    if (vizinho) naLista(lista.id, l => { l.itens = moverItem(l.itens, item.id, vizinho.id) })
    setFolha(null)
  }
  function excluirItem() {
    avisar('Excluído.', naLista(lista.id, l => { l.itens = l.itens.filter(i => i.id !== item.id) }))
    setFolha(null)
  }
  function excluirLista() {
    voltar()
    avisar('Excluído.', mudar(d => { d.listas = d.listas.filter(l => l.id !== lista.id) }))
  }

  return (
    <Tela titulo={lista.nome} comVoltar acoes={<button type="button" className="icone" aria-label="Menu da lista" onClick={() => setFolha('menu')}><EllipsisVertical aria-hidden /></button>}>
      <p><small>{contagem(lista)} · total estimado {formatar(totalLista(lista))}</small></p>
      <form className="linha adicionar" onSubmit={adicionar} noValidate>
        <input ref={campoNome} className="grande" placeholder="Item" aria-label="Nome do item" value={nome} enterKeyHint="done" onChange={ev => setNome(ev.target.value)} />
        <input inputMode="decimal" placeholder="Preço" aria-label="Preço" value={preco} enterKeyHint="done" onChange={ev => setPreco(ev.target.value)} />
        <button type="submit" className="principal" aria-label="Adicionar item">+</button>
      </form>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {!itens.length && <p className="vazio">Lista vazia. Escreva o primeiro item acima.</p>}
      {itens.map(i => (
        <div key={i.id} data-id={i.feito ? undefined : i.id} className={'compra' + (i.feito ? ' feito' : '')}>
          {!i.feito && <span className="alca" onPointerDown={ev => arrastar(ev, i.id)}><GripVertical aria-label="Arrastar" /></span>}
          <label><input type="checkbox" checked={i.feito} onChange={() => naLista(lista.id, l => { const x = l.itens.find(y => y.id === i.id); x.feito = !x.feito })} />
            <span>{i.nome}</span>{i.preco > 0 && <span className="valor">{formatar(i.preco)}</span>}</label>
          <button type="button" className="icone" aria-label={`Menu de ${i.nome}`} onClick={() => setFolha({ id: i.id })}><EllipsisVertical aria-hidden /></button>
        </div>
      ))}
      {folha === 'menu' && (
        <Folha titulo={lista.nome} fechar={() => setFolha(null)}>
          <button type="button" className="secundario" onClick={() => { setFolha(null); compartilhar(lista) }}>Compartilhar</button>
          <button type="button" className="secundario" onClick={() => setFolha('renomear')}>Renomear</button>
          <button type="button" className="secundario despesa" onClick={excluirLista}>Excluir lista</button>
        </Folha>
      )}
      {folha === 'renomear' && <FormNome titulo="Renomear lista" nome={lista.nome} fechar={() => setFolha(null)} salvar={n => naLista(lista.id, l => { l.nome = n })} />}
      {item && (
        <Folha titulo="Editar item" fechar={() => setFolha(null)}>
          <Formulario inicial={{ nome: item.nome, preco: textoValor(item.preco) }}
            campos={[{ nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true }, { nome: 'preco', rotulo: 'Preço', tipo: 'texto', teclado: 'decimal' }]}
            aoSalvar={v => { naLista(lista.id, l => Object.assign(l.itens.find(x => x.id === item.id), { nome: v.nome.trim(), preco: Math.abs(calcular(v.preco)) })); setFolha(null) }} />
          <div className="linha">
            <button type="button" className="secundario" onClick={() => moverUm(-1)}>Subir</button>
            <button type="button" className="secundario" onClick={() => moverUm(1)}>Descer</button>
          </div>
          <button type="button" className="secundario despesa" onClick={excluirItem}>Excluir item</button>
        </Folha>
      )}
    </Tela>
  )
}

export default function Listas({ id }) {
  const e = useDados()
  const [criando, setCriando] = useState(false)
  const lista = e.listas.find(l => l.id === id)
  if (lista) return <UmaLista lista={lista} />
  const criar = nome => {
    const nova = { id: novoId(), nome, itens: [] }
    mudar(d => { d.listas.push(nova) })
    ir('listas/' + nova.id)
  }
  return (
    <Tela titulo="Listas de compras" comVoltar rodape={e.listas.length > 0 && <button type="button" className="principal" onClick={() => setCriando(true)}>Criar lista</button>}>
      {!e.listas.length && <Vazio frase="Nenhuma lista ainda." botao="Criar lista" aoTocar={() => setCriando(true)} />}
      {e.listas.map(l => <Item key={l.id} titulo={l.nome} apoio={contagem(l)} valor={formatar(totalLista(l))} aoTocar={() => ir('listas/' + l.id)} />)}
      {criando && <FormNome titulo="Nova lista" fechar={() => setCriando(false)} salvar={criar} />}
    </Tela>
  )
}
