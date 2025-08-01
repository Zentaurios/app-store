'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { 
  LayoutDashboard, 
  Smartphone, 
  Rocket, 
  BarChart3, 
  Shield,
  Database,
  Wallet,
  Upload,
  Bell,
  CreditCard,
  Settings,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

const navigationItems = [
  {
    title: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
    exact: true
  },
  {
    title: 'My Apps',
    href: '/dashboard/apps',
    icon: Smartphone,
    badge: '3'
  },
  {
    title: 'Create',
    href: '/dashboard/create',
    icon: Plus,
    highlight: true
  },
  {
    title: 'Deploy',
    href: '/dashboard/deploy',
    icon: Upload
  },
  {
    title: 'Analytics',
    href: '/dashboard/analytics',
    icon: BarChart3
  },
  {
    title: 'Storage',
    href: '/dashboard/storage',
    icon: Database
  },
  {
    title: 'Wallets',
    href: '/dashboard/wallets',
    icon: Wallet
  },
  {
    title: 'Billing',
    href: '/dashboard/billing',
    icon: CreditCard
  },
  {
    title: 'Security',
    href: '/dashboard/security',
    icon: Shield
  },
  {
    title: 'Notifications',
    href: '/dashboard/notifications',
    icon: Bell,
    badge: '2'
  },
  {
    title: 'Settings',
    href: '/dashboard/settings',
    icon: Settings
  }
]

export function FloatingSidebar({ onCollapseChange }: { onCollapseChange?: (collapsed: boolean) => void }) {
  const [isCollapsed, setIsCollapsed] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const pathname = usePathname()

  const filteredItems = navigationItems.filter(item =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCollapseToggle = () => {
    const newCollapsed = !isCollapsed
    setIsCollapsed(newCollapsed)
    onCollapseChange?.(newCollapsed)
  }

  const isItemActive = (item: typeof navigationItems[0]) => {
    if (item.exact) {
      return pathname === item.href
    }
    return pathname.startsWith(item.href)
  }

  return (
    <div className={cn(
      "fixed left-4 top-4 bottom-4 z-50 flex flex-col bg-background border border-border rounded-2xl shadow-2xl transition-all duration-300 ease-in-out",
      isCollapsed ? "w-16" : "w-80"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        {!isCollapsed && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">B</span>
            </div>
            <div>
              <h2 className="font-semibold text-sm text-foreground">Base App Store</h2>
              <p className="text-xs text-muted-foreground">Dashboard</p>
            </div>
          </div>
        )}
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleCollapseToggle}
          className="p-2"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Search */}
      {!isCollapsed && (
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-9"
            />
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredItems.map((item) => {
          const Icon = item.icon
          const isActive = isItemActive(item)
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group relative",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground",
                item.highlight && !isActive && "bg-primary/5"
              )}
            >
              <div className={cn(
                "p-2 rounded-lg",
                isActive 
                  ? "bg-primary/20" 
                  : "bg-muted"
              )}>
                <Icon className="h-4 w-4" />
              </div>
              
              {!isCollapsed && (
                <>
                  <span className="font-medium text-sm flex-1">{item.title}</span>
                  {item.badge && (
                    <Badge variant="secondary" className="text-xs">
                      {item.badge}
                    </Badge>
                  )}
                </>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-border">
        {!isCollapsed ? (
          <Button asChild className="w-full bg-primary hover:bg-primary/90" size="sm">
            <Link href="/dashboard/create">
              <Plus className="h-4 w-4 mr-2" />
              New App
            </Link>
          </Button>
        ) : (
          <Button asChild className="w-full p-3 bg-primary hover:bg-primary/90" size="sm">
            <Link href="/dashboard/create">
              <Plus className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  )
}
