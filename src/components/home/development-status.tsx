export function DevelopmentStatus() {
  const statusItems = [
    {
      label: 'Next.js 15.4.4 + React 19',
      status: 'complete' as const,
    },
    {
      label: 'Tailwind v4 + Base Branding',
      status: 'complete' as const,
    },
    {
      label: 'Theme System (Light/Dark/System)',
      status: 'complete' as const,
    },
    {
      label: 'Server-First Architecture',
      status: 'complete' as const,
    },
    {
      label: 'Client-Side Auth State',
      status: 'complete' as const,
    },
    {
      label: 'Base Wallet Integration',
      status: 'complete' as const,
    },
    {
      label: 'Database Connection',
      status: 'pending' as const,
    },
    {
      label: 'AI App Generation (v0)',
      status: 'pending' as const,
    },
  ]

  const getStatusIcon = (status: 'complete' | 'in-progress' | 'pending') => {
    switch (status) {
      case 'complete':
        return <span className="text-green-500">✅</span>
      case 'in-progress':
        return <span className="text-yellow-500">⚠️</span>
      case 'pending':
        return <span className="text-gray-400">⏳</span>
    }
  }

  const getStatusText = (status: 'complete' | 'in-progress' | 'pending') => {
    switch (status) {
      case 'complete':
        return 'Complete'
      case 'in-progress':
        return 'In Progress'
      case 'pending':
        return 'Pending'
    }
  }

  return (
    <section className="container-full py-16 lg:py-24">
      <div className="max-w-4xl mx-auto">
        <div className="p-8 bg-muted rounded-xl">
          <h2 className="text-2xl font-bold mb-6 text-center">Development Status</h2>
          
          <div className="mb-6 p-4 bg-card border border-border rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">Auth Architecture:</p>
            <div className="space-y-1 text-sm">
              <p className="text-green-600">✅ Root layout: No auth check (fast loading)</p>
              <p className="text-green-600">✅ Header: Client-side auth state</p>
              <p className="text-blue-600">🔧 (auth) group: Server auth for protected routes</p>
            </div>
          </div>
          
          <div className="space-y-4">
            {statusItems.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-foreground">{item.label}</span>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">
                    {getStatusText(item.status)}
                  </span>
                  {getStatusIcon(item.status)}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-border">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-2">
                Phase 1: Foundation Setup
              </p>
              <div className="w-full bg-secondary rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300" 
                  style={{ width: '90%' }}
                ></div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                90% Complete - Auth architecture optimized!
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
