import { defineConfig } from '@playwright/test';

const PORT = 4179;
const phone = (width, height) => ({ viewport: { width, height }, isMobile: true, hasTouch: true });

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.js',
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, browserName: 'chromium', trace: 'retain-on-failure' },
  projects: [
    { name: 'phone-390x844', use: phone(390, 844) },
    { name: 'phone-360x640', use: phone(360, 640) },
  ],
  webServer: { command: `npx vite --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: false },
});
