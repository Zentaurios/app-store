import Image from 'next/image'
import Link from 'next/link'

export function Hero() {
  return (
    <div className="container-full py-16 lg:py-24">
      <div className="text-center max-w-4xl mx-auto">
        {/* Base Logo */}
        <Image
          src="/logo/Base_Wordmark_Blue.svg"
          alt="Base"
          width={160}
          height={44}
          priority
          className="h-10 w-auto mx-auto mb-12"
        />

        {/* Title */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6">
          App Store
        </h1>

        {/* Description */}
        <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
          Discover and purchase AI-generated mini applications on Base. 
          Each app is an NFT that grants you permanent access.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link 
            href="/marketplace"
            className="bg-primary text-primary-foreground px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
          >
            Browse Apps
          </Link>
          <Link 
            href="/dashboard/create"
            className="border border-border text-foreground px-6 py-3 rounded-lg font-semibold hover:bg-accent transition-colors"
          >
            Create App
          </Link>
        </div>
      </div>
    </div>
  )
}
