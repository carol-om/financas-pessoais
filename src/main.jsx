import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { carregar } from './dados.js'
import './estilo.css'

const raiz = createRoot(document.getElementById('raiz'))

async function abrir() {
  try {
    await carregar()
    raiz.render(<App />)
  } catch {
    // Sem salvar nada: os arquivos ficam como estão.
    raiz.render(<p className="vazio">Não foi possível abrir seus dados</p>)
  }
}
abrir()
