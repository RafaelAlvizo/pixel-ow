import '@fontsource/press-start-2p/latin-400.css'
import '@fontsource/chakra-petch/latin-700.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import './style.css'
import './menu.css'
import { Game } from './game.js'

async function start() {
  const loading = document.getElementById('loading')
  try {
    await Promise.all([
      document.fonts.load('13px "Press Start 2P"'),
      document.fonts.load('700 16px "Chakra Petch"'),
      document.fonts.load('500 16px "Space Grotesk"'),
    ])
    const game = new Game()
    if (import.meta.env.DEV) window.game = game
    loading.remove()
  } catch (error) {
    console.error(error)
    loading.querySelector('p').textContent =
      'Error al iniciar. Comprueba que WebGL 2 esté habilitado y vuelve a cargar.'
  }
}
start()
