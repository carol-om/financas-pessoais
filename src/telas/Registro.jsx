import { useEffect, useState } from 'react'
import { Camera, Delete, Image, LayoutTemplate, Pencil, Trash2 } from 'lucide-react'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Confirmar, Folha, Formulario, Item, ListaRegistros, Segmentos, Tela, Vazio, avisar, categoria, ir, textoValor, voltar } from '../ui.jsx'
import { GARANTIAS, PAGAMENTOS } from '../constantes.js'
import { agora, atualizarDivida, avancar, calcular, categoriaValida, conta, excluirRegistro, formatar, hoje, moedasDiferentes, orcamentosPiorados, registroDoPlanejado, somarMeses } from '../calculos.js'
import { dados, mudar, novoId, useDados } from '../dados.js'

const TIPOS = [['despesa', 'Despesa'], ['receita', 'Receita'], ['transferencia', 'Transferência']]
const TECLAS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', ',', '0', 'apagar', '+']
const DO_MODELO = ['tipo', 'contaId', 'contaDestinoId', 'categoria', 'nota', 'etiquetas', 'beneficiario', 'pagamento']

function Teclado({ expressao, mudar, erro }) {
  const tocar = t => mudar(t === 'apagar' ? expressao.slice(0, -1) : expressao + (t === '−' ? '-' : t))
  return (
    <>
      <output className="visor">
        <small>{/[+\-×÷]/.test(expressao) ? expressao.replaceAll('-', '−') : ' '}</small>
        <strong>{formatar(calcular(expressao))}</strong>
      </output>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="teclado">
        {TECLAS.map(t => <button key={t} type="button" aria-label={t === 'apagar' ? 'Apagar' : undefined} onClick={() => tocar(t)}>{t === 'apagar' ? <Delete aria-hidden /> : t}</button>)}
      </div>
    </>
  )
}

const arquivo = nome => ({ path: 'recibos/' + nome, directory: Directory.Data })

// reduz para no máximo 1280 px e grava como JPEG
async function gravarRecibo(foto) {
  const imagem = await createImageBitmap(foto)
  const escala = Math.min(1, 1280 / Math.max(imagem.width, imagem.height))
  const tela = document.createElement('canvas')
  tela.width = Math.round(imagem.width * escala)
  tela.height = Math.round(imagem.height * escala)
  tela.getContext('2d').drawImage(imagem, 0, 0, tela.width, tela.height)
  const nome = novoId() + '.jpg'
  await Filesystem.writeFile({ ...arquivo(nome), data: tela.toDataURL('image/jpeg', 0.7).split(',')[1], recursive: true })
  return nome
}

export function Recibo({ nome, remover }) {
  const [url, setUrl] = useState()
  const [aberto, setAberto] = useState(false)
  useEffect(() => { Filesystem.readFile(arquivo(nome)).then(r => setUrl('data:image/jpeg;base64,' + r.data), () => {}) }, [nome])
  return (
    <div className="recibo">
      <button type="button" aria-label="Abrir recibo" onClick={() => setAberto(true)}>{url ? <img src={url} alt="Recibo" /> : '…'}</button>
      {remover && <button type="button" className="secundario" onClick={remover}>Remover</button>}
      {aberto && <Folha titulo="Recibo" fechar={() => setAberto(false)}><img className="inteira" src={url} alt="Recibo" /></Folha>}
    </div>
  )
}

function Recibos({ nomes, mudar }) {
  async function escolher(ev) {
    const [foto] = ev.target.files
    ev.target.value = ''
    if (!foto) return
    try { mudar([...nomes, await gravarRecibo(foto)]) } catch { avisar('Não foi possível guardar a imagem') }
  }
  const botao = (rotulo, Icone, extra) => (
    <label className="secundario"><Icone aria-hidden />{rotulo}<input type="file" accept="image/*" hidden onChange={escolher} {...extra} /></label>
  )
  return (
    <>
      <div className="linha">{botao('Câmera', Camera, { capture: 'environment' })}{botao('Galeria', Image)}</div>
      {nomes.map(n => <Recibo key={n} nome={n} remover={() => mudar(nomes.filter(x => x !== n))} />)}
    </>
  )
}

