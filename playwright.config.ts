import { defineConfig, devices } from '@playwright/test';

/**
 * Both apps expose the same markup and accessible names, so a single spec
 * suite runs against each of them via two projects with different baseURLs.
 * The servers preview the production build: E2E exercises the real artifact,
 * not the dev server.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'vanilla',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4173' },
    },
    {
      name: 'react',
      use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4174' },
    },
  ],
  webServer: [
    {
      command: 'npm run build --workspace apps/vanilla && npm run preview --workspace apps/vanilla',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'npm run build --workspace apps/react && npm run preview --workspace apps/react',
      url: 'http://localhost:4174',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
