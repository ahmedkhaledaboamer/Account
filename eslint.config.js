import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

/**
 * Architecture guardrails (see README → Architecture):
 * 1. Features expose a public API via `features/<name>/index.ts` only.
 *    Cross-feature deep imports (`@/features/x/hooks/...`) are forbidden.
 * 2. Only a feature's `api/` layer may touch `@/mocks` — UI must go through
 *    TanStack Query hooks so the repository can be swapped for a real backend.
 * 3. `domain/` is pure TS: no React, no feature/UI imports.
 */
const featureDeepImport = {
  group: ['@/features/*/*'],
  message: 'استورد من الواجهة العامة للميزة فقط: @/features/<name> (index.ts).',
}
const mocksImport = {
  group: ['@/mocks', '@/mocks/*'],
  message: 'فقط طبقة api/ داخل الميزة يمكنها استخدام mocks. استخدم hooks الخاصة بـ TanStack Query.',
}

/**
 * Bilingual UI guardrail: Arabic text in code must come with its English pair, via
 * t('عربي', 'English') / L(…, …) / msg(…, …) / plural({…}, {…}) (see src/lib/i18n.ts).
 * Seed data, tests and Arabic-only grammar helpers are exempt.
 */
const ARABIC = /[\u0600-\u06FF]/
const BILINGUAL_CALLS = new Set(['t', 'L', 'msg', 'plural'])
const noRawArabic = {
  meta: {
    type: 'problem',
    docs: { description: 'Require an English translation next to Arabic UI text' },
    messages: {
      raw: "Arabic text needs an English pair: t('…', '…'), L('…', '…'), msg('…', '…') or plural(…, …).",
    },
    schema: [],
  },
  create(context) {
    /** True when `node` sits inside the Arabic (first) argument of a bilingual call. */
    function isPaired(node) {
      let child = node
      for (let parent = node.parent; parent; child = parent, parent = parent.parent) {
        if (
          parent.type === 'CallExpression' &&
          parent.callee.type === 'Identifier' &&
          BILINGUAL_CALLS.has(parent.callee.name)
        ) {
          return parent.arguments[0] === child && parent.arguments.length >= 2
        }
      }
      return false
    }
    const check = (node, text) => {
      if (ARABIC.test(text) && !isPaired(node)) context.report({ node, messageId: 'raw' })
    }
    return {
      Literal(node) {
        if (typeof node.value === 'string' && !node.regex) check(node, node.value)
      },
      TemplateLiteral(node) {
        check(node, node.quasis.map((q) => q.value.raw).join(''))
      },
      JSXText(node) {
        check(node, node.value)
      },
    }
  },
}
const localPlugin = { rules: { 'no-raw-arabic': noRawArabic } }

export default tseslint.config(
  { ignores: ['dist', 'src/app/routeTree.gen.ts'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.strict, ...tseslint.configs.stylistic],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      local: localPlugin,
    },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-restricted-imports': ['error', { patterns: [featureDeepImport, mocksImport] }],
      'local/no-raw-arabic': 'error',
    },
  },
  // Data and tests may contain Arabic as-is; tafqeet is Arabic grammar by definition.
  {
    files: [
      'src/mocks/seed/**',
      '**/*.test.{ts,tsx}',
      'src/lib/tafqeet.ts',
      'src/domain/accounting/test-fixtures.ts',
    ],
    rules: { 'local/no-raw-arabic': 'off' },
  },
  // Feature api/ layers may use mocks (they implement the repository).
  {
    files: ['src/features/*/api/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [featureDeepImport] }] },
  },
  // Mocks themselves can import each other.
  {
    files: ['src/mocks/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [featureDeepImport] }] },
  },
  // Pure domain layer.
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', '@tanstack/*'],
              message: 'domain/ يجب أن يبقى TypeScript خالص.',
            },
            {
              group: ['@/features/*', '@/components/*', '@/app/*', '@/mocks/*'],
              message: 'domain/ لا يعتمد على طبقات الواجهة.',
            },
          ],
        },
      ],
    },
  },
  // Route files and shadcn primitives export non-components by design.
  {
    files: ['src/routes/**/*.tsx', 'src/components/ui/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['eslint.config.js', 'vite.config.ts'],
    languageOptions: { globals: globals.node },
  },
  prettier,
)
