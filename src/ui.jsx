import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, ArrowRightLeft, Clock, Search, X } from 'lucide-react'
import { ICONES } from './constantes.js'
import { calcular, conta, doRegistro, formatar } from './calculos.js'
import { dados, useDados } from './dados.js'

export const avisar = (texto, desfazer) => window.dispatchEvent(new CustomEvent('aviso', { detail: desfazer ? { texto, desfazer } : texto }))
export const voltar = () => history.length > 1 ? history.back() : location.replace('#/')
export const ir = rota => { location.hash = '/' + rota }

export function categoria(id) {
  if (!id) return { nome: 'Transferência', Icone: ArrowRightLeft, cor: '#5B6875' }
  const [g, s] = id.split('/')
  const grupos = dados().categorias
  const grupo = grupos.find(x => x.id === g) ?? grupos.find(x => x.id === 'outros')
  return { nome: grupo.subs.find(x => x.id === s)?.nome ?? grupo.nome, Icone: ICONES[grupo.icone] ?? ICONES.formas, cor: grupo.cor }
}

export function Tela({ titulo, comVoltar, acoes, rodape, children }) {
  return (
    <>
      <header className="topo">
        {comVoltar && <button type="button" className="icone" aria-label="Voltar" onClick={voltar}><ArrowLeft aria-hidden /></button>}
        <h1>{titulo}</h1>{acoes}
      </header>
      <main>{children}{rodape && <div className="rodape">{rodape}</div>}</main>
    </>
  )
}

export const Vazio = ({ frase, botao, aoTocar }) => (
  <div className="vazio"><p>{frase}</p>{botao && <button type="button" className="principal" onClick={aoTocar}>{botao}</button>}</div>
)

export function Item({ Icone, cor, titulo, apoio, valor, classe = '', aoTocar }) {
  return (
    <button type="button" className="item" onClick={aoTocar}>
      {Icone && <span className="bolha" style={{ background: cor }}><Icone aria-hidden /></span>}
      <span className="texto"><strong>{titulo}</strong>{apoio && <small>{apoio}</small>}</span>
      {valor && <span className={'valor ' + classe}>{valor}</span>}
    </button>
  )
}

export function Folha({ titulo, fechar, children }) {
  const ref = useRef()
  useEffect(() => { ref.current.open || ref.current.showModal() }, [])
  return createPortal(
    <dialog ref={ref} className="folha" aria-label={titulo} onClose={e => e.target === ref.current && fechar()}>
      <header><h2>{titulo}</h2><button type="button" className="icone" aria-label="Fechar" onClick={fechar}><X aria-hidden /></button></header>
      {children}
    </dialog>, document.body)
}

export function Confirmar({ titulo, texto, botao, sim, fechar }) {
  return (
    <Folha titulo={titulo} fechar={fechar}>
      <p>{texto}</p>
      <button type="button" className="perigo" onClick={sim}>{botao}</button>
    </Folha>
  )
}

export function Aviso() {
  const [aviso, setAviso] = useState(null)
  useEffect(() => {
    let tempo
    const ouvir = ({ detail }) => {
      setAviso(typeof detail === 'string' ? { texto: detail } : detail)
      clearTimeout(tempo)
      tempo = setTimeout(() => setAviso(null), 6000)
    }
    addEventListener('aviso', ouvir)
    return () => removeEventListener('aviso', ouvir)
  }, [])
  if (!aviso) return null
  return (
    <div className="aviso" role="status">
      <span>{aviso.texto}</span>
      {aviso.desfazer && <button type="button" onClick={() => { aviso.desfazer(); setAviso(null) }}>Desfazer</button>}
    </div>
  )
}

export function Segmentos({ opcoes, valor, mudar }) {
  return (
    <div className="segmentos" role="radiogroup">
      {opcoes.map(([v, rotulo]) => <button key={v} type="button" role="radio" aria-checked={v === valor} onClick={() => mudar(v)}>{rotulo}</button>)}
    </div>
  )
}

