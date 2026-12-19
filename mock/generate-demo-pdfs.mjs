import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.join(__dirname, 'demo-files')

function escapePdfText(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function makePdf(title, lines) {
  const ops = ['BT', '/F1 16 Tf', '50 780 Td', `(${escapePdfText(title)}) Tj`, '0 -28 Td', '/F1 11 Tf']
  lines.forEach((line, i) => {
    if (i > 0) ops.push('0 -18 Td')
    ops.push(`(${escapePdfText(line)}) Tj`)
  })
  ops.push('ET')
  const content = ops.join('\n')

  const objects = [
    '1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n',
    '2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n',
    '3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>endobj\n',
    `4 0 obj<< /Length ${Buffer.byteLength(content, 'utf8')} >>stream\n${content}\nendstream\nendobj\n`,
    '5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj\n',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'))
    pdf += obj
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8')
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `${xref}trailer<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`
  return Buffer.from(pdf, 'utf8')
}

const files = [
  ['2026.10天燃气费（食堂）.pdf', 'Natural Gas - Canteen', ['Indicator: n_gas_volume', 'Value: 11897 m3', 'Demo evidence PDF']],
  ['10月用电量-金海园.pdf', 'Electricity - Jinhaiyuan', ['Indicator: cn2electricity', 'Value: 27035 KWh', 'Demo evidence PDF']],
  ['2026.10上海厂电费.pdf', 'Electricity - Shanghai Plant', ['Indicator: cn2electricity', 'Value: 6013770 KWh', 'Demo evidence PDF']],
  ['2026.10天然气费（能源中心1）.pdf', 'Natural Gas - Energy Center 1', ['Indicator: n_gas_volume', 'Value: 15500 m3', 'Demo evidence PDF']],
  ['10月用电量-5G.pdf', 'Electricity - 5G', ['Indicator: cn2electricity', 'Value: 49613.15 KWh', 'Demo evidence PDF']],
  ['2026.10天然气费（能源中心2）.pdf', 'Natural Gas - Energy Center 2', ['Indicator: n_gas_volume', 'Value: 3877 m3', 'Demo evidence PDF']],
]

fs.mkdirSync(outDir, { recursive: true })
for (const [name, title, lines] of files) {
  const out = path.join(outDir, name)
  fs.writeFileSync(out, makePdf(title, lines))
  console.log('wrote', name, fs.statSync(out).size, 'bytes')
}
