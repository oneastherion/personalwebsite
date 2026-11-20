// A development build of the home page (React dev warnings, no minification), for hydration debugging.
// Usage: node scripts/devbuild.mjs <outDir>
import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const out = path.resolve(process.argv[2] || '/tmp/devdist')
await build({ root, logLevel: 'warn', mode: 'development', define: { 'process.env.NODE_ENV': '"development"' }, build: { outDir: out, emptyOutDir: true, minify: false } })
// the server bundle lives in the project so it can resolve node_modules (dist-ssr is ignored and rebuilt by prerender)
await build({ root, logLevel: 'warn', mode: 'development', build: { ssr: 'src/entry-server.jsx', outDir: path.join(root, 'dist-ssr'), emptyOutDir: true } })
const { render } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href)
const html = readFileSync(path.join(out, 'index.html'), 'utf8').replace('<!--head-outlet-->', '<title>dev</title>').replace('<!--page-outlet-->', 'home').replace('<!--ssr-outlet-->', render('home'))
writeFileSync(path.join(out, 'index.html'), html)
console.log('dev build at', out)
