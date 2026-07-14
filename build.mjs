import * as esbuild from 'esbuild'
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

await esbuild.build({
  entryPoints: [join(__dirname, 'src/main.jsx')],
  bundle: true,
  outdir: join(__dirname, 'dist'),
  loader: { '.jsx': 'jsx' },
  define: { 'process.env.NODE_ENV': '"production"' },
  jsx: 'automatic',
  jsxImportSource: 'react',
})

let html = readFileSync(join(__dirname, 'index.html'), 'utf8')
html = html
  .replace('<script type="module" src="/src/main.jsx">', '<script src="main.js">')
  .replace('</title>', '</title>\n    <link rel="stylesheet" href="main.css" />')
  .replace('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />', '')
writeFileSync(join(__dirname, 'dist/index.html'), html)

writeFileSync(join(__dirname, 'dist/.nojekyll'), '')

console.log('Build complete → dist/')
