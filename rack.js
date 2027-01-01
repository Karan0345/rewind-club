// The two-rail rack on the home page, after the Karme Club one. Clothes hang
// edge-on; the piece under the mouse, or under a finger, turns to face you.
const RAILS = [
  { label: 'Shirts and tees', start: 2, pieces: [['camp-shirt', 'fish'], ['medallion-tee', 'star'], ['camp-shirt', 'feather'], ['medallion-tee', 'dance'], ['camp-shirt', 'star'], ['medallion-tee', 'fish'], ['camp-shirt', 'dance'], ['medallion-tee', 'feather']] },
  { label: 'Pants', start: 5, pieces: [['wide-trousers', 'star'], ['bell-bottoms', 'feather'], ['wide-trousers', 'dance'], ['bell-bottoms', 'fish'], ['wide-trousers', 'feather'], ['bell-bottoms', 'star'], ['wide-trousers', 'fish'], ['bell-bottoms', 'dance']] },
]
const TURN = 62 // how far an edge-on piece is turned away, in degrees
const TALL = 540 / 400 // a hanging piece's height over its width
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

const HANGERS = {
  shirt: 'M200 58V4M200 4Q200-8 212-12A21 21 0 1 0 180-32M200 30 120 84M200 30 280 84',
  pants: 'M200 24V4M200 4Q200-8 212-12A21 21 0 1 0 180-32M128 24H272',
}
function hanging(shape, print) {
  const pants = shape === 'trousers' || shape === 'flares'
  const svg = (art, name) => `<svg class="${name}" viewBox="0 -60 400 540" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`
  const clips = pants ? `<path fill="${GOLD}" d="M134 16H154V52H134ZM246 16H266V52H246Z"/>` : ''
  // The plain copy behind gives a turned piece some thickness.
  return svg(GARMENTS[shape]('', ''), 'lining')
    + svg(`<path fill="none" stroke-width="6" d="${HANGERS[pants ? 'pants' : 'shirt']}"/>${GARMENTS[shape](`url(#p-${print})`, PRINTS[print].trim)}${clips}`, 'cloth')
}

const rackHTML = () => `<section class="rack" aria-labelledby="rack-title">
  <div class="section-head"><h2 id="rack-title">Flick through the rack</h2><p>Every piece comes in all four prints, so nothing has to match.</p></div>
  ${RAILS.map(({ label, pieces }, r) => `<div class="rail" data-rail="${r}"><h3>${label}</h3>
    <div class="rail-stage" tabindex="0" role="group" aria-label="${label}. Use the left and right arrow keys to move along the rail and Enter to open a piece.">
      <div class="rail-bar"></div>
      ${pieces.map(([id, print]) => { const p = find(id); return `<a class="piece" href="${link(p, print)}" tabindex="-1" draggable="false" aria-label="${describe(p, print)}">${hanging(p.shape, print)}</a>` }).join('')}
      <span class="rail-cursor" aria-hidden="true">View</span></div>
    <div class="rail-caption"></div></div>`).join('')}</section>`

function startRack() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.querySelectorAll('.rail').forEach((rail) => startRail(rail, RAILS[rail.dataset.rail], still))
}

function startRail(rail, { pieces, start }, still) {
  const stage = rail.querySelector('.rail-stage')
  const caption = rail.querySelector('.rail-caption')
  const pointer = rail.querySelector('.rail-cursor')
  const nodes = [...rail.querySelectorAll('.piece')]
  const n = nodes.length
  const wide = matchMedia('(min-width: 861px)')
  const face = nodes.map((_, i) => (i === start ? 1 : 0))
  const now = nodes.map(() => null)
  let target = start, slots = [], unit = 0, width = 0, lay, born = 0, running = false, onScreen = false
  let touched = false, hovering = false, finger = null, slid = false, turnedAt = 0

  function showCaption() {
    const [id, print] = pieces[target]
    const p = find(id)
    caption.innerHTML = `<p><b>${p.name}</b> ${PRINTS[print].name} print, ${money(p.price)}</p><a class="button" href="${link(p, print)}">View this piece</a>`
  }
  function turnTo(i, byHand = true) {
    touched ||= byHand
    i = clamp(i, 0, n - 1)
    if (i === target) return
    target = i
    turnedAt = performance.now()
    if (now[i] && !still) now[i].spin += 0.8
    caption.setAttribute('aria-live', touched ? 'polite' : 'off')
    showCaption()
  }
  function measure() {
    width = stage.clientWidth
    if (wide.matches) {
      unit = clamp(width / 7.4, 110, 200)
      lay = { face: 1.55, front: 1.24 }
      lay.edge = clamp(((width * 0.86) / unit - lay.face) / (n - 1), 0.4, 0.74)
    } else {
      lay = { edge: 0.18, face: 2.2, front: 2.3 }
      unit = clamp((width * 0.95 - 8) / ((n - 1) * lay.edge + lay.face + 0.5), 40, 130)
    }
    // Pieces are drawn at their largest size and scaled down, so they stay sharp.
    stage.style.setProperty('--piece', unit * lay.front + 'px')
    stage.style.height = unit * lay.front * TALL + 14 + 'px'
  }

  function frame(time) {
    if (!stage.isConnected) { sizer.disconnect(); watcher.disconnect(); running = false; return }
    if (!onScreen) { running = false; return }
    born ||= time
    // Until someone touches the rail, it turns the next piece round now and then.
    if (!touched && !hovering && !still && !document.hidden && time - Math.max(born + 1200, turnedAt) > 3000) turnTo((target + 1) % n, false)
    for (let i = 0; i < n; i++) face[i] += ((i === target ? 1 : 0) - face[i]) * (still ? 1 : 0.12)
    const widths = face.map((f) => unit * (lay.edge + (lay.face - lay.edge) * f))
    let left = -widths.reduce((a, b) => a + b, 0) / 2
    for (let i = 0; i < n; i++) {
      const x = left + widths[i] / 2
      const size = (1 + (lay.front - 1) * face[i]) / lay.front
      const turn = (1 - face[i]) * TURN * (i < target ? 1 : -1)
      slots[i] = [left + width / 2, left + widths[i] + width / 2]
      left += widths[i]
      const drop = still ? 1 : clamp((time - born - i * 55) / 750, 0, 1)
      if (drop <= 0) continue
      const c = (now[i] ||= { x, size, turn, sizeV: 0, turnV: 0, swing: still ? 0 : i % 2 ? 10 : -10, spin: 0, v: 0 })
      const before = c.x
      if (still) Object.assign(c, { x, size, turn })
      else {
        c.x += (x - c.x) * 0.13
        // Size and turn overshoot a touch and settle, like cloth.
        c.size += c.sizeV = (c.sizeV + (size - c.size) * 0.07) * 0.74
        c.turn += c.turnV = (c.turnV + (turn - c.turn) * 0.06) * 0.76
        // Each hanger is a damped pendulum pushed by its own sideways movement.
        const v = c.x - before
        c.spin = c.spin * 0.9 - c.swing * 0.03 - (v - c.v) * 0.45
        c.v = v
        c.swing = clamp(c.swing + c.spin, -14, 14)
      }
      const y = Math.pow(1 - drop, 3) * -80
      nodes[i].style.transform = `translate3d(${c.x.toFixed(2)}px,${y.toFixed(1)}px,0) translateX(-50%) rotate(${c.swing.toFixed(2)}deg) perspective(1100px) rotateY(${c.turn.toFixed(2)}deg) scale(${c.size.toFixed(4)})`
      nodes[i].style.opacity = drop
      nodes[i].style.zIndex = 10 + Math.round(face[i] * 80)
    }
    requestAnimationFrame(frame)
  }

  const sizer = new ResizeObserver(measure)
  const watcher = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting
    if (onScreen && !running) { running = true; requestAnimationFrame(frame) }
  }, { threshold: 0.15 })
  const under = (e) => {
    const x = e.clientX - stage.getBoundingClientRect().left
    const i = slots.findIndex(([l, r]) => x >= l && x < r)
    return i >= 0 ? i : x < slots[0]?.[0] ? 0 : n - 1
  }
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      const box = stage.getBoundingClientRect()
      pointer.style.translate = `${e.clientX - box.left}px ${e.clientY - box.top}px`
      pointer.classList.add('on')
      return turnTo(under(e))
    }
    if (finger === null || (!slid && Math.abs(e.clientX - finger) < 8)) return
    if (!slid) { slid = true; stage.setPointerCapture(e.pointerId) }
    turnTo(under(e))
  })
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { finger = e.clientX; slid = false } })
  for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, () => { finger = null; setTimeout(() => (slid = false)) })
  stage.addEventListener('pointerenter', (e) => (hovering = e.pointerType === 'mouse'))
  stage.addEventListener('pointerleave', () => { hovering = false; pointer.classList.remove('on') })
  stage.addEventListener('focus', () => (touched = true))
  // The first click turns a piece round; clicking the one facing you opens it.
  stage.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    if (slid) return
    const i = under(e)
    if (i === target) location.hash = nodes[i].hash
    else turnTo(i)
  })
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); turnTo(target + (e.key === 'ArrowRight' ? 1 : -1)) }
    else if (e.key === 'Enter') location.hash = nodes[target].hash
  })
  measure()
  showCaption()
  sizer.observe(stage)
  watcher.observe(stage)
}
