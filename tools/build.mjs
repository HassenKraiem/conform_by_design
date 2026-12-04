// Assembles src/pages/*.html into public/*.html with the shared layout (header, footer, scripts).
// No dependencies: runs on Vercel as the build command and locally with `npm run build`.
import fs from 'node:fs'
import path from 'node:path'

const root = path.dirname(path.dirname(new URL(import.meta.url).pathname))
const SITE = 'https://conforme-by-design.vercel.app'
const layout = fs.readFileSync(path.join(root, 'src/layout.html'), 'utf8')
const pagesDir = path.join(root, 'src/pages')

for (const file of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'))) {
  const raw = fs.readFileSync(path.join(pagesDir, file), 'utf8')
  const meta = {}
  const body = raw.replace(/^<!--([\s\S]*?)-->\s*/, (_, block) => {
    for (const line of block.split('\n')) {
      const m = line.match(/^\s*(\w+):\s*(.*)$/)
      if (m) meta[m[1]] = m[2].trim()
    }
    return ''
  })
  const name = file.replace(/\.html$/, '')
  const urlPath = name === 'index' ? '/' : `/${name}`
  const scripts = (meta.scripts ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => `<script src="/js/${s}" defer></script>`)
    .join('\n    ')
  const html = layout
    .replaceAll('{{title}}', meta.title ?? 'Conforme by Design')
    .replaceAll('{{description}}', meta.description ?? '')
    .replaceAll('{{url_enc}}', encodeURIComponent(SITE + urlPath))
    .replaceAll('{{text_enc}}', encodeURIComponent(meta.share ?? 'Un site qui respecte ta vie privée (et qui te fait rire)'))
    .replaceAll('{{url}}', SITE + urlPath)
    .replaceAll('{{page}}', name)
    .replace('{{scripts}}', scripts)
    .replace('{{content}}', body.trim())
    .replaceAll('{{SITE}}', SITE)
  fs.writeFileSync(path.join(root, 'public', `${name}.html`), html)
  console.log(`built ${urlPath}`)
}
