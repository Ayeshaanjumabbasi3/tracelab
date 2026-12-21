import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const read = (name) => readFileSync('portable/' + name)
let html = read('index.html').toString()
const files = readdirSync('portable/assets')
const asset = (ext) =>
  read(
    'assets/' + files.find((f) => f.startsWith('index-') && f.endsWith(ext)),
  ).toString()
const icon = 'data:image/svg+xml;base64,' + read('mark.svg').toString('base64')
let js = asset('.js').replaceAll('/mark.svg', icon)
for (const file of files.filter((f) => !f.startsWith('index-'))) {
  const path = 'assets/' + file
  const kind = file.endsWith('.gz')
    ? 'application/octet-stream'
    : 'text/javascript'
  const blob =
    file.endsWith('.gz') || file.includes('tesseract-core')
      ? JSON.stringify(
          'data:' + kind + ';base64,' + read(path).toString('base64'),
        )
      : 'URL.createObjectURL(new Blob([Uint8Array.from(atob("' +
        read(path).toString('base64') +
        '"), c=>c.charCodeAt(0))],{type:"' +
        kind +
        '"}))'
  const marker = '"/' + path + '"'
  if (!js.includes(marker)) throw new Error('Missing reference to ' + file)
  js = js.replaceAll(marker, () => blob)
}
html = html
  .replaceAll('/mark.svg', icon)
  .replace(
    /<link rel="stylesheet"[^>]*>/,
    () => '<style>' + asset('.css') + '</style>',
  )
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () =>
      '<script type="module">' +
      js.replaceAll(/<\/script/gi, String.raw`<\/script`) +
      '</script>',
  )
writeFileSync('portable/TraceLab-Day14.html', html)
