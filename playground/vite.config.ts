import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { mockData } from './mock-data.ts';

const root = fileURLToPath(new URL('.', import.meta.url));

/** Serves the fake team API with a little latency so loading states are real. */
function mockApi(): Plugin {
  return {
    name: 'stateflip-mock-api',
    configureServer(server) {
      server.middlewares.use('/api', (req, res) => {
        const key = (req.url ?? '/')
          .split('?')[0]!
          .replace(/^\//, '') as keyof typeof mockData;
        const body = mockData[key];
        setTimeout(
          () => {
            res.setHeader('Content-Type', 'application/json');
            if (body === undefined) {
              res.statusCode = 404;
              res.end(JSON.stringify({ error: 'Not found' }));
              return;
            }
            res.end(JSON.stringify(body));
          },
          300 + Math.random() * 400,
        );
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  root,
  plugins: [react(), mockApi()],
  resolve: {
    alias: [
      {
        find: /^stateflip$/,
        replacement: fileURLToPath(new URL('../src/index.ts', import.meta.url)),
      },
    ],
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify(
      mode === 'production' ? 'production' : 'development',
    ),
  },
  server: { open: true },
}));
