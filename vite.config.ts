import { defineConfig } from 'vite'

// The single-file edition embeds the same lazy tools and local worker assets.
export default defineConfig(({ mode }) =>
  mode === 'portable'
    ? {
        build: {
          outDir: 'portable',
          rollupOptions: { output: { inlineDynamicImports: true } },
        },
      }
    : {},
)
