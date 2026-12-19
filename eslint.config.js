import js from '@eslint/js'
import globals from 'globals'
import i18next from 'eslint-plugin-i18next'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-electron', 'supabase/.temp/**']),
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['electron/**', 'e2e/**', 'playwright.config.ts'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // Every text the app shows comes from the catalog (src/i18n/locales): a
    // literal in JSX — as text or in an attribute a person reads — is an
    // error. The vendored primitives and the catalog itself are not checked.
    files: ['src/**/*.tsx'],
    ignores: ['src/components/ui/**'],
    plugins: { i18next },
    rules: {
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-only',
          'jsx-attributes': { include: ['alt', 'title', 'placeholder', 'label', 'description', '^aria-(label|description|placeholder|valuetext)$'] },
          // Not texts: the shop's name, a column or field name handed to a
          // form helper, the value a glossary word is looked up by,
          // and what has no letter in it (a dash for "nothing", "…", "×").
          words: { exclude: [/^[^\p{L}]*$/u, '[A-Z_-]+', 'Print And More', '[a-z]+(_[a-z]+)+', '#[0-9A-F]{6}'] },
          callees: { include: [], exclude: ['t', 'glossaryLabel', 'glossaryOptions', '.*\\.has'] },
        },
      ],
    },
  },
  {
    files: ['electron/**/*.ts', 'e2e/**/*.ts', 'playwright.config.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      // Same exemption tsc grants: a Playwright fixture requested for its
      // side effect alone is bound as `_name`.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
])
