import { defineConfig, devices } from '@playwright/test';

/** The production build in real browsers, with an empty database and a stand-in for the AI. */
export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	// The embedded database shares one connection, and mixes up queries that arrive together.
	workers: 1,
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
	use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
	projects: [
		{ name: 'desktop', use: devices['Desktop Chrome'] },
		{ name: 'phone', use: devices['Pixel 7'] }
	],
	webServer: [
		{ command: 'node e2e/gateway.ts', url: 'http://localhost:4174' },
		{
			// Up to 10 connections, because that's what pg's pool opens.
			command:
				'npm run build && pglite-server --db=memory:// --port=5435 --max-connections=10 --include-database-url --run "drizzle-kit migrate && vite preview --port 4173 --strictPort"',
			url: 'http://localhost:4173',
			// Includes the build, which is slow on GitHub's runners.
			timeout: 180_000,
			env: {
				VISITOR_SECRET: 'e2e',
				AI_GATEWAY_API_KEY: 'e2e',
				AI_GATEWAY_BASE_URL: 'http://localhost:4174'
			}
		}
	]
});
