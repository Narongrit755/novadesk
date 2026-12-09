import path from 'node:path'

import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Standalone output for a small container image (apps/web/Containerfile). The tracing root is the
  // monorepo root, so the server lands at .next/standalone/apps/web/server.js.
  output: 'standalone',
  outputFileTracingRoot: path.join(import.meta.dirname, '../../'),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
