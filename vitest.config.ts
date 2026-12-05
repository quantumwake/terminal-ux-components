import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'jsdom',
        setupFiles: ['./vitest.setup.ts'],
        // `npm run coverage`. CI publishes the line total as the README badge
        // (.github/workflows/ci.yml, job "coverage").
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json-summary'],
            include: ['src/**'],
            exclude: ['src/**/*.test.{ts,tsx}', 'src/**/*.d.ts', 'src/index.ts', 'examples/**'],
        },
    },
});
