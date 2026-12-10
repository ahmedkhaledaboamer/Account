// Rewrites Arabic UI strings into bilingual calls using translation dictionaries.
// Usage: node scripts/i18n/apply.mjs dict1.json [dict2.json ...] [--dry]
//   jsx text / attributes / strings inside functions → t('ar', 'en')
//   module-level strings, issue(code, …), new NotFoundError(…), domain/ → L('ar', 'en')
//   Zod method arguments (.min/.max/.regex/.refine…) → msg('ar', 'en')
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const args = process.argv.slice(2)
const dry = args.includes('--dry')
const dict = {}
for (const f of args.filter((a) => !a.startsWith('--')))
  Object.assign(dict, JSON.parse(fs.readFileSync(f, 'utf8')))

const AR = /[؀-ۿ]/
const BILINGUAL = new Set(['t', 'L', 'msg', 'plural'])
const EXEMPT = [
  /[\\/]mocks[\\/]seed[\\/]/,
  /\.test\.tsx?$/,
  /[\\/]lib[\\/]tafqeet\.ts$/,
  /test-fixtures\.ts$/,
  /routeTree\.gen\.ts$/,
]
const ZOD_METHODS = new Set([
  'min',
  'max',
  'regex',
  'refine',
  'positive',
  'length',
  'email',
  'nonempty',
  'gte',
  'lte',
  'int',
  'nonnegative',
  'startsWith',
  'url',
  'gt',
  'lt',
  'multipleOf',
  'custom',
])

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (/\.(ts|tsx)$/.test(e.name) && !EXEMPT.some((r) => r.test(p))) out.push(p)
  }
  return out
}
const isPaired = (node) => {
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
const inFunction = (node) => {
  for (let p = node.parent; p; p = p.parent) if (ts.isFunctionLike(p)) return true
  return false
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
const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`
const bq = (s) => '`' + s.replace(/`/g, '\\`') + '`'

let changedFiles = 0,
  rewritten = 0
const missing = new Map()
const shadowWarnings = []
for (const file of walk('src')) {
  const text = fs.readFileSync(file, 'utf8')
  if (!AR.test(text)) continue
  const isDomain = /[\\/]src[\\/]domain[\\/]|^src[\\/]domain[\\/]/.test(file)
  const sf = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const disabled = disabledRanges(text)
  const edits = []
  const used = new Set()
  const visit = (node) => {
    let kind = null,
      value = null
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      kind = ts.isJsxAttribute(node.parent) ? 'jsxattr' : 'string'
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
    if (kind && AR.test(value) && !isPaired(node)) {
      const start = node.getStart(sf),
        end = node.getEnd()
      if (disabled.some(([a, b]) => start >= a && start < b)) return
      const key = kind === 'jsxtext' ? value.trim().replace(/\s*\n\s*/g, ' ') : value
      const en = dict[`${path.basename(file)}|${key}`] ?? dict[key]
      if (en === undefined) {
        missing.set(key, `${file}:${sf.getLineAndCharacterOfPosition(start).line + 1}`)
        if (kind === 'template') return
      } else {
        // choose the helper
        let fn = 't'
        const p = node.parent
        const call =
          p && (ts.isCallExpression(p) || ts.isNewExpression(p)) && p.arguments?.includes(node)
            ? p
            : null
        const callee = call ? call.expression.getText(sf) : ''
        const last = callee.split('.').pop()
        if (isDomain) fn = 'L'
        else if (call && last === 'issue' && call.arguments.indexOf(node) === 1) fn = 'L'
        else if (call && ts.isNewExpression(call) && /NotFoundError$/.test(callee)) fn = 'L'
        else if (call && ZOD_METHODS.has(last) && ts.isPropertyAccessExpression(call.expression))
          fn = 'msg'
        else if (!inFunction(node)) fn = 'L'
        used.add(fn)
        let rep
        if (kind === 'jsxtext') {
          const lead = value.match(/^\s*/)[0],
            trail = value.match(/\s*$/)[0]
          rep = `${lead}{${fn}(${q(key)}, ${q(en)})}${trail}`
        } else if (kind === 'jsxattr') {
          rep = `{${fn}(${q(value)}, ${q(en)})}`
        } else if (kind === 'template') {
          rep = `${fn}(${bq(value)}, ${bq(en)})`
        } else {
          rep = `${fn}(${q(value)}, ${q(en)})`
        }
        edits.push({ start: kind === 'jsxtext' ? node.pos : start, end, rep })
        rewritten++
        if (kind === 'template') return
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  if (!edits.length) continue
  edits.sort((a, b) => b.start - a.start)
  let out = text
  for (const e of edits) out = out.slice(0, e.start) + e.rep + out.slice(e.end)
  // imports
  const names = [...used].sort()
  const modulePath = isDomain ? '@/lib/i18n-text' : '@/lib/i18n'
  const importRe = new RegExp(
    `import \\{([^}]*)\\} from '${modulePath.replace(/[/@-]/g, (c) => '\\' + c)}'`,
  )
  const m = out.match(importRe)
  if (m) {
    const existing = m[1]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const merged = [...new Set([...existing, ...names])].sort((a, b) =>
      a.replace(/^type /, '').localeCompare(b.replace(/^type /, '')),
    )
    out = out.replace(importRe, `import { ${merged.join(', ')} } from '${modulePath}'`)
  } else {
    const importLines = [...out.matchAll(/^import [\s\S]*?from '[^']+'\n/gm)]
    const at = importLines.length ? importLines.at(-1).index + importLines.at(-1)[0].length : 0
    out = out.slice(0, at) + `import { ${names.join(', ')} } from '${modulePath}'\n` + out.slice(at)
  }
  if (names.includes('t') && /(\(|,\s*)t(\s*[,)=:])|\bconst t\b|\blet t\b|\(t\)\s*=>/.test(text))
    shadowWarnings.push(file)
  if (!dry) fs.writeFileSync(file, out)
  changedFiles++
}
console.log(`${dry ? '[dry] ' : ''}rewrote ${rewritten} strings in ${changedFiles} files`)
if (missing.size) {
  console.log(`missing translations: ${missing.size}`)
  for (const [k, w] of [...missing].slice(0, 40)) console.log('  ', JSON.stringify(k), '@', w)
}
if (shadowWarnings.length) console.log('possible t shadowing:', shadowWarnings)