// conta e categoria: as últimas usadas para aquele tipo
function ultimos(e, tipo) {
  const r = e.registros.findLast(x => x.tipo === tipo && !x.dividaId)
  const contaId = r?.contaId ?? e.contas[0]?.id
  return {
    contaId,
    contaDestinoId: tipo === 'transferencia' ? r?.contaDestinoId ?? e.contas.find(c => c.id !== contaId)?.id ?? '' : '',
    categoria: tipo === 'transferencia' ? '' : r?.categoria ?? (tipo === 'receita' ? categoriaValida(e, 'receita/salario', 'receita') : categoriaValida(e, 'comida/mercado')),
  }
}

function valoresIniciais(e, registro, copia) {
  const base = {
    tipo: 'despesa', nota: '', etiquetas: [], beneficiario: '', data: hoje(), hora: agora(), pagamento: 'debito',
    status: 'compensado', local: '', anexos: [], garantia: '', validade: '', ...ultimos(e, 'despesa'),
  }
  if (!registro) return { ...base, expressao: '' }
  if (registro.proxima) return { ...base, ...registroDoPlanejado(registro), expressao: textoValor(registro.valor), valorDestino: 0 }
  const g = !copia && e.garantias.find(x => x.registroId === registro.id)
  const meses = g && GARANTIAS.find(([m]) => Number(m) && somarMeses(registro.data, Number(m)) === g.validade)?.[0]
  return {
    ...base, ...registro, expressao: textoValor(registro.valor), valorDestino: registro.valorDestino ?? 0,
    garantia: g ? meses ?? 'outra' : '', validade: g?.validade ?? '',
    ...(copia && { data: hoje(), hora: agora(), anexos: [], planejadoId: undefined, dividaId: undefined, dividaPapel: undefined }),
  }
}

function salvarRegistro(id, { expressao, garantia, validade, ...v }) {
  const antes = dados()
  const desfazer = mudar(d => {
    const registro = { ...v, id: id ?? novoId(), valor: calcular(expressao) }
    if (v.tipo === 'transferencia') registro.categoria = ''
    else registro.contaDestinoId = ''
    if (!moedasDiferentes(d, registro)) delete registro.valorDestino
    const i = d.registros.findIndex(r => r.id === id)
    if (i < 0) d.registros.push(registro)
    else d.registros[i] = registro
    if (!id && registro.planejadoId) avancar(d, registro.planejadoId)
    if (registro.dividaId) {
      const divida = d.dividas.find(x => x.id === registro.dividaId)
      if (divida && registro.dividaPapel === 'inicial') divida.valor = registro.valor
      atualizarDivida(d, registro.dividaId)
    }

    const antiga = d.garantias.find(g => g.registroId === registro.id)
    d.garantias = d.garantias.filter(g => g !== antiga)
    if (garantia) {
      d.garantias.push({
        nome: registro.nota || categoria(registro.categoria).nome, ...antiga, id: antiga?.id ?? novoId(), registroId: registro.id,
        compra: registro.data, validade: garantia === 'outra' ? validade : somarMeses(registro.data, Number(garantia)),
      })
    }
  })
  const [pior] = orcamentosPiorados(antes, dados())
  avisar(pior ? `Orçamento ${pior.nome}: ${pior.status === 'excedido' ? 'excedido' : 'tendendo a exceder'}` : 'Registro salvo', desfazer)
  voltar()
}

