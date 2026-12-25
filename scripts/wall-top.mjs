/*
 * Measures the colour of every wallpaper's top edge and writes src/lib/walltop.ts.
 * Run it after changing a wallpaper (tests/walltop.test.ts says when): npm run dev, then
 *   node scripts/wall-top.mjs            (needs Playwright with WebKit, which is not a dependency of the app)
 */
import { createRequire } from 'node:module'
import fs from 'node:fs'
const { webkit } = createRequire(process.env.PW ?? import.meta.url)('playwright')
const b = await webkit.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } })
await p.goto('http://localhost:5173/?demo&dev'); await p.waitForSelector('.screen')
const all = await p.evaluate(async () => { const { LOOKS } = await import('/src/lib/catalog.ts'), { wallSum } = await import('/src/lib/walltop.ts'); return Object.entries(LOOKS).filter(([, l]) => l.wall).map(([k, l]) => [k, l.wall, wallSum(l.wall)]) })
await p.setContent('<body style="margin:0"><div id="w" style="height:844px"></div>')
const q = await b.newPage()
const avg = async (wall) => {
  await p.evaluate((w) => { document.getElementById('w').style.background = w }, wall)
  const png = (await p.screenshot({ clip: { x: 0, y: 0, width: 390, height: 40 } })).toString('base64')
  return q.evaluate(async (u) => { const i = new Image(); i.src = 'data:image/png;base64,' + u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0)
    const d = x.getImageData(0, 0, i.width, i.height).data, s = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let j = 0; j < 3; j++) s[j] += d[k + j]
    return '#' + s.map((v) => Math.round(v / (d.length / 4)).toString(16).padStart(2, '0')).join('') }, png)
}
const rows = []
for (const [k, w, sum] of all) rows.push(`  '${k}': ['${await avg(w[0])}', '${await avg(w[1])}', '${sum}'],`)
const file = 'src/lib/walltop.ts', src = fs.readFileSync(file, 'utf8')
fs.writeFileSync(file, src.replace(/(WALL_TOP[^\n]*= \{\n)[\s\S]*?(\n?\}\n)/, (_, a, z) => a + rows.join('\n') + '\n' + z.trimStart()))
console.log(rows.length, 'wallpapers'); await b.close()
