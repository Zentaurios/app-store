import Image from 'next/image'
import { ClientNavbarAuth } from './client-navbar-auth'

// ✅ Server Component - clean separation
export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container-full py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <Image
              src="/logo/Base_Symbol_Blue.svg"
              alt="Base"
              width={32}
              height={32}
              className="h-8 w-8"
            />
            <span className="text-xl font-bold text-foreground">App Store</span>
          </div>

          {/* Navigation Links - Always visible */}
          <div className="hidden md:flex items-center space-x-6">
            <a 
              href="/marketplace" 
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Marketplace
            </a>
            <a 
              href="/create" 
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Create
            </a>
            <a 
              href="/docs" 
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Docs
            </a>
            <a 
              href="/dashboard/security" 
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              Security
            </a>
          </div>

          {/* Client-side auth component - isolated */}
          <ClientNavbarAuth />
        </div>
      </div>
    </nav>
  )
}