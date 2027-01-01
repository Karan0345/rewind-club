// The two-rail rack on the home page, after the Karme Club one. Clothes hang
// edge-on; the piece under the mouse, or under a finger, turns to face you.
// Click it for a close-up, to change the print, pick a size and add it to the bag.
// The admin chooses which products hang on which rail. Each one hangs in
// several prints, taking turns, up to eight pieces a rail.
function rails() {
  return [['top', 'Shirts and tees', 2], ['bottom', 'Pants', 5]].map(([rail, label, start]) => {
    const all = PRODUCTS.filter((p) => p.rail === rail), pieces = []
    for (let k = 0; k < 4; k++) for (const p of all) if (k < (p.prints.length || 1)) pieces.push([p.id, p.prints[k] || 'plain'])
    return { label, start: Math.min(start, pieces.length - 1), pieces: pieces.slice(0, 8) }
  }).filter((r) => r.pieces.length)
}
const TURN = 62 // how far an edge-on piece is turned away, in degrees
const TALL = 540 / 400 // a hanging piece's height over its width
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

const HANGERS = {
  shirt: 'M200 58V4M200 4Q200-8 212-12A21 21 0 1 0 180-32M200 30 120 84M200 30 280 84',
  pants: 'M200 24V4M200 4Q200-8 212-12A21 21 0 1 0 180-32M128 24H272',
}
const hangingSVG = (art, name) => `<svg class="${name}" viewBox="0 -60 400 540" aria-hidden="true"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${art}</g></svg>`
function cloth(p, print) {
  const shape = p.shape
  if (!shape) return hangingSVG(`<path fill="none" stroke-width="6" d="${HANGERS.shirt}"/><image href="${photo(p.photos[0])}" x="40" y="56" width="320" height="400" preserveAspectRatio="xMidYMin"/>`, 'cloth')
  const pants = shape === 'trousers' || shape === 'flares'
  const clips = pants ? `<path fill="${GOLD}" d="M134 16H154V52H134ZM246 16H266V52H246Z"/>` : ''
  return hangingSVG(`<path fill="none" stroke-width="6" d="${HANGERS[pants ? 'pants' : 'shirt']}"/>${GARMENTS[shape](fabric(print), look(print).trim)}${clips}`, 'cloth')
}
// The plain copy behind gives a turned piece some thickness.
const hanging = (p, print) => (p.shape ? hangingSVG(GARMENTS[p.shape]('', ''), 'lining') : '') + cloth(p, print)

// Only one close-up is open at a time.
let shutOpen = null

const rackHTML = () => !rails().length ? '' : `<section class="rack" aria-labelledby="rack-title">
  <div class="section-head"><h2 id="rack-title">Flick through the rack</h2><p>Turn a piece round, then bring it closer to change its print or pick a size.</p></div>
  ${rails().map(({ label, pieces }, r) => `<div class="rail" data-rail="${r}"><h3>${label}</h3>
    <div class="rail-stage" tabindex="0" role="group" aria-label="${label}. Use the left and right arrow keys to move along the rail and Enter for a close-up.">
      <div class="rail-bar"></div>
      ${pieces.map(([id, print]) => { const p = find(id); return `<a class="piece" href="${link(p, print)}" tabindex="-1" draggable="false" aria-label="${esc(describe(p, print))}">${hanging(p, print)}</a>` }).join('')}
      <span class="rail-cursor" aria-hidden="true">View</span></div>
    <button class="rail-arrow back" data-act="back" data-key="back" aria-label="Previous piece"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>
    <button class="rail-arrow next" data-act="next" data-key="next" aria-label="Next piece"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>
    <div class="rail-caption"></div></div>`).join('')}</section>`

function startRack() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  document.querySelectorAll('.rail').forEach((rail) => startRail(rail, rails()[rail.dataset.rail], still))
}

