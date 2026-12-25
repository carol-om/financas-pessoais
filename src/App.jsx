import { useEffect, useSyncExternalStore } from 'react'
import { App as Aparelho } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { ChartPie, Ellipsis, House, Plus, Wallet, CalendarClock, List, PiggyBank, Target, HandCoins, ShoppingCart, ShieldCheck, Tags } from 'lucide-react'
import { Aviso, Tela, voltar } from './ui.jsx'
import { useDados } from './dados.js'
import { diasEntre, hoje, situacaoOrcamento, vencidos } from './calculos.js'
import Inicio from './telas/Inicio.jsx'
import Estatisticas from './telas/Estatisticas.jsx'
import Registro from './telas/Registro.jsx'
import Contas from './telas/Contas.jsx'
import Planejados from './telas/Planejados.jsx'
import Orcamentos from './telas/Orcamentos.jsx'
import Metas from './telas/Metas.jsx'
import Dividas from './telas/Dividas.jsx'
import Listas from './telas/Listas.jsx'
import Garantias from './telas/Garantias.jsx'
import Categorias from './telas/Categorias.jsx'

const MAIS = [
  ['registro', 'Registros', List],
  ['planejados', 'Pagamentos planejados', CalendarClock],
  ['orcamentos', 'Orçamentos', PiggyBank],
  ['metas', 'Metas', Target],
  ['dividas', 'Dívidas', HandCoins],
  ['listas', 'Listas de compras', ShoppingCart],
  ['garantias', 'Garantias', ShieldCheck],
  ['categorias', 'Categorias', Tags],
]

function Mais() {
  const e = useDados()
  const { registros } = e
  const aPagar = vencidos(e).filter(p => p.tipo !== 'receita').length
  const status = e.orcamentos.map(o => situacaoOrcamento(e, o).status)
  const quantos = s => status.filter(x => x === s).length
  const orcamentos = quantos('excedido') ? `${quantos('excedido')} ${quantos('excedido') === 1 ? 'excedido' : 'excedidos'}`
    : quantos('tendendo') ? `${quantos('tendendo')} tendendo a exceder` : status.length ? 'Tudo dentro' : ''
  const metas = e.metas.length === 1 ? '1 meta' : e.metas.length ? `${e.metas.length} metas` : ''
  const conta = (n, um, varios) => n ? `${n} ${n === 1 ? um : varios}` : ''
  const vencendo = e.garantias.filter(g => { const n = diasEntre(hoje(), g.validade); return n >= 0 && n <= 30 }).length
  const dividas = conta(e.dividas.filter(d => !d.fechada).length, 'em aberto', 'em aberto')
  const listas = conta(e.listas.length, 'lista', 'listas')
  const garantias = vencendo ? conta(vencendo, 'vencendo', 'vencendo') : conta(e.garantias.length, 'garantia', 'garantias')
  const situacao = { orcamentos, metas, dividas, listas, garantias, registro: registros.length === 1 ? '1 registro' : `${registros.length} registros`, planejados: aPagar ? `${aPagar} para pagar` : 'Nada vencendo' }
  return (
    <Tela titulo="Mais">
      <div className="grade">
        {MAIS.map(([rota, nome, Icone]) => (
          <a key={rota} className="atalho" href={`#/${rota}`}><Icone aria-hidden />{nome}{situacao[rota] && <small>{situacao[rota]}</small>}</a>
        ))}
      </div>
    </Tela>
  )
}

const Novo = ({ id }) => <Registro id={id} novo />

const TELAS = {
  '': Inicio, estatisticas: Estatisticas, novo: Novo, contas: Contas, mais: Mais,
  registro: Registro, planejados: Planejados, orcamentos: Orcamentos, metas: Metas,
  dividas: Dividas, listas: Listas, garantias: Garantias, categorias: Categorias,
}

const ouvirRota = f => (addEventListener('hashchange', f), () => removeEventListener('hashchange', f))
const useRota = () => useSyncExternalStore(ouvirRota, () => location.hash.replace(/^#\/?/, ''))

export default function App() {
  const [nome, id, extra] = useRota().split('/')
  const Atual = TELAS[nome] ?? Inicio
  const formulario = nome === 'novo' || (nome === 'registro' && id) // sem a barra, sobra espaço para o teclado
  useEffect(() => { scrollTo(0, 0) }, [nome, id])
  useEffect(() => { document.body.classList.toggle('sem-barra', !!formulario) }, [formulario])

  // quando o teclado abre, traz o campo para o meio da tela
  useEffect(() => {
    const ver = ({ target }) => {
      if (target.matches('input:not([type=checkbox]):not([type=file])')) setTimeout(() => target.scrollIntoView({ block: 'center' }), 300)
    }
    addEventListener('focusin', ver)
    return () => removeEventListener('focusin', ver)
  }, [])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    // fecha a folha aberta; depois volta uma tela; no Início, sai do app
    const ouvinte = Aparelho.addListener('backButton', () => {
      const folha = [...document.querySelectorAll('dialog[open]')].at(-1)
      if (folha) folha.close()
      else if (location.hash.replace(/^#\/?/, '')) voltar()
      else Aparelho.exitApp()
    })
    return () => { ouvinte.then(o => o.remove()) }
  }, [])

  const aba = (rota, rotulo, Icone) => (
    <a href={`#/${rota}`} className={nome === rota ? 'ativa' : ''} aria-current={nome === rota ? 'page' : undefined}>
      <Icone aria-hidden /><span>{rotulo}</span>
    </a>
  )

  return (
    <>
      <Atual key={nome + '/' + id} id={id} extra={extra} />
      <Aviso />
      {!formulario && <nav className="barra-inferior">
        {aba('', 'Início', House)}
        {aba('estatisticas', 'Estatísticas', ChartPie)}
        <a href="#/novo" className="novo" aria-label="Novo registro"><Plus aria-hidden /></a>
        {aba('contas', 'Contas', Wallet)}
        {aba('mais', 'Mais', Ellipsis)}
      </nav>}
    </>
  )
}
