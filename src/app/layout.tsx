import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import '@coinbase/onchainkit/styles.css'
import Providers, { wagmiConfig } from '@/app/providers'
import { Toaster } from 'react-hot-toast'
import { Navbar } from '@/components/navigation/navbar'
import { CookieBanner } from '@/components/legal'
import { Suspense } from 'react'
import { headers } from 'next/headers'
import { cookieToInitialState } from 'wagmi'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  // Base URL for resolving relative URLs in metadata
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  
  // Primary metadata
  title: {
    default: 'Base App Store',
    template: '%s | Base App Store'
  },
  description: 'Discover, create, and deploy AI-generated mini applications on Base. Build the future of onchain apps with our comprehensive development platform.',
  
  // Enhanced keywords for Base ecosystem
  keywords: [
    'Base', 'blockchain', 'onchain apps', 'NFT', 'AI', 'marketplace', 
    'dApps', 'smart contracts', 'Ethereum L2', 'Base Network',
    'decentralized apps', 'mini apps', 'app store'
  ],
  
  authors: [{ name: 'Base App Store Team', url: 'https://base.org' }],
  creator: 'Base App Store',
  publisher: 'Base App Store',
  
  // App configuration
  applicationName: 'Base App Store',
  generator: 'Next.js',
  
  // Open Graph metadata
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'Base App Store',
    title: 'Base App Store - Build Onchain with AI',
    description: 'Discover, create, and deploy AI-generated mini applications on Base. Build the future of onchain apps.',
    images: [
      {
        url: '/og-image.svg',
        width: 1200,
        height: 630,
        alt: 'Base App Store - Build Onchain with AI',
      },
    ],
  },
  
  // Twitter/X metadata
  twitter: {
    card: 'summary_large_image',
    site: '@base',
    creator: '@base',
    title: 'Base App Store - Build Onchain with AI',
    description: 'Discover, create, and deploy AI-generated mini applications on Base.',
    images: {
      url: '/og-image.svg',
      alt: 'Base App Store - Build Onchain with AI',
    },
  },
  
  // SEO and robots
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  
  // Icons configuration
  icons: {
    icon: [
      { url: '/logo/Base_Symbol_Blue.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: '32x32' },
    ],
    apple: [
      { url: '/logo/Base_Symbol_Blue.svg', sizes: '180x180', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
  },
  
  // Manifest for PWA support
  manifest: '/manifest.json',
  
  // Additional metadata
  category: 'technology',
  classification: 'Blockchain Application Platform',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Extract cookie for wagmi state persistence
  const cookie = (await headers()).get('cookie')
  const initialState = cookieToInitialState(wagmiConfig, cookie)
  
  // ✅ No server auth check here - keeps page loads fast
  // Auth state is managed client-side in header and auth-required pages
  
  return (
    <html lang="en" suppressHydrationWarning>
      <body 
        className={`min-h-screen bg-background text-foreground antialiased ${inter.variable} font-sans`}
        suppressHydrationWarning
      >
        <Providers initialState={initialState}>
          {/* Global Navigation */}
          <Suspense fallback={<div className="h-16 bg-background border-b border-border" />}>
            <Navbar />
          </Suspense>
          
          {/* Page Content */}
          {children}
          
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: 'hsl(var(--card))',
                color: 'hsl(var(--card-foreground))',
                border: '1px solid hsl(var(--border))',
              },
            }}
          />
          
          {/* Cookie Consent Banner */}
          <CookieBanner />
        </Providers>
      </body>
    </html>
  )
}