function startRail(rail, { pieces, start }, still) {
  const stage = rail.querySelector('.rail-stage')
  const caption = rail.querySelector('.rail-caption')
  const pointer = rail.querySelector('.rail-cursor')
  const hung = pieces.map((piece) => [...piece])
  const nodes = [...rail.querySelectorAll('.piece')]
  const n = nodes.length
  const wide = matchMedia('(min-width: 861px)')
  const face = nodes.map((_, i) => (i === start ? 1 : 0))
  const now = nodes.map(() => null)
  let target = start, slots = [], unit = 0, width = 0, lay, born = 0, running = false, onScreen = false
  let close = false, size = '', note = ''
  let touched = false, hovering = false, finger = null, slid = false, turnedAt = 0

  function showCaption() {
    const [id, print] = hung[target]
    const p = find(id)
    const key = rail.contains(document.activeElement) && document.activeElement.dataset.key
    stage.querySelector('.tags')?.remove()
    if (!close) {
      caption.innerHTML = `<p><b>${esc(p.name)}</b> ${PRINTS[print] ? printName(print) + ', ' : ''}${money(p.price)}</p><button class="button" data-act="open" data-key="open">Pick a size</button>`
    } else {
      if (sizesOf(p).length === 1) size = sizesOf(p)[0]
      const tags = `<div class="tags" role="group" aria-label="Print">${printsOf(p).map(([x, { name }], i) => `<button data-act="print" data-key="${x}" data-print="${x}" aria-pressed="${x === print}" style="--i:${i}"><svg viewBox="0 0 90 90" aria-hidden="true"><rect width="90" height="90" fill="url(#p-${x})"/></svg>${name}</button>`).join('')}</div>`
      caption.innerHTML = `${wide.matches ? '' : tags}<p><b>${esc(p.name)}</b> ${money(p.price)}</p>
        <div class="size-row" role="group" aria-label="Size">${sizesOf(p).map((s) => `<button data-act="size" data-key="s${esc(s)}" data-pick="${esc(s)}" aria-pressed="${s === size}" ${soldOut(p, print, s) ? 'disabled' : ''}>${esc(s)}</button>`).join('')}</div>
        <div class="close-actions"><button class="button" data-act="add" data-key="add">Add to bag</button><a class="text-link" href="${link(p, print)}">Full details</a><button class="text-link" data-open="guide">Size guide</button><button class="text-link" data-act="shut" data-key="shut">Back to the rack</button></div>
        <p class="close-note" role="status">${note}</p>`
      if (wide.matches) stage.insertAdjacentHTML('beforeend', tags)
    }
    rail.querySelector('.back').disabled = target === 0
    rail.querySelector('.next').disabled = target === n - 1
    if (key) rail.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus({ preventScroll: true })
  }
  const setHeight = () => (stage.style.height = unit * (close ? lay.close : lay.front) * TALL + 14 + 'px')
  function openUp(i = target) {
    if (shutOpen !== shut) shutOpen?.()
    shutOpen = shut
    turnTo(i)
    close = touched = true
    size = note = ''
    rail.classList.add('near')
    pointer.classList.remove('on')
    setHeight()
    showCaption()
    caption.querySelector('[data-act=size]:not(:disabled)')?.focus({ preventScroll: true })
    rail.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
  }
  function shut() {
    if (shutOpen === shut) shutOpen = null
    if (!close) return
    const inside = rail.contains(document.activeElement)
    close = false
    rail.classList.remove('near')
    setHeight()
    showCaption()
    if (inside) stage.focus({ preventScroll: true })
  }
  // A new print wipes up over the old one from the hem.
  function changePrint(print) {
    const [id, old] = hung[target]
    if (print === old) return
    const p = find(id), node = nodes[target]
    hung[target][1] = print
    node.href = link(p, print)
    node.setAttribute('aria-label', describe(p, print))
    const before = node.querySelector('.cloth')
    before.insertAdjacentHTML('afterend', cloth(p, print))
    before.classList.add('leaving')
    const wipe = before.nextElementSibling.animate([{ clipPath: 'inset(100% -20% 0 -20%)' }, { clipPath: 'inset(-5% -20% -5% -20%)' }], { duration: still ? 0 : 550, easing: 'cubic-bezier(.22,1,.36,1)' })
    wipe.onfinish = wipe.oncancel = () => before.remove()
  }
  function add() {
    const [id, print] = hung[target]
    if (!size) note = 'Pick a size first.'
    else {
      addToBag(id, print, size)
      note = 'It’s in your bag.'
      if (!still) flyToBag(nodes[target].querySelector('.cloth:last-child'))
    }
    showCaption()
  }
  function turnTo(i, byHand = true) {
    touched ||= byHand
    i = clamp(i, 0, n - 1)
    if (i === target) return
    target = i
    size = note = ''
    turnedAt = performance.now()
    if (now[i] && !still) now[i].spin += 0.8
    caption.setAttribute('aria-live', touched ? 'polite' : 'off')
    showCaption()
  }
  function measure() {
    width = stage.clientWidth
    if (wide.matches) {
      unit = clamp(width / 7.4, 110, 200)
      lay = { face: 1.55, front: 1.24, close: 1.8 }
      lay.edge = clamp(((width * 0.86) / unit - lay.face) / (n - 1), 0.4, 0.74)
    } else {
      lay = { edge: 0.18, face: 2.2, front: 2.3 }
      unit = clamp((width * 0.95 - 8) / ((n - 1) * lay.edge + lay.face + 0.5), 40, 130)
      lay.close = Math.max(lay.front, (width * 0.68) / unit)
    }
    // Pieces are drawn at their largest size and scaled down, so they stay sharp.
    stage.style.setProperty('--piece', unit * lay.close + 'px')
    stage.style.setProperty('--tags', unit * (lay.close / 2 - 0.3) + 24 + 'px')
    setHeight()
  }

  function frame(time) {
    if (!stage.isConnected) { sizer.disconnect(); watcher.disconnect(); running = false; return }
    if (!onScreen) { running = false; return }
    born ||= time
    // Until someone touches the rail, it turns the next piece round now and then.
    if (!touched && !hovering && !close && !still && !document.hidden && time - Math.max(born + 1200, turnedAt) > 3000) turnTo((target + 1) % n, false)
    for (let i = 0; i < n; i++) face[i] += ((!close && i === target ? 1 : 0) - face[i]) * (still ? 1 : 0.12)
    const widths = face.map((f) => unit * (lay.edge + (lay.face - lay.edge) * f))
    let left = -widths.reduce((a, b) => a + b, 0) / 2
    for (let i = 0; i < n; i++) {
      const front = close && i === target
      const x = front ? (wide.matches ? -unit * 0.3 : 0) : left + widths[i] / 2
      const grow = (front ? lay.close : 1 + (lay.front - 1) * face[i]) / lay.close
      const turn = front ? 0 : (1 - face[i]) * TURN * (i < target ? 1 : -1)
      slots[i] = [left + width / 2, left + widths[i] + width / 2]
      left += widths[i]
      const drop = still ? 1 : clamp((time - born - i * 55) / 750, 0, 1)
      if (drop <= 0) continue
      const c = (now[i] ||= { x, size: grow, turn, sizeV: 0, turnV: 0, swing: still ? 0 : i % 2 ? 10 : -10, spin: 0, v: 0 })
      const before = c.x
      if (still) Object.assign(c, { x, size: grow, turn })
      else {
        c.x += (x - c.x) * 0.13
        // Size and turn overshoot a touch and settle, like cloth.
        c.size += c.sizeV = (c.sizeV + (grow - c.size) * 0.07) * 0.74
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
      nodes[i].style.zIndex = front ? 150 : 10 + Math.round(face[i] * 80)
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
      if (close) return
      const box = stage.getBoundingClientRect()
      pointer.style.translate = `${e.clientX - box.left}px ${e.clientY - box.top}px`
      pointer.classList.add('on')
      return turnTo(under(e))
    }
    if (finger === null || (!slid && Math.abs(e.clientX - finger) < 8)) return
    if (close) { slid = true; return }
    if (!slid) { slid = true; stage.setPointerCapture(e.pointerId) }
    turnTo(under(e))
  })
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { finger = e.clientX; slid = false } })
  for (const end of ['pointerup', 'pointercancel']) stage.addEventListener(end, (e) => {
    // In the close-up a swipe steps to the next piece.
    if (close && slid && end === 'pointerup' && Math.abs(e.clientX - finger) > 40) turnTo(target + (e.clientX < finger ? 1 : -1))
    finger = null; setTimeout(() => (slid = false)) })
  stage.addEventListener('pointerenter', (e) => (hovering = e.pointerType === 'mouse'))
  stage.addEventListener('pointerleave', () => { hovering = false; pointer.classList.remove('on') })
  stage.addEventListener('focus', () => (touched = true))
  // The first tap turns a piece round; the next one brings it up close.
  stage.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.target.closest('.tags')) return
    e.preventDefault()
    if (slid) return
    if (close) {
      const i = nodes.indexOf(e.target.closest('.piece'))
      if (i < 0) shut()
      else turnTo(i)
      return
    }
    const i = under(e)
    if (i === target) openUp()
    else turnTo(i)
  })
  rail.addEventListener('click', (e) => {
    const button = e.target.closest('[data-act]')
    if (!button) return
    const { act, print, pick } = button.dataset
    if (act === 'open') openUp()
    else if (act === 'shut') shut()
    else if (act === 'back') turnTo(target - 1)
    else if (act === 'next') turnTo(target + 1)
    else if (act === 'add') add()
    else {
      if (act === 'print') { changePrint(print); if (soldOut(find(hung[target][0]), print, size)) size = '' }
      if (act === 'size') size = pick
      note = ''
      showCaption()
    }
  })
  document.addEventListener('keydown', function onKey(e) {
    if (!stage.isConnected) document.removeEventListener('keydown', onKey)
    else if (e.key === 'Escape' && close && !document.querySelector('dialog[open]')) shut()
  })
  stage.addEventListener('keydown', (e) => {
    if (e.target !== stage) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); turnTo(target + (e.key === 'ArrowRight' ? 1 : -1)) }
    else if (e.key === 'Enter') { e.preventDefault(); openUp() }
  })
  measure()
  showCaption()
  sizer.observe(stage)
  watcher.observe(stage)
}
