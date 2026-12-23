import { defineConfig } from 'vitest/config'

// Kept apart from vite.config.ts: the tests need no PWA build.
export default defineConfig({ test: { include: ['tests/**/*.test.ts'], environment: 'jsdom', setupFiles: ['tests/setup.ts'] } })
