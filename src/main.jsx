import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { carregar, dados } from './dados.js'
import './estilo.css'

// apaga as fotos de recibo que nenhum registro usa
async function limparRecibos() {
  const usados = new Set(dados().registros.flatMap(r => r.anexos ?? []))
  const { files } = await Filesystem.readdir({ path: 'recibos', directory: Directory.Data })
  for (const f of files) if (!usados.has(f.name)) await Filesystem.deleteFile({ path: 'recibos/' + f.name, directory: Directory.Data })
}

const raiz = createRoot(document.getElementById('raiz'))

async function abrir() {
  try {
    await carregar()
    raiz.render(<App />)
    limparRecibos().catch(() => {}) // a pasta só existe depois do primeiro recibo
  } catch {
    // Sem salvar nada: os arquivos ficam como estão.
    raiz.render(<p className="vazio">Não foi possível abrir seus dados</p>)
  }
}
abrir()
