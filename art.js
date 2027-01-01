// All artwork is drawn here: four folk prints, nine garments and the cassette.
const INK = '#1b1d45', PINK = '#c4185c', TEAL = '#0d6a68', GOLD = '#f5b51b', LIME = '#e3efe9', MADDER = '#9b2a22', WHITE = '#fffdf6'

const PRINTS = {
  fish: { name: 'Machhli', plain: 'fish', ground: PINK, trim: TEAL, tile: '#f5b51b',
    note: 'Fish fill the borders of Mithila painting, where they stand for luck and plenty. Ours swim in rows, each one packed with fine line work.' },
  dance: { name: 'Tarpa', plain: 'dancers', ground: MADDER, trim: GOLD, tile: '#a5d0cf',
    note: 'Warli painters build a person from two triangles and a circle. This print joins them hand in hand, after the tarpa dance.' },
  star: { name: 'Sitara', plain: 'star', ground: INK, trim: MADDER, tile: '#f3a9bb',
    note: 'Ajrakh cloth from Kutch and Sindh is block printed in indigo and madder. We borrowed its strict star grid and its two colours.' },
  feather: { name: 'Morpankh', plain: 'peacock feather', ground: TEAL, trim: PINK, tile: '#f4924a',
    note: 'The peacock turns up in folk art all over India. We kept only the eye of the feather and repeated it like a truck painter would.' },
}

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const fish = (body, fin, scale = 1, flip = 1) => `<g transform="scale(${scale * flip} ${scale})" stroke="${INK}" stroke-width="2" stroke-linejoin="round">
  <path fill="${fin}" d="M-27 0-49-17Q-41 0-49 17ZM-12-15Q0-31 14-15ZM-8 15Q2 28 10 15Z"/>
  <path fill="${body}" d="M-31 0C-16-23 16-23 35 0 16 23-16 23-31 0Z"/>
  <path fill="none" d="M15-14Q6 0 15 14M9-15Q0 0 9 15"/>
  <path fill="none" stroke-width="1.6" d="M-1-10q-6 5 0 10q-6 5 0 10M-10-9q-6 4.500 0 9q-6 4.500 0 9M-19-6q-5 3 0 6q-5 3 0 6"/>
  <circle cx="23" cy="-3" r="4.500" fill="${WHITE}"/><circle cx="24" cy="-3" r="1.500" fill="${INK}"/></g>`
const dancer = (x, y) => `<g transform="translate(${x} ${y})"><circle cy="-22" r="4.500"/><circle cx="4" cy="-27" r="2"/>
  <path d="M-8-15H8L0 0ZM0 0 7 12H-7Z"/><path fill="none" stroke="${WHITE}" stroke-width="1.800" d="M-8-15-15-5-22-13M8-15 15-5 22-13M-4 12-8 25h-5M4 12 3 25h-5"/></g>`
const petals = (n, r, rx, ry, fill) => range(n, (i) => `<ellipse cy="${-r}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="2" transform="rotate(${i * 360 / n})"/>`)
const star = (s) => `<g transform="scale(${s})"><path fill="${WHITE}" d="M-22-22H22V22H-22Z"/><path fill="${WHITE}" transform="rotate(45)" d="M-22-22H22V22H-22Z"/>
  <path fill="${MADDER}" d="M-18-18H18V18H-18Z"/><path fill="${MADDER}" transform="rotate(45)" d="M-18-18H18V18H-18Z"/>
  ${range(8, (i) => `<ellipse cy="-11" rx="3.200" ry="7" fill="${WHITE}" transform="rotate(${i * 45})"/>`)}<circle r="4" fill="${INK}"/></g>`
const feather = `<path fill="none" stroke="${GOLD}" stroke-width="2" d="M0 22V52"/>
  <path fill="none" stroke="${LIME}" stroke-width="1.500" d="${range(7, (i) => { const a = (i - 3) * 0.42; return `M${(Math.sin(a) * 25).toFixed(1)} ${(-Math.cos(a) * 28 - 2).toFixed(1)}L${(Math.sin(a) * 34).toFixed(1)} ${(-Math.cos(a) * 38 - 2).toFixed(1)}` })}M0 34-13 26M0 34 13 26M0 43-10 37M0 43 10 37"/>
  <path fill="${GOLD}" d="M0 25C-29 10-24-29 0-29S29 10 0 25Z"/><path fill="${PINK}" d="M0 18C-20 7-17-21 0-21S20 7 0 18Z"/>
  <path fill="${INK}" d="M0 11C-12 4-11-13 0-9 11-13 12 4 0 11Z"/><circle cy="-1" r="3" fill="${WHITE}"/>`

