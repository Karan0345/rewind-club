// Turns the website's drawings (../art.js) into the app's pictures. Run it after
// changing art.js. Needs: npm i --no-save @resvg/resvg-js sharp
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
const require = createRequire(process.env.ART_TOOLS ? process.env.ART_TOOLS + '/x.js' : import.meta.url)
const { Resvg } = require('@resvg/resvg-js'), sharp = require('sharp')
const here = (p) => new URL('../' + p, import.meta.url)
const art = new Function(await readFile(here('../art.js'), 'utf8') + await readFile(here('../rack.js'), 'utf8') + ';return { HANGERS, cloth, PRINTS, GARMENTS, DEFS, CASSETTE, garment, petals, INK, PINK, GOLD, LIME, WHITE, TEAL }')()
const font = new URL(await import.meta.resolve('@expo-google-fonts/shrikhand/400Regular/Shrikhand_400Regular.ttf'))
const defs = art.DEFS.match(/<defs>[\s\S]*<\/defs>/)[0]
const draw = (svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { fontFiles: [font.pathname], loadSystemFonts: false, defaultFontFamily: 'Shrikhand' } }).render().asPng()
const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${defs}${body}</svg>`
await mkdir(here('assets/art/'), { recursive: true })
const webp = async (name, png, quality = 88) => writeFile(here(`assets/art/${name}.webp`), await sharp(png).webp({ quality, alphaQuality: 90 }).toBuffer())

const names = []
for (const shape of Object.keys(art.GARMENTS)) for (const print of [...Object.keys(art.PRINTS), 'plain']) {
  const body = art.garment(shape, print).replace(/^<svg[^>]*>|<\/svg>$/g, '')
  await webp(`${shape}-${print}`, draw(svg('0 0 400 480', body), 720))
  names.push(`${shape}-${print}`)
  // The same piece on its hanger, for the rack.
  await webp(`hang-${shape}-${print}`, draw(svg('0 -60 400 540', art.cloth({ shape, photos: [] }, print).replace(/^<svg[^>]*>|<\/svg>$/g, '')), 640))
  names.push(`hang-${shape}-${print}`)
}
await webp('hanger', draw(svg('0 -60 400 160', `<path fill="none" stroke="${art.INK}" stroke-width="6" stroke-linecap="round" d="${art.HANGERS.shirt}"/>`), 640)); names.push('hanger')
for (const print of Object.keys(art.PRINTS)) { await webp(`print-${print}`, draw(svg('0 0 400 400', `<rect width="400" height="400" fill="url(#p-${print})"/>`), 800)); names.push(`print-${print}`) }
await webp('cassette', draw(art.CASSETTE.replace('<svg class', '<svg xmlns="http://www.w3.org/2000/svg" class'), 1200)); names.push('cassette')
await writeFile(here('src/lib/art-files.ts'), `// Made by scripts/art.mjs.\nexport const ART: Record<string, number> = {\n${names.map((n) => `  "${n}": require("../../assets/art/${n}.webp"),`).join('\n')}\n}\n`)

// The icon is one of the cassette's reels.
const reel = (s, ink = art.INK) => `<g transform="translate(512 512) scale(${s})"><circle r="50" fill="${art.WHITE}" stroke="${ink}" stroke-width="3"/>${art.petals(12, 38, 8, 11, art.GOLD)}${art.petals(8, 23, 7, 11, art.PINK)}<circle r="15" fill="${ink}"/>${Array.from({ length: 6 }, (_, i) => `<path fill="${art.WHITE}" d="M-3-16h6v8h-6Z" transform="rotate(${i * 60})"/>`).join('')}</g>`
const plain = `<g transform="translate(512 512) scale(5.6)" fill="#fff">${Array.from({ length: 12 }, (_, i) => `<ellipse cy="-38" rx="7" ry="10" transform="rotate(${i * 30})"/>`).join('')}${Array.from({ length: 8 }, (_, i) => `<ellipse cy="-19" rx="5" ry="7" transform="rotate(${i * 45})"/>`).join('')}</g>`
const icon = (name, body, size = 1024) => writeFile(here(`assets/${name}.png`), draw(svg('0 0 1024 1024', body), size))
await icon('icon', `<rect width="1024" height="1024" fill="${art.PINK}"/>${reel(7.6)}`)
await icon('android-icon-foreground', reel(5.6))
await icon('android-icon-monochrome', plain)
await icon('splash-icon', reel(9), 600)
console.log(names.length, 'pictures')