function Editor({ id, registro, copia }) {
  const e = useDados()
  const [folha, setFolha] = useState(null)
  const [preenchido, setPreenchido] = useState(() => ({ chave: 0, valores: valoresIniciais(e, registro, copia) }))
  const deDivida = !!registro?.dividaId && !copia // dívidas são em reais e o tipo não muda
  const contas = e.contas.filter(c => !deDivida || c.moeda === 'BRL').map(c => [c.id, c.nome])
  const sugestoes = [...new Set(e.registros.flatMap(r => r.etiquetas ?? []))]

  const campos = v => [
    { nome: 'contaId', rotulo: v.tipo === 'transferencia' ? 'De' : 'Conta', tipo: 'lista', opcoes: contas },
    { nome: 'contaDestinoId', rotulo: 'Para', tipo: 'lista', opcoes: contas, quando: () => v.tipo === 'transferencia', obrigatorio: true, erro: 'Escolha a conta de destino' },
    { nome: 'valorDestino', rotulo: `Valor recebido (${conta(e, v.contaDestinoId)?.moeda})`, tipo: 'valor', quando: () => moedasDiferentes(e, v) },
    { nome: 'categoria', rotulo: 'Categoria', tipo: 'categoria', receita: v.tipo === 'receita', quando: () => v.tipo !== 'transferencia', obrigatorio: true },
    { nome: 'nota', rotulo: 'Nota', tipo: 'texto', detalhe: true },
    { nome: 'etiquetas', rotulo: 'Etiquetas', tipo: 'etiquetas', sugestoes, detalhe: true },
    { nome: 'beneficiario', rotulo: v.tipo === 'receita' ? 'Quem pagou' : 'Beneficiário', tipo: 'texto', detalhe: true },
    { nome: 'data', rotulo: 'Data', tipo: 'data', detalhe: true, obrigatorio: true },
    { nome: 'hora', rotulo: 'Hora', tipo: 'hora', detalhe: true },
    { nome: 'pagamento', rotulo: 'Tipo de pagamento', tipo: 'lista', opcoes: PAGAMENTOS, detalhe: true },
    { nome: 'garantia', rotulo: 'Garantia', tipo: 'lista', opcoes: GARANTIAS, detalhe: true },
    { nome: 'validade', rotulo: 'Garantia válida até', tipo: 'data', quando: () => v.garantia === 'outra', detalhe: true, obrigatorio: true },
    { nome: 'status', rotulo: 'Status', tipo: 'segmentos', opcoes: [['compensado', 'Compensado'], ['pendente', 'Pendente']], detalhe: true },
    { nome: 'local', rotulo: 'Local', tipo: 'texto', detalhe: true },
    { nome: 'anexos', rotulo: 'Recibo', tipo: 'livre', mostrar: (a, mudarAnexos) => <Recibos nomes={a} mudar={mudarAnexos} />, detalhe: true },
  ]

  const validar = v => ({
    ...(calcular(v.expressao) <= 0 && { expressao: 'Digite um valor maior que zero' }),
    ...(v.tipo === 'transferencia' && v.contaId === v.contaDestinoId && { contaDestinoId: 'Escolha uma conta diferente da origem' }),
    ...(moedasDiferentes(e, v) && !(v.valorDestino > 0) && { valorDestino: 'Digite o valor recebido' }),
  })

  function usarModelo(m, v) {
    const valores = { ...v, expressao: textoValor(m.valor) || v.expressao }
    DO_MODELO.forEach(c => { valores[c] = m[c] ?? valores[c] })
    setPreenchido(p => ({ chave: p.chave + 1, valores }))
    setFolha(null)
  }
  function salvarModelo(v, nome) {
    const modelo = { id: novoId(), nome: nome.trim(), valor: calcular(v.expressao) }
    DO_MODELO.forEach(c => { modelo[c] = v[c] })
    // salvar com o mesmo nome atualiza o modelo
    avisar('Modelo salvo', mudar(d => { d.modelos = [...d.modelos.filter(m => m.nome !== modelo.nome), modelo] }))
    setFolha(null)
  }
  function renomearModelo(id, nome) {
    avisar('Modelo salvo', mudar(d => { d.modelos.find(m => m.id === id).nome = nome.trim() }))
    setFolha(null)
  }
  const excluirModelo = m => avisar('Excluído.', mudar(d => { d.modelos = d.modelos.filter(x => x.id !== m.id) }))
  function excluir() {
    avisar('Excluído.', mudar(d => excluirRegistro(d, id)))
    voltar()
  }

  return (
    <Tela titulo={id ? 'Editar registro' : 'Novo registro'} comVoltar>
      <Formulario key={preenchido.chave} campos={campos} inicial={preenchido.valores} validar={validar} aoSalvar={v => salvarRegistro(id, v)}
        antes={(v, set, erros) => (
          <>
            {deDivida ? <p><small>Este registro faz parte de uma dívida.</small></p> : (
              <>
                <Segmentos opcoes={TIPOS} valor={v.tipo} mudar={tipo => set({ tipo, ...ultimos(e, tipo) })} />
                <button type="button" className="secundario modelos" onClick={() => setFolha({ modelos: v })}><LayoutTemplate aria-hidden />Modelos</button>
              </>
            )}
            <Teclado expressao={v.expressao} mudar={expressao => set({ expressao })} erro={erros.expressao} />
          </>
        )}
        depois={v => (
          <>
            {!deDivida && <button type="button" className="secundario" onClick={() => setFolha({ novoModelo: v })}>Salvar como modelo</button>}
            {id && (
              <div className="linha">
                <button type="button" className="secundario" onClick={() => ir('novo/' + id)}>Duplicar</button>
                <button type="button" className="secundario despesa" onClick={excluir}>Excluir</button>
              </div>
            )}
          </>
        )} />
      {folha?.modelos && (
        <Folha titulo="Modelos" fechar={() => setFolha(null)}>
          {!e.modelos.length && <p className="vazio">Nenhum modelo. Preencha um registro e toque em “Salvar como modelo”.</p>}
          {e.modelos.map(m => (
            <div className="linha" key={m.id}>
              <Item titulo={m.nome} valor={m.valor ? formatar(m.valor, conta(e, m.contaId)?.moeda) : ''} aoTocar={() => usarModelo(m, folha.modelos)} />
              <button type="button" className="icone" aria-label={`Renomear modelo ${m.nome}`} onClick={() => setFolha({ renomear: m })}><Pencil aria-hidden /></button>
              <button type="button" className="icone" aria-label={`Excluir modelo ${m.nome}`} onClick={() => excluirModelo(m)}><Trash2 aria-hidden /></button>
            </div>
          ))}
        </Folha>
      )}
      {folha?.renomear && (
        <Folha titulo="Renomear modelo" fechar={() => setFolha(null)}>
          <Formulario campos={[{ nome: 'nome', rotulo: 'Nome do modelo', tipo: 'texto', obrigatorio: true }]}
            inicial={{ nome: folha.renomear.nome }} aoSalvar={x => renomearModelo(folha.renomear.id, x.nome)} />
        </Folha>
      )}
      {folha?.novoModelo && (
        <Folha titulo="Salvar como modelo" fechar={() => setFolha(null)}>
          <Formulario campos={[{ nome: 'nome', rotulo: 'Nome do modelo', tipo: 'texto', obrigatorio: true }]}
            inicial={{ nome: folha.novoModelo.nota }} aoSalvar={x => salvarModelo(folha.novoModelo, x.nome)} />
        </Folha>
      )}
    </Tela>
  )
}

// rota "novo" (ou "novo/<id>" para duplicar ou confirmar um planejado) e "registro" (lista) ou "registro/<id>" (editar)
export default function Registro({ id, novo }) {
  const e = useDados()
  const [registro] = useState(() => e.registros.find(r => r.id === id) ?? (novo && e.planejados.find(p => p.id === id)))
  if (!novo && !registro) return <Tela titulo="Registros" comVoltar><ListaRegistros /></Tela>
  if (!e.contas.length) {
    return <Tela titulo="Novo registro" comVoltar><Vazio frase="Primeiro crie uma conta." botao="Criar conta" aoTocar={() => ir('contas')} /></Tela>
  }
  return <Editor id={novo ? undefined : id} registro={registro} copia={novo} />
}