const at = (x, y, art) => `<g transform="translate(${x} ${y})">${art}</g>`
const pattern = (id, w, h, art, scale = 1) => `<pattern id="p-${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})"><rect width="${w}" height="${h}" fill="${PRINTS[id].ground}"/>${art}</pattern>`
const dots = (list, fill, r = 2) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('')
const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${pattern('fish', 120, 112, at(60, 28, fish(GOLD, LIME)) + at(0, 84, fish(LIME, GOLD, 1, -1)) + at(120, 84, fish(LIME, GOLD, 1, -1))
    + dots([[4, 22], [4, 34], [116, 22], [116, 34], [60, 78], [60, 90], [54, 84], [66, 84]], WHITE), 0.8)}
  ${pattern('dance', 88, 92, `<g fill="${WHITE}">${dancer(22, 36)}${dancer(66, 36)}</g>
    <path fill="none" stroke="${GOLD}" stroke-width="2.500" d="M0 84 11 74 22 84 33 74 44 84 55 74 66 84 77 74 88 84"/>` + dots([[11, 82], [33, 82], [55, 82], [77, 82]], WHITE, 1.700), 0.92)}
  ${pattern('star', 84, 84, at(42, 42, star(1)) + [[0, 0], [84, 0], [0, 84], [84, 84]].map(([x, y]) => at(x, y, star(0.420))).join('')
    + dots([[42, 4], [42, 80], [4, 42], [80, 42], [28, 3], [56, 3], [28, 81], [56, 81], [3, 28], [3, 56], [81, 28], [81, 56]], WHITE), 0.800)}
  ${pattern('feather', 100, 124, at(50, 44, feather) + at(0, 106, feather) + at(100, 106, feather) + at(0, -18, feather) + at(100, -18, feather), 0.720)}
