import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './vitest.setup.ts',
    include: ['**/*.{test,spec}.?(c|m)[jt]s?(x)'],
    exclude: ['tests/**', 'node_modules', 'dist', 'build', '.git'],
    coverage: {
      reporter: ['text', 'json', 'html'],
      include: ['lib/**', 'components/**', 'app/**', 'hooks/**', 'types/**'],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
  resolve: {
    alias: {
      '@': import.meta.dirname,
    },
  },
})
