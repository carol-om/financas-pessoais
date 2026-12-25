import { useSyncExternalStore } from 'react'
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem'
import { CATEGORIAS_PADRAO } from './constantes.js'

const arq = path => ({ path, directory: Directory.Data, encoding: Encoding.UTF8 })
const INICIAL = {
  versao: 1, cambio: {}, painel: ['gastos-categoria', 'ultimos', 'saldo-tendencia', 'proximos'], dicaPlanejados: true,
  categorias: CATEGORIAS_PADRAO, contas: [], registros: [], modelos: [], planejados: [], orcamentos: [], metas: [], dividas: [], listas: [], garantias: [],
}
let estado = INICIAL, fila = Promise.resolve()
const ouvintes = new Set()
const publicar = novo => { estado = novo; ouvintes.forEach(f => f()) }

export const novoId = () => crypto.randomUUID()
export const useDados = () => useSyncExternalStore(f => (ouvintes.add(f), () => ouvintes.delete(f)), () => estado)
export const dados = () => estado

// Lê o arquivo; se estiver ilegível usa a cópia da última abertura e guarda o original.
export async function carregar() {
  const ler = async nome => JSON.parse((await Filesystem.readFile(arq(nome))).data)
  const existe = nome => Filesystem.stat({ path: nome, directory: Directory.Data }).then(() => true, () => false)
  if (!await existe('dados.json')) return
  try {
    publicar({ ...INICIAL, ...await ler('dados.json') })
    await Filesystem.writeFile({ ...arq('dados-copia.json'), data: JSON.stringify(estado) })
  } catch {
    const { data } = await Filesystem.readFile(arq('dados.json'))
    await Filesystem.writeFile({ ...arq('dados-ilegivel.json'), data })
    publicar({ ...INICIAL, ...await ler('dados-copia.json') })
  }
}

// Única forma de alterar dados: mudar(e => { e.contas.push(...) }). Devolve o desfazer.
export function mudar(fn) {
  const antes = estado, novo = structuredClone(estado)
  fn(novo)
  publicar(novo)
  salvar()
  return () => { publicar(antes); salvar() }
}
function salvar() {
  fila = fila.then(() => Filesystem.writeFile({ ...arq('dados.json'), data: JSON.stringify(estado) }))
    .catch(() => window.dispatchEvent(new CustomEvent('aviso', { detail: 'Não foi possível salvar. Verifique o espaço do celular.' })))
  return fila
}
