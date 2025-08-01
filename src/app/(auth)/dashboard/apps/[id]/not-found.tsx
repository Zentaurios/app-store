import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft, FileX } from 'lucide-react'

export default function AppNotFound() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-md mx-auto text-center space-y-6">
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
          <FileX className="w-8 h-8 text-muted-foreground" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold">App Not Found</h1>
          <p className="text-muted-foreground">
            The app you&#39;re looking for doesn&#39;t exist or you don&#39;t have permission to view it.
          </p>
        </div>

        <Button asChild>
          <Link href="/dashboard/apps" className="flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Apps
          </Link>
        </Button>
      </div>
    </div>
  )
}