export const semAcento = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export function SeletorCategoria({ receita, escolher, fechar }) {
  const { categorias } = useDados()
  const [busca, setBusca] = useState('')
  const serve = nome => semAcento(nome).includes(semAcento(busca))
  return (
    <Folha titulo="Categoria" fechar={fechar}>
      <input type="search" placeholder="Buscar categoria" aria-label="Buscar categoria" value={busca} onChange={e => setBusca(e.target.value)} />
      {categorias.filter(g => g.receita === receita).map(g => {
        const filhos = g.subs.filter(s => serve(g.nome) || serve(s.nome))
        if (!serve(g.nome) && !filhos.length) return null
        return (
          <div key={g.id}>
            <Item Icone={ICONES[g.icone]} cor={g.cor} titulo={g.nome} aoTocar={() => escolher(g.id)} />
            <div className="subs">{filhos.map(s => <button key={s.id} type="button" onClick={() => escolher(`${g.id}/${s.id}`)}>{s.nome}</button>)}</div>
          </div>
        )
      })}
    </Folha>
  )
}

// centavos <-> texto digitado
export const textoValor = c => c ? (Math.abs(c) / 100).toFixed(2).replace('.', ',') : ''

function CampoValor({ id, valor, mudar, negativo }) {
  const [texto, setTexto] = useState(textoValor(valor))
  const [menos, setMenos] = useState(valor < 0)
  const enviar = (t, m) => { setTexto(t); setMenos(m); mudar(Math.abs(calcular(t)) * (m ? -1 : 1)) }
  return (
    <div className="linha">
      {negativo && <button type="button" className="sinal" aria-pressed={menos} onClick={() => enviar(texto, !menos)}>{menos ? 'Negativo −' : 'Positivo +'}</button>}
      <input id={id} inputMode="decimal" placeholder="0,00" value={texto} onChange={e => enviar(e.target.value, menos)} />
    </div>
  )
}

function CampoEtiquetas({ id, valor, mudar, sugestoes }) {
  const [texto, setTexto] = useState('')
  const juntar = t => { if (t.trim() && !valor.includes(t.trim())) mudar([...valor, t.trim()]); setTexto('') }
  return (
    <>
      <div className="chips">{valor.map(t => <button key={t} type="button" onClick={() => mudar(valor.filter(x => x !== t))}>{t} <X aria-label="remover" /></button>)}</div>
      <div className="linha">
        <input id={id} value={texto} onChange={e => setTexto(e.target.value)} onBlur={() => juntar(texto)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); juntar(texto) } }} />
        <button type="button" onClick={() => juntar(texto)}>Incluir</button>
      </div>
      <div className="chips">{sugestoes.filter(t => !valor.includes(t)).slice(0, 8).map(t => <button key={t} type="button" onClick={() => juntar(t)}>+ {t}</button>)}</div>
    </>
  )
}

function CampoCategorias({ id, valor, mudar }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <div className="chips">{valor.map(c => <button key={c} type="button" onClick={() => mudar(valor.filter(x => x !== c))}>{categoria(c).nome} <X aria-label="remover" /></button>)}</div>
      <button id={id} type="button" className="escolha" onClick={() => setAberto(true)}>{valor.length ? 'Adicionar outra' : 'Todas as categorias'}</button>
      {aberto && <SeletorCategoria fechar={() => setAberto(false)} receita={false} escolher={c => { if (!valor.includes(c)) mudar([...valor, c]); setAberto(false) }} />}
    </>
  )
}

function CampoCategoria({ id, valor, mudar, receita }) {
  const [aberto, setAberto] = useState(false)
  const { nome, Icone, cor } = valor ? categoria(valor) : { nome: 'Escolher' }
  return (
    <>
      <button id={id} type="button" className="escolha" onClick={() => setAberto(true)}>{Icone && <Icone aria-hidden color={cor} />}{nome}</button>
      {aberto && <SeletorCategoria receita={receita} fechar={() => setAberto(false)} escolher={c => { mudar(c); setAberto(false) }} />}
    </>
  )
}

