import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable external packages for better security (fixed deprecated config)
  serverExternalPackages: ['@supabase/supabase-js'],

  // Security headers configuration
  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: '/(.*)',
        headers: [
          // Content Security Policy - DISABLED (handled by middleware)
          // {
          //   key: 'Content-Security-Policy',
          //   value: [
          //     "default-src 'self'",
          //     "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live https://cdnjs.cloudflare.com https://cdn.coinbase.com",
          //     "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          //     "font-src 'self' https://fonts.gstatic.com",
          //     "img-src 'self' data: https: blob:",
          //     "media-src 'self' data:",
          //     "connect-src 'self' https: wss: http://127.0.0.1:* http://localhost:* https://*.supabase.co https://*.coinbase.com https://api.developer.coinbase.com https://eth.merkle.io https://*.base.org https://base-mainnet.g.alchemy.com https://mainnet.base.org https://rpc.ankr.com https://base.blockpi.network https://www.google-analytics.com https://vitals.vercel-insights.com https://*.metamask.io https://metamask-sdk.api.cx.metamask.io https://*.walletconnect.com https://*.walletconnect.org https://bridge.walletconnect.org https://relay.walletconnect.com https://*.infura.io https://cloudflare-eth.com",
          //     "frame-src 'self' https://v0.dev https://*.v0.dev https://vercel.app https://*.vercel.app https://*.coinbase.com https://coinbase.com https://*.metamask.io https://connect.trezor.io",
          //     "object-src 'none'",
          //     "base-uri 'self'",
          //     "form-action 'self'",
          //     "frame-ancestors 'none'",
          //     "upgrade-insecure-requests",
          //     "block-all-mixed-content"
          //   ].join('; ')
          // },
          // HTTP Strict Transport Security
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload'
          },
          // Prevent clickjacking (updated to allow our own iframes)
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          // Prevent MIME type sniffing
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          // Referrer Policy
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          // Permissions Policy (Feature Policy)
          {
            key: 'Permissions-Policy',
            value: [
              'accelerometer=()',
              'camera=()',
              'geolocation=()',
              'gyroscope=()',
              'magnetometer=()',
              'microphone=()',
              'payment=(self)',
              'usb=()',
              'interest-cohort=()'
            ].join(', ')
          },
          // Disable DNS prefetching
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'off'
          },
          // Prevent IE from executing downloads
          {
            key: 'X-Download-Options',
            value: 'noopen'
          },
          // Cross-domain policies
          {
            key: 'X-Permitted-Cross-Domain-Policies',
            value: 'none'
          },
          // Legacy XSS protection
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          // Security metadata
          {
            key: 'X-Security-Level',
            value: 'fortress'
          }
        ]
      },
      {
        // Additional headers for API routes
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, private'
          },
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow'
          }
        ]
      },
      {
        // Headers for static assets - Fixed regex pattern
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable'
          }
        ]
      },
      {
        // Headers for Next.js static files
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable'
          }
        ]
      }
    ]
  },

  // Redirect configuration for security
  async redirects() {
    return [
      {
        source: '/admin',
        destination: '/admin/dashboard',
        permanent: false
      }
    ]
  },

  // Environment variable validation
  env: {
    SECURITY_LEVEL: 'fortress'
  },

  // Webpack configuration for security
  webpack: (config, { dev, isServer }) => {
    // Production optimizations
    if (!dev) {
      config.optimization.minimize = true
    }

    // Security: Disable source maps in production
    if (!dev) {
      config.devtool = false
    }

    return config
  },

  // Output configuration
  output: 'standalone',

  // Image optimization security
  images: {
    domains: [
      'localhost',
      'images.unsplash.com',
      'avatars.githubusercontent.com',
      'v0.dev',
      'assets.v0.dev'
    ],
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;"
  },

  // Compress responses
  compress: true,

  // Enable trailing slash for consistency
  trailingSlash: false,

  // Disable X-Powered-By header
  poweredByHeader: false,

  // TypeScript configuration
  typescript: {
    ignoreBuildErrors: false
  },

  // ESLint configuration
  eslint: {
    ignoreDuringBuilds: false
  }
};

export default nextConfig;
