import * as esbuild from 'esbuild'
import { createServer } from 'http'
import { readFileSync, existsSync } from 'fs'
import { join, extname, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PORT = 5173

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
}

async function startDev() {
  const ctx = await esbuild.context({
    entryPoints: [join(__dirname, 'src/main.jsx')],
    bundle: true,
    outdir: join(__dirname, 'dist'),
    loader: { '.jsx': 'jsx' },
    define: { 'process.env.NODE_ENV': '"development"' },
    jsx: 'automatic',
    jsxImportSource: 'react',
    sourcemap: 'inline',
  })

  await ctx.watch()
  console.log('[esbuild] watching...')

  const server = createServer((req, res) => {
    let url = req.url === '/' ? '/index.html' : req.url
    let filePath = join(__dirname, url.startsWith('/dist/') ? '.' : 'dist', url)

    if (!existsSync(filePath)) {
      filePath = join(__dirname, 'dist/index.html')
    }

    try {
      const content = readFileSync(filePath)
      const ext = extname(filePath)
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' })
      res.end(content)
    } catch {
      res.writeHead(404)
      res.end('Not found')
    }
  })

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Dev server: http://localhost:${PORT}`)
  })
}

startDev()