function Campo({ campo, id, v, set }) {
  const valor = v[campo.nome], mudar = x => set({ [campo.nome]: x, ...campo.aoMudar?.(x) })
  const comum = { id, value: valor ?? '', onChange: e => mudar(e.target.value) }
  switch (campo.tipo) {
    case 'valor': return <CampoValor id={id} valor={valor} mudar={mudar} negativo={campo.negativo} />
    case 'data': return <input type="date" {...comum} />
    case 'hora': return <input type="time" {...comum} />
    case 'lista': return <select {...comum}>{campo.opcoes.map(([o, r]) => <option key={o} value={o}>{r}</option>)}</select>
    case 'segmentos': return <Segmentos opcoes={campo.opcoes} valor={valor} mudar={mudar} />
    case 'categoria': return <CampoCategoria id={id} valor={valor} mudar={mudar} receita={campo.receita} />
    case 'categorias': return <CampoCategorias id={id} valor={valor} mudar={mudar} />
    case 'multi': return (
      <div className="chips">{campo.opcoes.map(([o, r]) => <button key={o} type="button" aria-pressed={valor.includes(o)} onClick={() => mudar(valor.includes(o) ? valor.filter(x => x !== o) : [...valor, o])}>{valor.includes(o) && '✓ '}{r}</button>)}</div>
    )
    case 'chave': return <input id={id} type="checkbox" className="chave" checked={!!valor} onChange={e => mudar(e.target.checked)} />
    case 'icone': return (
      <div className="cores">{Object.entries(ICONES).map(([o, Icone]) => <button key={o} type="button" className="icone-opcao" aria-label={o} aria-pressed={o === valor} onClick={() => mudar(o)}><Icone aria-hidden /></button>)}</div>
    )
    case 'etiquetas': return <CampoEtiquetas id={id} valor={valor ?? []} mudar={mudar} sugestoes={campo.sugestoes} />
    case 'cor': return (
      <div className="cores">{campo.opcoes.map((c, i) => <button key={c} type="button" style={{ background: c }} aria-label={`Cor ${i + 1}`} aria-pressed={c === valor} onClick={() => mudar(c)}>{c === valor && '✓'}</button>)}</div>
    )
    case 'livre': return campo.mostrar(valor, mudar)
    default: return <input type="text" inputMode={campo.teclado} {...comum} />
  }
}

// campos: lista, ou função dos valores. Campo com detalhe: true fica em "Mais detalhes".
export function Formulario({ campos, inicial, aoSalvar, botao = 'Salvar', antes, depois, validar }) {
  const [v, setV] = useState(inicial)
  const [erros, setErros] = useState({})
  const set = parte => { setV(x => ({ ...x, ...parte })); setErros({}) }
  const lista = (typeof campos === 'function' ? campos(v) : campos).filter(c => !c.quando || c.quando(v))
  function enviar(ev) {
    ev.preventDefault()
    ev.stopPropagation()
    const novos = {}
    for (const c of lista) if (c.obrigatorio && (!v[c.nome] || !String(v[c.nome]).trim())) novos[c.nome] = c.erro ?? `Preencha ${c.rotulo.toLowerCase()}`
    Object.assign(novos, validar?.(v))
    setErros(novos)
    if (Object.keys(novos).length) setTimeout(() => document.querySelector('.erro')?.scrollIntoView({ block: 'center' }))
    else aoSalvar(v)
  }
  const desenhar = c => (
    <div className="campo" key={c.nome}>
      <label htmlFor={'f-' + c.nome}>{c.rotulo}</label>
      <Campo campo={c} id={'f-' + c.nome} v={v} set={set} />
      {erros[c.nome] && <p className="erro" role="alert">{erros[c.nome]}</p>}
    </div>
  )
  const detalhes = lista.filter(c => c.detalhe)
  return (
    <form onSubmit={enviar} noValidate>
      {antes?.(v, set, erros)}
      {lista.filter(c => !c.detalhe).map(desenhar)}
      {detalhes.length > 0 && <details className="mais"><summary>Mais detalhes</summary>{detalhes.map(desenhar)}</details>}
      {depois?.(v, set)}
      <div className="rodape"><button type="submit" className="principal">{botao}</button></div>
    </form>
  )
}

