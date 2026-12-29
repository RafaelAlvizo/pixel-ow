import { price, purchase, upgrades, storeOptions, reset, xpGoal } from './progress.js'
import { missionName, missionText } from './progress.js'
import { icon, icons } from './icons.js'

const tabs = [
  ['pause', 'Partida'],
  ['map', 'Mapa'],
  ['shop', 'Taller'],
  ['controls', 'Controles'],
  ['settings', 'Ajustes'],
]
const commands = [
  ['W A S D', 'Moverse o conducir'],
  ['Ratón / Flechas', 'Girar la cámara'],
  ['Mayús', 'Correr o turbo'],
  ['Espacio', 'Saltar o frenar'],
  ['Clic izquierdo', 'Disparar o colocar'],
  ['Clic derecho', 'Apuntar o retirar'],
  ['1 2 3 / Rueda', 'Cambiar de arma'],
  ['R', 'Recargar o girar pieza'],
  ['H', 'Usar botiquín'],
  ['E', 'Abrir caja o activar nodo'],
  ['F', 'Entrar o salir del auto'],
  ['B', 'Construir o volver al arma'],
  ['1 2 3 4', 'Elegir construcción'],
  ['M', 'Mapa y marcador'],
  ['Tab', 'Taller y suministros'],
  ['Esc / P', 'Pausa y opciones'],
  ['Q', 'Contrarreloj en auto'],
  ['4', 'Atajo de botiquín a pie'],
]
const opts = [
  ['sound', 'Efectos de sonido'],
  ['music', 'Música electrónica'],
  ['quality', 'Alta resolución y sombras'],
  ['shake', 'Vibración de cámara'],
]
export class Menu {
  constructor(g, map) {
    this.g = g
    this.map = map
    this.root = document.getElementById('menu')
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('button')
      if (!btn || btn.disabled) return
      g.audio.start()
      g.audio.fx('click')
      const { tab, action, upgrade, option } = btn.dataset
      if (tab) this.show(tab)
      if (action === 'close') g.close()
      if (action === 'clear') {
        g.s.waypoint = null
        g.save()
        this.show('map')
      }
      if (action === 'reset') this.show('reset')
      if (action === 'confirm') {
        reset()
        g.save = () => {}
        location.reload()
      }
      if (action === 'fullscreen') {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen?.().catch(() => {})
      }
      if (action === 'home') {
        g.respawn()
        g.save()
        g.close()
      }
      if (upgrade !== undefined && purchase(g.s, Number(upgrade))) {
        g.save()
        g.audio.fx('loot')
        this.show('shop', true)
      }
      if (option) {
        g.options[option] = !g.options[option]
        storeOptions(g.options)
        if (option === 'quality') {
          g.view.quality = g.options.quality
          g.view.resize()
          g.view.draw(g.s.time, g.t)
        }
        this.show('settings', true)
      }
    })
  }
  hide() {
    this.root.hidden = true
    this.root.replaceChildren()
  }
  show(tab, keepScroll = false) {
    const g = this.g,
      s = g.s
    const scroll = keepScroll ? this.root.querySelector('article')?.scrollTop || 0 : 0
    g.page = tab
    this.root.hidden = false
    let content = ''
    if (tab === 'pause' || tab === 'victory') {
      const victory = tab === 'victory'
      content = `<div class="pauseContent">
        <div class="pauseLeft"><div class="eyebrow">${victory ? 'CIUDAD LIBERADA' : 'JUEGO EN PAUSA'}</div>
        <h1>${victory ? 'Señal restaurada' : missionName(g)}</h1>
        <p>${victory ? 'Los seis nodos están en línea. Sigue explorando y acepta contratos de defensa para ganar más créditos.' : missionText(g) + '.'}</p>
        <div class="directive">${g.combat.active ? 'Usa la mira para acertar en el sensor rojo. Esquiva las descargas y construye barreras o torretas con B.' : 'Recupera los seis nodos de la ciudad. Abre las cajas azules con E para reunir piezas y munición. Construye defensas con B y mejora el equipo en el taller.'}</div>
        <div class="buttons"><button class="primary" data-action="close">Seguir jugando</button><button class="secondary" data-tab="controls">Ver controles</button></div></div>
        <div class="record"><div class="level">${icon('face')}<div>Nivel ${s.level}<small>${s.xp} / ${xpGoal(s)} XP</small></div></div>
        ${[
          ['Nodos recuperados', s.cleared + ' / 6'],
          ['Distritos visitados', s.visited.length + ' / 6'],
          ['Drones eliminados', s.kills],
          ['Cajas abiertas', s.crates],
          ['Construcciones', s.built],
          ['Contratos', s.contracts],
          ['Fichas solares', s.tokens.length + ' / 6'],
        ]
          .map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`)
          .join('')}
        <div class="stat"><span>Récord del circuito</span><b>${s.bestLap ? s.bestLap.toFixed(2) + ' s' : '—'}</b></div></div></div>`
    } else if (tab === 'map') {
      content = `<div class="mapPage"><canvas id="bigMap" width="880" height="880" aria-label="Mapa de la ciudad"></canvas>
      <div><div class="eyebrow">MAPA DE LA CIUDAD</div><h2>${missionName(g)}</h2><p>${missionText(g)}</p>
      <ul class="legend">
      ${[
        ['#ffcf31', 'Objetivo'],
        ['#62fac2', 'Nodo recuperado'],
        ['#a9a2ba', 'Nodo inactivo'],
        ['#ff355b', 'Dron'],
        ['#6efaff', 'Suministros'],
        ['#ede9ef', 'Auto disponible'],
        ['#6ae49b', 'Construcción'],
        ['#ff971f', 'Ficha solar'],
      ]
        .map(([c, name]) => `<li><i style="background:${c}"></i>${name}</li>`)
        .join('')}
      </ul><p>Selecciona un punto para marcar tu destino.</p>
      <button class="secondary" data-action="clear">Quitar marcador</button></div></div>`
    } else if (tab === 'shop') {
      content = `<div class="eyebrow">TALLER  /  NIVEL ${s.level}</div>
        <div class="store">${upgrades
          .map(
            (
              u,
              i
            ) => `<div class="item"><div><b>${u.name} <small>${s.upgrades[i]} / ${u.max}</small></b><p>${u.detail}</p></div>
        <button data-upgrade="${i}" ${s.upgrades[i] === u.max || s.credits < price(s, i) ? 'disabled' : ''}>${s.upgrades[i] === u.max ? 'Máx.' : '$' + price(s, i)}</button></div>`
          )
          .join('')}
        ${[
          ['Munición', '90 balas de fusil y 18 cartuchos.'],
          ['Botiquines', '2 botiquines de 65 puntos de vida.'],
          ['Materiales', '12 piezas para construir.'],
        ]
          .map(
            ([n, d], i) =>
              `<div class="item"><div><b>${n}</b><p>${d}</p></div><button data-upgrade="${i + 5}" ${s.credits < 50 ? 'disabled' : ''}>$50</button></div>`
          )
          .join('')}</div>
        <p>La pistola tiene munición de reserva ilimitada. La escopeta se desbloquea al nivel 2.</p>`
    } else if (tab === 'controls') {
      content = `<div class="eyebrow">CONTROLES</div><div class="controls">${commands.map(([k, a]) => `<div class="stat"><kbd>${k}</kbd><span>${a}</span></div>`).join('')}</div>
        <p>${g.touch ? 'Usa la palanca izquierda y arrastra a la derecha para mirar. ◎ dispara o construye y ⊕ apunta o retira. Toca el minimapa para abrir el mapa.' : 'Haz clic en la escena para capturar el ratón. Si el navegador restringe la captura, arrastra para girar o usa las flechas.'} Conduce los autos estacionados y pulsa Q para iniciar una contrarreloj. Encuentra las seis fichas solares del mapa para ganar créditos extra.</p>
        <p>En construcción, usa 1 para una barrera, 2 para una escalera, 3 para una torreta y 4 para un puesto de curación. Retirar una pieza recupera el 75 % de los materiales, redondeado hacia abajo.</p>`
    } else if (tab === 'settings') {
      content = `<div class="settings"><div class="eyebrow">AJUSTES</div>${opts.map(([k, name]) => `<div class="stat"><span>${name}</span><button data-option="${k}" aria-pressed="${g.options[k]}" class="switch">${g.options[k] ? 'Sí' : 'No'}</button></div>`).join('')}
      <label class="stat">Sensibilidad<input type="range" id="sensitivity" min=".3" max="2.5" step=".1" value="${g.options.sensitivity}"></label>
      <div class="buttons">${document.fullscreenEnabled ? `<button class="secondary" data-action="fullscreen">${icons.expand} Pantalla completa</button>` : ''}<button class="secondary" data-action="home">Volver al inicio</button><button class="danger" data-action="reset">Borrar partida</button></div>
      <p>Volver al inicio conserva tu equipo y te lleva a Bahía Sur. La última oleada sin completar se reinicia.</p></div>`
    } else if (tab === 'reset') {
      content = `<div class="settings"><h2>¿Borrar la partida?</h2><p>Se eliminarán la partida y todas las mejoras guardadas en este navegador.</p>
      <div class="buttons"><button class="primary" data-tab="settings">Cancelar</button><button class="danger" data-action="confirm">Borrar y reiniciar</button></div></div>`
    }
    this.root.innerHTML = `<section role="dialog" aria-label="Menú del juego" aria-modal="true">
      <header><strong class="brand"><img src="./sun.svg" alt="">SUNSET <em>BAY</em></strong>
      <div class="resources">${icon('cash')}$${s.credits} ${icon('cube')}${s.scrap}</div>
      <button data-action="close" title="Cerrar" aria-label="Cerrar">${icons.close}</button></header>
      <nav>${tabs.map(([id, title]) => `<button data-tab="${id}" class="${tab === id ? 'current' : ''}">${title}</button>`).join('')}</nav>
      <article>${content}</article>
      <footer><span>${g.warned ? 'No se pudo guardar' : 'Guardado automático local'} · ${Math.floor(s.playTime / 60)} min</span>
      <button data-action="close">${g.touch ? '' : '<kbd>Esc</kbd>'} Volver al juego</button></footer></section>`
    this.root.querySelector('article').scrollTop = scroll
    if (tab === 'map') {
      const canvas = document.getElementById('bigMap')
      this.map.draw(canvas, true)
      canvas.onclick = (e) => this.map.setDestination(e, canvas)
    }
    if (tab === 'settings')
      document.getElementById('sensitivity').oninput = (e) => {
        g.options.sensitivity = Number(e.target.value)
        storeOptions(g.options)
      }
  }
}
