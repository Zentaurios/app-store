'use client'

import { usePathname } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft, Construction } from 'lucide-react'

export default function ComingSoonPage() {
  const pathname = usePathname()
  const pageName = pathname.split('/').pop()?.replace('-', ' ') || 'page'
  
  return (
    <div className="p-6 min-h-screen flex items-center justify-center">
      <Card className="p-12 text-center max-w-md">
        <div className="mb-6">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Construction className="h-8 w-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold mb-2 capitalize">
            {pageName} Coming Soon
          </h1>
          <p className="text-muted-foreground">
            This section is currently under development. Check back soon for updates!
          </p>
        </div>
        
        <Button asChild>
          <Link href="/dashboard" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </Button>
      </Card>
    </div>
  )
}