export const Cartao = ({ titulo, pergunta, menu, children }) => (
  <section className="cartao grande">
    <header><div><h2>{titulo}</h2><small>{pergunta}</small></div>{menu}</header>
    {children}
  </section>
)

export const Barra = ({ pct, classe = '', texto }) => (
  <div className={'progresso ' + classe}>
    <progress max="100" value={Math.min(pct, 100)} aria-label={texto} />
    <small>{texto}</small>
  </div>
)

export const dataPorExtenso = s => s.split('-').reverse().join('/')

export function ListaRegistros({ contaId, ids }) {
  const e = useDados()
  const [busca, setBusca] = useState('')
  const [quantos, setQuantos] = useState(100)
  const nomeConta = id => conta(e, id)?.nome ?? ''
  const valorDe = r => {
    const entrou = r.tipo === 'receita' || (contaId && r.tipo === 'transferencia' && r.contaDestinoId === contaId)
    const destino = entrou && r.tipo === 'transferencia'
    const texto = formatar(destino ? r.valorDestino ?? r.valor : r.valor, conta(e, destino ? r.contaDestinoId : r.contaId).moeda)
    if (r.tipo === 'transferencia' && !contaId) return [texto, '']
    return entrou ? ['+ ' + texto, 'receita'] : ['− ' + texto, 'despesa']
  }
  const daqui = e.registros.filter(r => (!contaId || doRegistro(r, contaId)) && (!ids || ids.has(r.id)))
  const achados = daqui.filter(r => semAcento(
    [r.nota, r.beneficiario, categoria(r.categoria).nome, nomeConta(r.contaId), nomeConta(r.contaDestinoId), ...(r.etiquetas ?? []), textoValor(r.valor)].join(' '),
  ).includes(semAcento(busca))).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora))
  if (!daqui.length) return <Vazio frase="Nenhum registro ainda." botao="Novo registro" aoTocar={() => ir('novo')} />
  let dia
  return (
    <>
      <label className="busca"><Search aria-hidden /><input type="search" placeholder="Buscar" aria-label="Buscar registros" value={busca} onChange={ev => setBusca(ev.target.value)} /></label>
      {!achados.length && <p className="vazio">Nada encontrado.</p>}
      {achados.slice(0, quantos).map(r => {
        const { nome, Icone, cor } = categoria(r.categoria)
        const [valor, classe] = valorDe(r)
        const novoDia = dia !== r.data
        dia = r.data
        const contas = r.tipo === 'transferencia' ? `${nomeConta(r.contaId)} → ${nomeConta(r.contaDestinoId)}` : nomeConta(r.contaId)
        return (
          <div key={r.id}>
            {novoDia && <h3>{dataPorExtenso(r.data)}</h3>}
            <Item Icone={Icone} cor={cor} titulo={nome} valor={valor} classe={classe} aoTocar={() => ir('registro/' + r.id)}
              apoio={<>{r.status === 'pendente' && <Clock aria-label="Pendente" />}{[contas, r.nota].filter(Boolean).join(' · ')}</>} />
          </div>
        )
      })}
      {achados.length > quantos && <button type="button" className="secundario" onClick={() => setQuantos(quantos + 100)}>Mostrar mais</button>}
    </>
  )
}
