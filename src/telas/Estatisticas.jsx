import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { Share } from '@capacitor/share'
import { Cartao, Segmentos, Tela, avisar, dataPorExtenso } from '../ui.jsx'
import { CARTOES, SECOES } from '../cartoes.jsx'
import { periodo } from '../calculos.js'
import { useDados } from '../dados.js'

const PERIODOS = ['7D', '30D', '12S', '6M', '1A']
const lembrado = { chave: '30D', secao: 'Saldo' }

function compartilhar(e, cartao, chave) {
  const { inicio, fim } = periodo(chave)
  const text = `${cartao.titulo}\n${dataPorExtenso(inicio)} a ${dataPorExtenso(fim)}\n\n${cartao.resumo(e, chave)}`
  Share.share({ title: cartao.titulo, text }).catch(err => { if (!/cancel/i.test(err.message)) avisar('Não foi possível compartilhar') })
}

export default function Estatisticas() {
  const e = useDados()
  const [chave, setChave] = useState(lembrado.chave)
  const [secao, setSecao] = useState(lembrado.secao)
  return (
    <Tela titulo="Estatísticas">
      <div className="fixo"><Segmentos opcoes={PERIODOS.map(p => [p, p])} valor={chave} mudar={p => { lembrado.chave = p; setChave(p) }} /></div>
      <div className="secoes">
        {SECOES.map(s => <button key={s} type="button" aria-pressed={s === secao} onClick={() => { lembrado.secao = s; setSecao(s) }}>{s}</button>)}
      </div>
      {CARTOES.filter(x => x.secao === secao).map(x => (
        <Cartao key={x.id} titulo={x.titulo} pergunta={x.pergunta}
          menu={<button type="button" className="icone" aria-label={`Compartilhar ${x.titulo}`} onClick={() => compartilhar(e, x, chave)}><Share2 aria-hidden /></button>}>
          <x.Conteudo e={e} chave={chave} />
        </Cartao>
      ))}
    </Tela>
  )
}
