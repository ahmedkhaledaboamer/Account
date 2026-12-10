// Lists Arabic UI strings that are not yet bilingual (same rule as local/no-raw-arabic).
// Usage: node scripts/i18n/extract.mjs [outFile]
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const ROOT = 'src'
const AR = /[\u0600-\u06FF]/
const BILINGUAL = new Set(['t', 'L', 'msg', 'plural'])
const EXEMPT = [
  /[\\/]mocks[\\/]seed[\\/]/,
  /\.test\.tsx?$/,
  /[\\/]lib[\\/]tafqeet\.ts$/,
  /test-fixtures\.ts$/,
  /routeTree\.gen\.ts$/,
]

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(e.name) && !EXEMPT.some((r) => r.test(p))) out.push(p)
  }
  return out
}

function isPaired(node) {
  let child = node
  for (let parent = node.parent; parent; child = parent, parent = parent.parent) {
    if (
      ts.isCallExpression(parent) &&
      ts.isIdentifier(parent.expression) &&
      BILINGUAL.has(parent.expression.text)
    )
      return parent.arguments[0] === child && parent.arguments.length >= 2
  }
  return false
}

function inFunction(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isFunctionLike(p)) return true
  }
  return false
}

/** Call context: the nearest call this literal is an argument of (callee text), if any. */
function callContext(node, sf) {
  const p = node.parent
  if (p && (ts.isCallExpression(p) || ts.isNewExpression(p)) && p.arguments?.includes(node)) {
    const callee = p.expression.getText(sf)
    return {
      callee: callee.length > 60 ? callee.slice(-60) : callee,
      argIndex: p.arguments.indexOf(node),
    }
  }
  if (p && ts.isPropertyAssignment(p) && p.initializer === node)
    return { property: p.name.getText(sf) }
  return null
}

/** Regions disabled for the lint rule via comments. */
function disabledRanges(text) {
  const ranges = []
  const block =
    /\/\*\s*eslint-disable local\/no-raw-arabic[^*]*\*\/([\s\S]*?)\/\*\s*eslint-enable local\/no-raw-arabic\s*\*\//g
  for (let m; (m = block.exec(text));) ranges.push([m.index, m.index + m[0].length])
  const lines = text.split('\n')
  let pos = 0
  lines.forEach((line, i) => {
    const next = pos + line.length + 1
    if (line.includes('eslint-disable-line local/no-raw-arabic')) ranges.push([pos, next])
    if (line.includes('eslint-disable-next-line local/no-raw-arabic'))
      ranges.push([next, next + (lines[i + 1]?.length ?? 0) + 1])
    pos = next
  })
  return ranges
}

const jsxKey = (v) => v.trim().replace(/\s*\n\s*/g, ' ')

const items = []
for (const file of walk(ROOT)) {
  const text = fs.readFileSync(file, 'utf8')
  const sf = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const disabled = disabledRanges(text)
  const visit = (node) => {
    let kind = null
    let value = null
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      kind = ts.isJsxAttribute(node.parent)
        ? 'jsxattr'
        : ts.isNoSubstitutionTemplateLiteral(node)
          ? 'string'
          : 'string'
      value = node.text
    } else if (
      ts.isTemplateExpression(node) &&
      // Only the template's own text counts: Arabic inside ${t('…', '…')} is already bilingual.
      AR.test(node.head.text + node.templateSpans.map((span) => span.literal.text).join(''))
    ) {
      kind = 'template'
      value = node.getText(sf).slice(1, -1) // raw, with ${...}
    } else if (ts.isJsxText(node)) {
      kind = 'jsxtext'
      value = node.text
    }
    if (
      kind &&
      AR.test(value) &&
      !isPaired(node) &&
      !disabled.some(([a, b]) => node.getStart(sf) >= a && node.getStart(sf) < b)
    ) {
      const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf))
      items.push({
        file: file.replace(/\\/g, '/'),
        line: line + 1,
        start: node.getStart(sf),
        end: node.getEnd(),
        kind,
        scope: inFunction(node) ? 'fn' : 'module',
        ctx: callContext(node, sf),
        text: kind === 'jsxtext' ? jsxKey(value) : value,
      })
      if (kind === 'template') return // don't descend into template spans separately
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
}

const out = process.argv[2]
if (out) fs.writeFileSync(out, JSON.stringify(items, null, 1))
const unique = new Set(items.map((i) => i.text))
const by = (k) => items.reduce((m, i) => ((m[i[k]] = (m[i[k]] || 0) + 1), m), {})
console.log('occurrences', items.length, 'unique', unique.size)
console.log('kind', by('kind'))
console.log('scope', by('scope'))
const ctxCallees = items
  .filter((i) => i.ctx?.callee)
  .reduce(
    (m, i) => ((m[i.ctx.callee.split('.').pop()] = (m[i.ctx.callee.split('.').pop()] || 0) + 1), m),
    {},
  )
console.log(
  'callees',
  Object.entries(ctxCallees)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25),
)
