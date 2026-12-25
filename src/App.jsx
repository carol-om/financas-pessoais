import { useEffect, useSyncExternalStore } from 'react'
import { App as Aparelho } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { ChartPie, Ellipsis, House, Plus, Wallet, CalendarClock, List, PiggyBank, Target, HandCoins, ShoppingCart, ShieldCheck } from 'lucide-react'
import { Tela } from './ui.jsx'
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

const MAIS = [
  ['registro', 'Registros', List],
  ['planejados', 'Pagamentos planejados', CalendarClock],
  ['orcamentos', 'Orçamentos', PiggyBank],
  ['metas', 'Metas', Target],
  ['dividas', 'Dívidas', HandCoins],
  ['listas', 'Listas de compras', ShoppingCart],
  ['garantias', 'Garantias', ShieldCheck],
]

function Mais() {
  return (
    <Tela titulo="Mais">
      <div className="grade">
        {MAIS.map(([rota, nome, Icone]) => (
          <a key={rota} className="atalho" href={`#/${rota}`}><Icone aria-hidden />{nome}</a>
        ))}
      </div>
    </Tela>
  )
}

const TELAS = {
  '': Inicio, estatisticas: Estatisticas, novo: Registro, contas: Contas, mais: Mais,
  registro: Registro, planejados: Planejados, orcamentos: Orcamentos, metas: Metas,
  dividas: Dividas, listas: Listas, garantias: Garantias,
}

const ouvirRota = f => (addEventListener('hashchange', f), () => removeEventListener('hashchange', f))
const useRota = () => useSyncExternalStore(ouvirRota, () => location.hash.replace(/^#\/?/, ''))

export default function App() {
  const [nome, id] = useRota().split('/')
  const Atual = TELAS[nome] ?? Inicio

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const ouvinte = Aparelho.addListener('backButton', () =>
      location.hash.replace(/^#\/?/, '') ? history.back() : Aparelho.exitApp())
    return () => { ouvinte.then(o => o.remove()) }
  }, [])

  const aba = (rota, rotulo, Icone) => (
    <a href={`#/${rota}`} className={nome === rota ? 'ativa' : ''} aria-current={nome === rota ? 'page' : undefined}>
      <Icone aria-hidden /><span>{rotulo}</span>
    </a>
  )

  return (
    <>
      <Atual id={id} />
      <nav className="barra-inferior">
        {aba('', 'Início', House)}
        {aba('estatisticas', 'Estatísticas', ChartPie)}
        <a href="#/novo" className="novo" aria-label="Novo registro"><Plus aria-hidden /></a>
        {aba('contas', 'Contas', Wallet)}
        {aba('mais', 'Mais', Ellipsis)}
      </nav>
    </>
  )
}
