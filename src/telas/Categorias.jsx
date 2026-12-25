import { useState } from 'react'
import { Folha, Formulario, Item, Segmentos, Tela, Confirmar, avisar, categoria, semAcento } from '../ui.jsx'
import { CORES_CATEGORIA, ICONES, NATUREZAS } from '../constantes.js'
import { CATEGORIAS_FIXAS, destinoCategoria, excluirCategoria, usoDaCategoria } from '../calculos.js'
import { mudar, novoId, useDados } from '../dados.js'

// alvo: { grupo, sub } já existentes, ou vazios para criar
function FormCategoria({ grupo, sub, ehSub, receita, fechar }) {
  const e = useDados()
  const atual = ehSub ? sub : grupo
  const irmas = ehSub ? grupo.subs : e.categorias.filter(g => g.receita === receita)
  const campos = [
    { nome: 'nome', rotulo: 'Nome', tipo: 'texto', obrigatorio: true },
    { nome: 'natureza', rotulo: 'Este gasto é', tipo: 'segmentos', opcoes: NATUREZAS, quando: () => !receita },
    { nome: 'icone', rotulo: 'Ícone', tipo: 'icone', quando: () => !ehSub },
    { nome: 'cor', rotulo: 'Cor', tipo: 'cor', opcoes: CORES_CATEGORIA, quando: () => !ehSub },
  ]
  const inicial = atual ?? { nome: '', natureza: receita ? '' : ehSub ? grupo.natureza : 'N', icone: 'formas', cor: CORES_CATEGORIA[0] }
  function salvar(v) {
    const dados = { nome: v.nome.trim(), natureza: v.natureza, ...(!ehSub && { icone: v.icone, cor: v.cor }) }
    avisar('Categoria salva', mudar(d => {
      const g = d.categorias.find(x => x.id === grupo?.id)
      if (ehSub && sub) Object.assign(g.subs.find(x => x.id === sub.id), dados)
      else if (ehSub) g.subs.push({ id: novoId(), ...dados })
      else if (g) Object.assign(g, dados)
      else d.categorias.push({ id: novoId(), receita, subs: [], ...dados })
    }))
    fechar()
  }
  const repetido = v => irmas.some(x => x.id !== atual?.id && semAcento(x.nome) === semAcento(v.nome.trim()))
  return (
    <Folha titulo={atual ? 'Editar' : ehSub ? `Nova em ${grupo.nome}` : 'Nova categoria'} fechar={fechar}>
      <Formulario campos={campos} inicial={inicial} aoSalvar={salvar} validar={v => repetido(v) ? { nome: 'Já existe uma com este nome' } : {}} />
    </Folha>
  )
}

export default function Categorias() {
  const e = useDados()
  const [tipo, setTipo] = useState('despesa')
  const [folha, setFolha] = useState(null) // { acao, grupo, sub }
  const receita = tipo === 'receita'
  const fechar = () => setFolha(null)
  const grupo = e.categorias.find(g => g.id === folha?.grupo)
  const sub = grupo?.subs.find(s => s.id === folha?.sub)
  const alvo = sub ? `${grupo.id}/${sub.id}` : grupo?.id

  function excluir(id) {
    avisar('Excluído.', mudar(d => excluirCategoria(d, id)))
    fechar()
  }
  const pedirExclusao = () => usoDaCategoria(e, alvo) ? setFolha({ ...folha, acao: 'excluir' }) : excluir(alvo)
  const botaoExcluir = CATEGORIAS_FIXAS.includes(alvo)
    ? <p><small>O app usa esta categoria: dá para mudar o nome, mas não excluir.</small></p>
    : <button type="button" className="secundario despesa" onClick={pedirExclusao}>Excluir</button>

  return (
    <Tela titulo="Categorias" comVoltar rodape={<button type="button" className="principal" onClick={() => setFolha({ acao: 'nova' })}>Nova categoria</button>}>
      <Segmentos opcoes={[['despesa', 'Despesas'], ['receita', 'Receitas']]} valor={tipo} mudar={setTipo} />
      {e.categorias.filter(g => g.receita === receita).map(g => (
        <Item key={g.id} Icone={ICONES[g.icone]} cor={g.cor} titulo={g.nome} apoio={g.subs.map(s => s.nome).join(', ')} aoTocar={() => setFolha({ acao: 'ver', grupo: g.id })} />
      ))}
      {folha?.acao === 'ver' && grupo && (
        <Folha titulo={grupo.nome} fechar={fechar}>
          {grupo.subs.map(s => <Item key={s.id} titulo={s.nome} apoio={NATUREZAS.find(n => n[0] === s.natureza)?.[1]} aoTocar={() => setFolha({ acao: 'sub', grupo: grupo.id, sub: s.id })} />)}
          <button type="button" className="principal espaco" onClick={() => setFolha({ acao: 'novaSub', grupo: grupo.id })}>Adicionar subcategoria</button>
          <button type="button" className="secundario" onClick={() => setFolha({ acao: 'editar', grupo: grupo.id })}>Editar nome, ícone e cor</button>
          {botaoExcluir}
        </Folha>
      )}
      {folha?.acao === 'sub' && sub && (
        <Folha titulo={sub.nome} fechar={fechar}>
          <button type="button" className="principal" onClick={() => setFolha({ ...folha, acao: 'editarSub' })}>Editar</button>
          {botaoExcluir}
        </Folha>
      )}
      {folha?.acao === 'excluir' && grupo && (
        <Confirmar titulo="Excluir categoria?" botao="Excluir" sim={() => excluir(alvo)} fechar={fechar}
          texto={`O que usa esta categoria (registros, planejados, modelos e orçamentos) passa para “${categoria(destinoCategoria(e, alvo)).nome}”.`} />
      )}
      {folha?.acao === 'nova' && <FormCategoria receita={receita} fechar={fechar} />}
      {folha?.acao === 'editar' && grupo && <FormCategoria grupo={grupo} receita={receita} fechar={fechar} />}
      {folha?.acao === 'novaSub' && grupo && <FormCategoria grupo={grupo} ehSub receita={receita} fechar={fechar} />}
      {folha?.acao === 'editarSub' && sub && <FormCategoria grupo={grupo} sub={sub} ehSub receita={receita} fechar={fechar} />}
    </Tela>
  )
}
