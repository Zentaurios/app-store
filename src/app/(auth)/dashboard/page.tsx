'use client'

import { useAccount } from 'wagmi'
import {  
  Smartphone, 
  Rocket, 
  BarChart3, 
  Shield,
  Database,
  Wallet,
  Upload,
  CreditCard,
  Settings,
  TrendingUp,
  Users,
  Activity
} from 'lucide-react'
import Link from 'next/link'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

// Mock data - replace with actual API calls
const dashboardData = {
  apps: {
    total: 3,
    active: 2,
    draft: 1
  },
  revenue: {
    thisMonth: 0.15,
    lastMonth: 0.12,
    change: 25
  },
  users: {
    active: 1247,
    thisWeek: 89,
    change: 12
  },
  deployments: {
    total: 5,
    successful: 4,
    failed: 1
  }
}

const recentActivities = [
  {
    id: 1,
    type: 'deployment',
    title: 'App "DeFi Tracker" deployed',
    description: 'Successfully deployed to Vercel',
    time: '2 hours ago',
    icon: Upload,
    color: 'blue'
  },
  {
    id: 2,
    type: 'app_created',
    title: 'New app "NFT Gallery" created',
    description: 'Generated with V0 AI assistance',
    time: '5 hours ago',
    icon: Rocket,
    color: 'green'
  },
  {
    id: 3,
    type: 'wallet',
    title: 'Base wallet connected',
    description: 'Wallet authentication successful',
    time: '1 day ago',
    icon: Wallet,
    color: 'purple'
  },
  {
    id: 4,
    type: 'revenue',
    title: 'Payment received',
    description: '0.05 ETH from app usage',
    time: '2 days ago',
    icon: TrendingUp,
    color: 'green'
  }
]

// ✅ This page requires wallet authentication (enforced by (auth) layout)
export default function DashboardPage() {
  const { address } = useAccount()

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-lg">
          Overview of your apps, revenue, and recent activity.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-6 border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <Smartphone className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="font-semibold">Your Apps</h3>
          </div>
          <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-1">
            {dashboardData.apps.total || 0}
          </p>
          <p className="text-sm text-muted-foreground">
            {dashboardData.apps.active || 0} active, {dashboardData.apps.draft || 0} draft
          </p>
        </Card>
        
        <Card className="p-6 border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
              <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <h3 className="font-semibold">Revenue</h3>
          </div>
          <p className="text-3xl font-bold text-green-600 dark:text-green-400 mb-1">
            {dashboardData.revenue.thisMonth || 0} ETH
          </p>
          <p className="text-sm text-muted-foreground">
            +{dashboardData.revenue.change || 0}% from last month
          </p>
        </Card>
        
        <Card className="p-6 border-purple-200 bg-purple-50/50 dark:bg-purple-950/20 dark:border-purple-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            </div>
            <h3 className="font-semibold">Users</h3>
          </div>
          <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-1">
            {dashboardData.users.active.toLocaleString() || 0}
          </p>
          <p className="text-sm text-muted-foreground">
            +{dashboardData.users.thisWeek || 0} this week
          </p>
        </Card>
        
        <Card className="p-6 border-orange-200 bg-orange-50/50 dark:bg-orange-950/20 dark:border-orange-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
              <Upload className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
            <h3 className="font-semibold">Deployments</h3>
          </div>
          <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 mb-1">
            {dashboardData.deployments.total || 0}
          </p>
          <p className="text-sm text-muted-foreground">
            {dashboardData.deployments.successful || 0} successful
          </p>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* Development Actions */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Rocket className="h-5 w-5 text-primary" />
            Development
          </h2>
          <div className="space-y-3">
            <Link 
              href="/dashboard/create"
              className="flex items-center justify-between w-full p-4 text-left border border-border rounded-lg hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg group-hover:bg-primary/20 transition-colors">
                  <Rocket className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <div className="font-medium">Create New App</div>
                  <div className="text-sm text-muted-foreground">Generate with V0 AI</div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">→</div>
            </Link>
            
            <Link 
              href="/dashboard/deploy"
              className="flex items-center justify-between w-full p-4 text-left border border-border rounded-lg hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg group-hover:bg-green-200 dark:group-hover:bg-green-800 transition-colors">
                  <Upload className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <div className="font-medium">Deploy Apps</div>
                  <div className="text-sm text-muted-foreground">Vercel & Arweave</div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">→</div>
            </Link>

            <Link 
              href="/dashboard/storage"
              className="flex items-center justify-between w-full p-4 text-left border border-border rounded-lg hover:bg-muted/50 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg group-hover:bg-purple-200 dark:group-hover:bg-purple-800 transition-colors">
                  <Database className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <div className="font-medium">Manage Storage</div>
                  <div className="text-sm text-muted-foreground">Walrus & Arweave</div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">→</div>
            </Link>
          </div>
        </Card>

        {/* Account Management */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Settings className="h-5 w-5 text-muted-foreground" />
            Account
          </h2>
          <div className="space-y-4">
            {/* Wallet Info */}
            <div className="p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <Wallet className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Connected Wallet</span>
              </div>
              {/*<p className="font-mono text-sm text-muted-foreground">
                {address ? `${address?.slice(0, 8)}...${address?.slice(-6)}` : 'Not connected'}
              </p>*/}
            </div>

            {/* Quick Links */}
            <div className="space-y-2">
              <Link 
                href="/dashboard/security"
                className="flex items-center gap-3 w-full p-3 text-left border border-border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <Shield className="h-4 w-4 text-red-600 dark:text-red-400" />
                <span className="text-sm font-medium">Security Settings</span>
              </Link>
              
              <Link 
                href="/dashboard/billing"
                className="flex items-center gap-3 w-full p-3 text-left border border-border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <CreditCard className="h-4 w-4 text-green-600 dark:text-green-400" />
                <span className="text-sm font-medium">Billing & Revenue</span>
              </Link>

              <Link 
                href="/dashboard/analytics"
                className="flex items-center gap-3 w-full p-3 text-left border border-border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <BarChart3 className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">View Analytics</span>
              </Link>
            </div>
          </div>
        </Card>

        {/* Recent Activity */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5 text-muted-foreground" />
            Recent Activity
          </h2>
          <div className="space-y-3">
            {recentActivities.map((activity) => {
              const Icon = activity.icon
              const colorClasses = {
                blue: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400',
                green: 'bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800 text-green-600 dark:text-green-400',
                purple: 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400',
                orange: 'bg-orange-50 dark:bg-orange-950/50 border-orange-200 dark:border-orange-800 text-orange-600 dark:text-orange-400'
              }
              
              return (
                <div key={activity.id} className={`flex items-center gap-3 p-3 border rounded-lg ${colorClasses[activity.color as keyof typeof colorClasses]}`}>
                  <div className={`p-1 rounded-full ${activity.color === 'blue' ? 'bg-blue-100 dark:bg-blue-900' : activity.color === 'green' ? 'bg-green-100 dark:bg-green-900' : activity.color === 'purple' ? 'bg-purple-100 dark:bg-purple-900' : 'bg-orange-100 dark:bg-orange-900'}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{activity.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{activity.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{activity.time}</span>
                </div>
              )
            })}
          </div>
        </Card>
      </div>
    </div>
  )
}
