import type { NextConfig } from 'next'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/lib/i18n.ts')

const nextConfig = async (phase: string, { defaultConfig }: { defaultConfig: NextConfig }) => {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
  const baseConfig: NextConfig = {
    ...defaultConfig,
    ...(basePath ? { basePath } : {}),
    // Allow Tailscale IP and localhost in dev (hostnames/origins that can access the dev server)
    allowedDevOrigins: ['localhost', '127.0.0.1', '100.103.149.75'],
    experimental: {
      serverActions: {
        bodySizeLimit: '10mb'
      }
    },
    images: {
      localPatterns: [{ pathname: '/api/**' }, { pathname: '/images/**' }]
    },
    webpack: (config, { isServer }) => {
      // Handle node: protocol for epub library
      if (!isServer) {
        config.resolve.fallback = {
          ...config.resolve.fallback,
          fs: false,
          path: false,
          crypto: false
        }
      }
      
      // Handle epub.js node:fs/promises imports
      config.resolve.alias = {
        ...config.resolve.alias,
        'node:fs/promises': false
      }
      
      return config
    }
  }
  return withNextIntl(baseConfig)
}

export default nextConfig
