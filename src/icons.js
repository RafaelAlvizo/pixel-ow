import { canvas } from './core.js'

const palette = {
  k: '#14142a',
  d: '#28233f',
  v: '#464266',
  m: '#676b91',
  g: '#96acc2',
  s: '#c8e1ed',
  w: '#fffbe5',
  b: '#1783ed',
  c: '#43ede8',
  a: '#a3fbf3',
  o: '#eb7621',
  y: '#ffbe21',
  l: '#ffe55c',
  r: '#f43455',
  p: '#ff8a91',
  h: '#aa4f36',
  t: '#e18151',
  f: '#ffb87e',
  e: '#1cac75',
  n: '#51ed97',
  z: '#abff8d',
}
export function pixelArt(name) {
  const portrait = name === 'face',
    weapon = ['rifle', 'shotgun', 'pistol'].includes(name)
  const size = portrait ? 32 : weapon ? 34 : 18
  const c = canvas(size, weapon ? 20 : size)
  const rect = (x, y, w, h, col) => {
    c.fillStyle = palette[col] || col
    c.fillRect(x, y, w, h)
  }
  const sprite = (x, y, pattern) => {
    pattern.forEach((row, i) =>
      [...row].forEach((ch, j) => {
        if (ch !== '.') rect(x + j, y + i, 1, 1, ch)
      })
    )
  }
  if (portrait) {
    rect(0, 0, 32, 32, 'o')
    rect(0, 0, 32, 18, 'y')
    for (let j = 0; j < 9; j++) rect(0, j * 3, 13 - j * 2, 3, 'l')
    rect(2, 29, 29, 4, 'k')
    rect(5, 26, 21, 6, 'k')
    rect(9, 23, 16, 6, 'k')
    rect(5, 28, 9, 4, 'y')
    rect(7, 26, 7, 3, 'l')
    rect(23, 28, 5, 4, 'y')
    rect(8, 31, 5, 1, 'o')
    rect(9, 9, 18, 15, 'k')
    rect(12, 14, 14, 9, 'h')
    rect(14, 15, 12, 8, 't')
    rect(17, 13, 9, 8, 'f')
    rect(14, 21, 11, 4, 't')
    rect(16, 23, 9, 1, 'h')
    rect(15, 25, 9, 1, 'k')
    rect(13, 25, 3, 3, 'h')
    rect(19, 22, 5, 1, 'k')
    rect(22, 19, 2, 2, 't')
    rect(6, 6, 21, 10, 'k')
    rect(4, 8, 11, 11, 'k')
    rect(8, 3, 10, 7, 'k')
    rect(14, 1, 8, 9, 'k')
    rect(20, 4, 5, 5, 'k')
    rect(25, 6, 4, 6, 'k')
    rect(9, 11, 12, 3, 'd')
    rect(9, 7, 12, 3, 'd')
    rect(16, 4, 7, 3, 'd')
    rect(7, 11, 4, 3, 'v')
    rect(11, 5, 4, 2, 'v')
    rect(17, 3, 3, 2, 'v')
    rect(23, 8, 4, 3, 'd')
    rect(12, 13, 13, 3, 't')
    rect(18, 12, 8, 3, 'f')
    rect(13, 15, 15, 5, 'k')
    rect(16, 16, 6, 3, 'b')
    rect(24, 16, 3, 3, 'b')
    rect(17, 16, 5, 2, 'c')
    rect(24, 16, 3, 1, 'a')
    rect(18, 16, 2, 2, 'w')
    rect(6, 15, 8, 9, 'k')
    rect(7, 16, 6, 7, 'v')
    rect(8, 17, 4, 5, 'y')
    rect(9, 18, 2, 3, 'o')
    rect(11, 24, 2, 3, 'k')
    rect(10, 26, 4, 3, 'y')
    rect(14, 28, 5, 4, 'd')
    rect(23, 26, 2, 3, 'l')
  } else if (name === 'rifle' || name === 'shotgun') {
    rect(1, 7, 5, 8, 'k')
    rect(4, 7, 5, 5, 'k')
    rect(9, 6, 12, 7, 'k')
    rect(19, 6, 8, 5, 'k')
    rect(26, 7, 7, 3, 'k')
    rect(30, 6, 3, 5, 'k')
    rect(2, 8, 3, 5, 'm')
    rect(5, 8, 4, 2, 'g')
    rect(3, 8, 2, 2, 's')
    rect(9, 7, 11, 4, 'm')
    rect(10, 7, 10, 1, 's')
    rect(10, 8, 5, 2, 'g')
    rect(20, 7, 6, 3, 'v')
    rect(26, 8, 5, 1, 'g')
    rect(11, 12, 4, 6, 'k')
    rect(12, 12, 2, 4, 'm')
    if (name === 'rifle') {
      rect(12, 3, 8, 3, 'k')
      rect(13, 4, 5, 1, 'c')
      rect(17, 11, 5, 5, 'k')
      rect(18, 15, 5, 3, 'k')
      rect(18, 11, 3, 4, 'y')
      rect(19, 15, 3, 2, 'o')
      rect(25, 4, 2, 3, 'k')
      rect(21, 7, 1, 2, 'g')
      rect(23, 7, 1, 2, 'g')
      rect(2, 12, 3, 1, 'y')
    } else {
      rect(17, 11, 10, 3, 'k')
      rect(18, 11, 8, 2, 'r')
      rect(2, 8, 3, 5, 'o')
      rect(5, 8, 4, 2, 't')
      rect(28, 10, 5, 2, 'k')
    }
  } else if (name === 'pistol') {
    rect(6, 3, 21, 8, 'k')
    rect(9, 10, 10, 4, 'k')
    rect(6, 9, 7, 9, 'k')
    rect(7, 4, 19, 4, 'g')
    rect(7, 4, 18, 1, 'w')
    rect(21, 5, 5, 3, 's')
    rect(8, 8, 13, 1, 'v')
    rect(8, 10, 4, 6, 'v')
    rect(8, 10, 4, 2, 'm')
    rect(14, 11, 4, 2, 'm')
    rect(9, 5, 1, 3, 'v')
    rect(11, 5, 1, 3, 'v')
    rect(8, 15, 4, 1, 'c')
  } else if (name === 'kit') {
    rect(5, 2, 8, 4, 'k')
    rect(6, 3, 6, 2, 'g')
    rect(1, 4, 16, 13, 'k')
    rect(2, 5, 14, 11, 'r')
    rect(2, 5, 14, 2, 'p')
    rect(2, 13, 14, 3, '#ad2247')
    rect(8, 7, 2, 7, 'w')
    rect(5, 9, 8, 3, 'w')
  } else if (name === 'hammer') {
    sprite(0, 0, [
      '........kkk.......',
      '.......kssgkk.....',
      '......kswgggkk....',
      '.....kssggmgmgk...',
      '....kssggmmmkggk..',
      '....ksggmmkk.kgk..',
      '.....kgmmkk..kmgk.',
      '......kkkyok..kkk.',
      '.......kyokk......',
      '......kyokk.......',
      '.....kyokk........',
      '....kyokk.........',
      '...kyokk..........',
      '..kyokk...........',
      '.kyokk............',
      '.kokk.............',
      '..kk..............',
    ])
  } else if (name === 'cash') {
    rect(1, 6, 16, 10, 'k')
    rect(2, 6, 14, 9, 'e')
    rect(2, 7, 14, 1, 'z')
    rect(2, 12, 14, 1, 'n')
    rect(1, 3, 16, 9, 'k')
    rect(2, 4, 14, 7, 'n')
    rect(3, 5, 12, 5, 'e')
    rect(7, 5, 4, 5, 'z')
    rect(6, 6, 6, 3, 'z')
    rect(4, 7, 1, 1, 'n')
    rect(13, 7, 1, 1, 'n')
  } else if (name === 'cube') {
    for (let j = 0; j < 7; j++) {
      rect(2 + j, 4 - Math.floor(j / 2), 2, 11, 'a')
      rect(15 - j, 4 - Math.floor(j / 2), 1, 11, 'a')
      rect(2 + j, 5 + Math.floor(j / 2), 1, 9, 'c')
      rect(15 - j, 5 + Math.floor(j / 2), 1, 9, 'b')
    }
    rect(3, 6, 1, 5, 'a')
    rect(7, 8, 1, 7, '#1caed5')
  } else if (name === 'sun') {
    for (let i = 0; i < 8; i++)
      rect(8 + Math.round(Math.cos(i * 0.7854) * 7), 8 + Math.round(Math.sin(i * 0.7854) * 7), 2, 2, 'l')
    rect(6, 4, 6, 10, 'y')
    rect(4, 6, 10, 6, 'y')
    rect(5, 6, 8, 4, 'l')
    rect(6, 5, 6, 2, 'l')
  } else if (name === 'moon') {
    rect(5, 1, 6, 16, 'w')
    rect(3, 3, 11, 12, 'w')
    rect(1, 5, 15, 8, 's')
    c.clearRect(8, 0, 10, 8)
    c.clearRect(10, 8, 8, 3)
  } else if (name === 'bulletsIcon') {
    for (let n = 0; n < 3; n++) {
      rect(2 + n * 5, 5, 4, 10, 'y')
      rect(3 + n * 5, 2, 2, 4, 'l')
      rect(2 + n * 5, 7, 1, 6, 'l')
      rect(2 + n * 5, 16, 4, 1, 'o')
    }
  } else if (name === 'heart') {
    sprite(1, 2, [
      '..rrrr....rrrr..',
      '.rppprr..rrrrrr.',
      'rpppprrrrrrrrrrr',
      'rppprrrrrrrrrrrr',
      'rpprrrrrrrrrrrrr',
      'rrrrrrrrrrrrrrrr',
      '.rrrrrrrrrrrrrr.',
      '..rrrrrrrrrrrr..',
      '...rrrrrrrrrr...',
      '....rrrrrrrr....',
      '.....rrrrrr.....',
      '......rrrr......',
      '.......rr.......',
    ])
  } else if (name === 'shield') {
    sprite(2, 1, [
      '......aa......',
      '...aaaaaccc...',
      'aaaaaaaacccccc',
      'aaaaaaaccccccc',
      'aacccccbbbbbbc',
      'aacccccbbbbbbc',
      'aacccccbbbbbbc',
      'aacccccbbbbbbc',
      '.acccccbbbbbc.',
      '.acccccbbbbbc.',
      '..accccbbbbc..',
      '...acccbbbc...',
      '....accbbc....',
      '.....acbc.....',
      '......cc......',
    ])
  }
  return c.canvas.toDataURL()
}
const cache = {}
export const icon = (name) =>
  '<img class="pix ' + name + '" src="' + (cache[name] ??= pixelArt(name)) + '" alt="">'
export const svg = (path, fill = 'none') =>
  '<svg viewBox="0 0 24 24" fill="' +
  fill +
  '" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  path +
  '"/></svg>'
export const icons = {
  pause: svg('M6 5h3v14H6z M15 5h3v14h-3z', 'currentColor'),
  pin: svg('M12 22c-3-4-7-8-7-13a7 7 0 1 1 14 0c0 5-4 9-7 13z M14 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z'),
  close: svg('M6 6l12 12M6 18L18 6'),
  lock: svg('M6 10h12v10H6z M8 10V7a4 4 0 1 1 8 0v3'),
  mouse: svg('M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0z M12 2v8M5 10h14M8 8V6l2-2v4Z'),
  expand: svg('M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6'),
}
