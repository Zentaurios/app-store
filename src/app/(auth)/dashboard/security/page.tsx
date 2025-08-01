'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Shield, Smartphone, AlertTriangle, Activity, Eye, Clock } from 'lucide-react'
import { SecuritySettingsPanel } from '@/components/security/security-settings'
import { getUserSecurityDevices, getProfileByWallet } from '@/app/actions/enhanced-wallet-auth'

interface Device {
  id: string
  fingerprint: string
  first_seen: string
  last_seen: string
  user_agent: string
  trusted: boolean
}

export default function SecurityDashboard() {
  const [devices, setDevices] = useState<Device[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [profile, setProfile] = useState<any>(null)
  const { address, isConnected } = useAccount()

  useEffect(() => {
    if (isConnected && address) {
      loadUserData()
    } else {
      setIsLoading(false)
    }
  }, [isConnected, address])

  const loadUserData = async () => {
    if (!address) return

    try {
      // Load profile first
      const profileResult = await getProfileByWallet(address)
      
      if (profileResult.profile && profileResult.user) {
        setProfile(profileResult.profile)
        
        // Then load security devices
        const deviceResult = await getUserSecurityDevices(profileResult.user.id)
        if (deviceResult.devices) {
          setDevices(deviceResult.devices)
        }
      }
    } catch (error) {
      console.error('Failed to load user data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const formatLastSeen = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 60) {
      return diffMins === 0 ? 'Just now' : `${diffMins}m ago`
    } else if (diffHours < 24) {
      return `${diffHours}h ago`
    } else {
      return `${diffDays}d ago`
    }
  }

  if (!isConnected || !address || !profile) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="pt-6 text-center">
            <Shield className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
            <p className="text-muted-foreground">
              Please connect your wallet to access security settings.
            </p>
            {/* Debug info */}
            <div className="text-xs text-muted-foreground mt-4 space-y-1">
              <div>Wallet Connected: {isConnected ? '✅' : '❌'}</div>
              <div>Profile Loaded: {profile ? '✅' : '❌'}</div>
              {address && <div>Address: {address.slice(0, 6)}...{address.slice(-4)}</div>}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Security Dashboard</h1>
        <p className="text-muted-foreground">
          Manage your account security settings and monitor device activity.
        </p>
      </div>

      {/* Security Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Devices</p>
                <p className="text-2xl font-bold">{devices.length}</p>
              </div>
              <Smartphone className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Trusted Devices</p>
                <p className="text-2xl font-bold">{devices.filter(d => d.trusted).length}</p>
              </div>
              <Shield className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Recent Activity</p>
                <p className="text-2xl font-bold">
                  {devices.length > 0 ? formatLastSeen(devices[0]?.last_seen) : 'None'}
                </p>
              </div>
              <Activity className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Security Settings */}
      <SecuritySettingsPanel />

      {/* Device Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="w-5 h-5" />
            Connected Devices
          </CardTitle>
          <CardDescription>
            Devices that have accessed your account. You can trust or remove devices here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-lg"></div>
              ))}
            </div>
          ) : devices.length === 0 ? (
            <div className="text-center py-8">
              <Smartphone className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                No devices tracked yet. Enable device fingerprinting in settings to see device history.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {devices.map((device) => (
                <div key={device.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      device.trusted ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'
                    }`}>
                      {device.trusted ? <Shield className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-medium">
                        {device.trusted ? 'Trusted Device' : 'Unverified Device'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {device.fingerprint.substring(0, 16)}...
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          First seen: {new Date(device.first_seen).toLocaleDateString()}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Last seen: {formatLastSeen(device.last_seen)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={device.trusted ? "outline" : "default"}
                      size="sm"
                      onClick={() => {
                        // TODO: Implement trust/untrust device
                        console.log('Trust/untrust device:', device.id)
                      }}
                    >
                      {device.trusted ? 'Untrust' : 'Trust'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}