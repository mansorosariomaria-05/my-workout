import { defineConfig } from 'vitest/config'

// Pruebas de lógica pura (utils) y de componentes renderizados a HTML: entorno Node, sin los plugins de la app
// (PWA, React). `jsx: 'automatic'` permite importar los .jsx sin el plugin de React.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  test: { environment: 'node', include: ['src/**/*.test.js'] },
})
