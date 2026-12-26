import path from 'path';
import { defineConfig } from 'cypress';
import { registerTasks } from './cypress/support/tasks';
import baseViteConfig from './vite.config';

const useFirebasePath = path.resolve(import.meta.dirname, 'src/composables/useFirebase');
const useAuthPath = path.resolve(import.meta.dirname, 'src/composables/useAuth');
const componentMocksPath = path.resolve(import.meta.dirname, 'cypress/support/componentMocks.ts');

function cypressComponentMocksPlugin() {
  return {
    name: 'cypress-component-mocks',
    enforce: 'pre' as const,
    resolveId(source: string, importer?: string) {
      const clean = source.split('?')[0];
      if (clean === '@/composables/useFirebase' || clean === '@/composables/useAuth') {
        return componentMocksPath;
      }
      if (importer) {
        const resolved = path.resolve(path.dirname(importer), clean).replace(/\.ts$/, '');
        if (resolved === useFirebasePath || resolved === useAuthPath) {
          return componentMocksPath;
        }
      }
      return null;
    },
  };
}

export default defineConfig({
  expose: {
    PROJECT_ID: 'demo-my-app',
    AUTH_URL: 'http://127.0.0.1:9099',
    USER_EMAIL: 'e2e@example.com'
  },
  env: {
    USER_PASSWORD: 'Passw0rd!123'
  },
  video: false,
  retries: { runMode: 2, openMode: 0 },
  e2e: {
    baseUrl: 'http://localhost:5173',
    supportFile: 'cypress/support/e2e.ts',
    specPattern: 'cypress/e2e/**/*.cy.{js,ts}',
    setupNodeEvents(on, config) {
      registerTasks(on, config.expose.PROJECT_ID)
      return config
    },
  },
  component: {
    devServer: {
      framework: 'vue',
      bundler: 'vite',
      viteConfig: {
        ...baseViteConfig,
        plugins: [
          cypressComponentMocksPlugin(),
          ...(baseViteConfig.plugins || []),
        ],
      },
    },
    supportFile: 'cypress/support/component.ts',
    indexHtmlFile: 'cypress/support/component-index.html',
    specPattern: 'cypress/components/**/*.cy.ts',
  },
});