</defs></svg>`

/* Garments. fill = print, trim = plain colour */
const BUTTONS = (x, ys) => ys.map((y) => `<circle cx="${x}" cy="${y}" r="5" fill="${WHITE}" stroke="${INK}" stroke-width="2.500"/>`).join('')
const GARMENTS = {
  shirt: (f, t) => `<path fill="${f}" d="M140 70 80 95 22 200 84 236 106 200 100 420Q200 434 300 420L294 200 316 236 378 200 320 95 260 70Z"/>
    <path fill="${INK}" d="M160 62Q200 48 240 62L200 130Z"/><path fill="${t}" d="M160 62 134 72 152 142 200 130ZM240 62 266 72 248 142 200 130Z"/>
    <path fill="none" d="M200 130V427M106 200 114 138M294 200 286 138M28 190 91 226M372 190 309 226"/>${BUTTONS(210, [170, 225, 280, 335, 390])}`,
  kurta: (f, t) => `<path fill="${f}" d="M150 40 90 62 34 244 82 260 114 168 96 452H304L286 168 318 260 366 244 310 62 250 40Q200 78 150 40Z"/>
    <path fill="${t}" d="M150 40Q200 78 250 40L244 28Q200 58 156 28ZM185 60h30v132l-15 14-15-14ZM97 428 96 452H304L303 428ZM40 226 34 244 82 260 88 243ZM360 226 366 244 318 260 312 243Z"/>
    <path fill="none" d="M114 168 118 118M286 168 282 118M104 330V428M296 330V428"/>${BUTTONS(200, [86, 118, 150])}`,
  bomber: (f, t) => `<path fill="${f}" d="M146 68 88 92 34 306 84 322 108 220 100 384H300L292 220 316 322 366 306 312 92 254 68Q200 96 146 68Z"/>
    <path fill="${t}" d="M146 68Q200 96 254 68L244 48Q200 68 156 48ZM98 380H302V416H98ZM34 302 26 332 76 348 86 318ZM366 302 374 332 324 348 314 318Z"/>
    <path fill="none" d="M108 220 118 134M292 220 282 134M130 290 156 330M270 290 244 330M120 386V412M144 386V412M168 386V412M232 386V412M256 386V412M280 386V412"/><path stroke="${GOLD}" stroke-width="7" d="M200 84V414"/>`,
  trousers: (f, t) => `<path fill="${f}" d="M122 58H278L322 444H216L200 190 184 444H78Z"/>
    <path fill="${t}" d="M122 40H278V68H122ZM80 422 78 444H184L186 422ZM320 422 322 444H216L214 422Z"/><path fill="none" d="M200 68V190M160 68 156 150M240 68 244 150M124 100 148 76M276 100 252 76"/>${BUTTONS(200, [54])}`,
  flares: (f, t) => `<path fill="${f}" d="M122 58H278Q284 160 270 250 300 350 346 446H222Q216 320 200 190 184 320 178 446H54Q100 350 130 250 116 160 122 58Z"/>
    <path fill="${t}" d="M122 40H278V68H122ZM64 424H180L178 446H54ZM336 424H220L222 446H346Z"/><path fill="none" d="M200 68V190M124 100 148 76M276 100 252 76M134 250 156 246M266 250 244 246"/>${BUTTONS(200, [54])}`,
  skirt: (f, t) => `<path fill="${f}" d="M144 66H256Q300 220 356 408 200 450 44 408 100 220 144 66Z"/>
    <path fill="${t}" d="M142 46H258V72H142ZM52 382Q200 424 348 382L356 408Q200 450 44 408Z"/><path fill="none" d="M172 72Q152 240 122 398M200 72V412M228 72Q248 240 278 398"/>`,
  dress: (f, t) => `<path fill="${f}" d="M152 34 140 140Q132 180 148 200 104 320 66 432 200 464 334 432 296 320 252 200 268 180 260 140L248 34H230Q200 120 170 34Z"/>
    <path fill="${t}" d="M146 188H254V214H146ZM74 408Q200 438 326 408L334 432Q200 464 66 432Z"/><path fill="none" d="M176 214Q160 320 136 422M224 214Q240 320 264 422M248 214 286 300 268 308 236 214"/>`,
  tee: (f, t) => `<path fill="${WHITE}" d="M144 66 84 90 24 192 84 228 106 196 100 418H300L294 196 316 228 376 192 316 90 256 66Q200 112 144 66Z"/>
    <path fill="${t}" d="M144 66Q200 112 256 66L244 58Q200 92 156 58Z"/><circle cx="200" cy="236" r="70" fill="${f}"/><path fill="none" d="M106 196 114 136M294 196 286 136M100 404H300M31 182 92 218M369 182 308 218"/>`,
  dupatta: (f, t) => `<path fill="none" d="${range(7, (i) => `M${214 + i * 16} 408v22`)}"/><path fill="${f}" d="M206 74H316V408H206Z"/><path fill="${t}" d="M206 372H316V408H206Z"/><path fill="none" d="M274 74V372"/>
    <path fill="none" d="${range(10, (i) => `M${98 + i * 14} 440v24`)}"/><path fill="${f}" d="M92 44H232V440H92Z"/><path fill="${t}" d="M92 400H232V440H92Z"/><path fill="none" d="M138 44V400M184 44V400"/>`,
}
// A product with no choice of print is drawn plain.
const PLAIN = { name: '', plain: '', tile: '#a5d0cf', trim: TEAL, note: '' }
const look = (print) => PRINTS[print] || PLAIN
const fabric = (print) => (PRINTS[print] ? `url(#p-${print})` : LIME)
const garment = (shape, print, label = '') => `<svg class="garment" viewBox="0 0 400 480" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
  <g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${GARMENTS[shape || 'tee'](fabric(print), look(print).trim)}</g></svg>`

const teeth = (n, step, x, y, h, fill) => `<path fill="${fill}" d="${range(n, (i) => `M${x + i * step} ${y + h}l${step / 2}-${h}l${step / 2} ${h}Z`)}"/>`
const reel = (x) => `<g transform="translate(${x} 222)"><circle r="64" fill="#6b2b22"/><g class="reel"><g class="reel-in">
  <circle r="50" fill="${WHITE}" stroke="${INK}" stroke-width="3"/>${petals(12, 38, 8, 11, GOLD)}${petals(8, 23, 7, 11, PINK)}
  <circle r="15" fill="${INK}"/>${range(6, (i) => `<path fill="${WHITE}" d="M-3-16h6v8h-6Z" transform="rotate(${i * 60})"/>`)}</g></g></g>`
const flower = (x, y) => at(x, y, petals(10, 27, 8, 14, GOLD) + petals(8, 13, 6, 10, LIME) + `<circle r="7" fill="${INK}"/>`)
const CASSETTE = `<svg class="cassette" viewBox="0 0 760 490" role="img" aria-label="A cassette tape painted with folk flowers and fish">
  <rect x="8" y="8" width="744" height="474" rx="28" fill="${PINK}" stroke="${INK}" stroke-width="6"/>
  <rect x="40" y="30" width="680" height="320" rx="14" fill="${LIME}" stroke="${INK}" stroke-width="4"/>
  <path fill="${TEAL}" d="M42 122H718V148H42ZM42 296H718V322H42Z"/>${teeth(26, 26, 42, 122, 26, GOLD)}${teeth(26, 26, 42, 296, 26, GOLD)}
  <text x="380" y="98" text-anchor="middle" font-family="Shrikhand" font-size="58" fill="${INK}">Rewind Club</text>
  ${at(108, 222, fish(PINK, GOLD, 1.150))}${at(652, 222, fish(PINK, GOLD, 1.150, -1))}
  <rect x="172" y="156" width="416" height="132" rx="66" fill="${INK}"/><path stroke="#6b2b22" stroke-width="9" d="M250 283H510"/>${reel(244)}${reel(516)}
  <path fill="${GOLD}" stroke="${INK}" stroke-width="4" stroke-linejoin="round" d="M176 480 204 376H556L584 480Z"/>
  <g fill="${INK}"><circle cx="246" cy="436" r="13"/><circle cx="514" cy="436" r="13"/><rect x="306" y="428" width="20" height="20"/><rect x="434" y="428" width="20" height="20"/></g>
  ${flower(100, 416)}${flower(660, 416)}</svg>`
