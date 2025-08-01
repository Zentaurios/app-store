import { Suspense } from 'react'
import type { Metadata } from 'next'
import { Hero } from '@/components/home/hero'
import { Features } from '@/components/home/features'
import { DevelopmentStatus } from '@/components/home/development-status'

// Page-specific metadata
export const metadata: Metadata = {
  title: 'Home',
  description: 'Build, discover, and deploy AI-generated mini applications on Base. Create the future of onchain apps with our comprehensive development platform.',
  openGraph: {
    title: 'Base App Store - Build Onchain with AI',
    description: 'Build, discover, and deploy AI-generated mini applications on Base.',
  },
  twitter: {
    title: 'Base App Store - Build Onchain with AI',
    description: 'Build, discover, and deploy AI-generated mini applications on Base.',
  },
}

// ✅ Fast Server Component - no auth checks
export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Main Content */}
      <main>
        <Hero />
        <Features />
        
        <Suspense fallback={
          <div className="container-full py-16">
            <div className="animate-pulse space-y-4">
              <div className="h-8 w-64 bg-muted rounded mx-auto mb-8"></div>
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <div className="h-4 w-48 bg-muted rounded"></div>
                    <div className="h-4 w-8 bg-muted rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        }>
          <DevelopmentStatus />
        </Suspense>
      </main>
    </div>
  )
}
