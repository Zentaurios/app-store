'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Shield, Smartphone, AlertTriangle, Info } from 'lucide-react'
import { DeviceFingerprint } from '@/lib/security/device-fingerprint'
import { SecuritySettings } from '@/lib/security/session-invalidation'

export function SecuritySettingsPanel() {
  const [settings, setSettings] = useState<SecuritySettings>({
    deviceFingerprinting: false,
    enhancedMessaging: true, // Default enabled
    autoSessionInvalidation: false,
    suspiciousActivityAlerts: true
  })
  
  const [isLoading, setIsLoading] = useState(false)
  const [deviceFingerprint, setDeviceFingerprint] = useState<string>('')

  useEffect(() => {
    // Load saved settings
    loadSecuritySettings()
    
    // Generate device fingerprint for display
    DeviceFingerprint.generateFingerprint()
      .then(fp => setDeviceFingerprint(fp.substring(0, 16) + '...'))
  }, [])

  const loadSecuritySettings = () => {
    try {
      const saved = localStorage.getItem('security_settings')
      if (saved) {
        setSettings(JSON.parse(saved))
      }
    } catch (error) {
      console.warn('Failed to load security settings:', error)
    }
  }

  const saveSecuritySettings = async (newSettings: SecuritySettings) => {
    setIsLoading(true)
    try {
      localStorage.setItem('security_settings', JSON.stringify(newSettings))
      setSettings(newSettings)
      
      // If device fingerprinting is enabled, generate and store fingerprint
      if (newSettings.deviceFingerprinting) {
        const fp = await DeviceFingerprint.generateFingerprint()
        console.log('Device fingerprinting enabled:', fp.substring(0, 16) + '...')
      }
      
    } catch (error) {
      console.error('Failed to save security settings:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const updateSetting = (key: keyof SecuritySettings, value: boolean) => {
    const newSettings = { ...settings, [key]: value }
    saveSecuritySettings(newSettings)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Progressive Security Settings
          </CardTitle>
          <CardDescription>
            Configure advanced security features to protect your account. These settings are optional and provide additional layers of protection.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          {/* Enhanced Message Format - Default Enabled */}
          <div className="flex items-center justify-between p-4 border rounded-lg bg-green-50 dark:bg-green-950/20">
            <div className="space-y-1">
              <Label className="text-base font-medium text-green-800 dark:text-green-200">
                Enhanced Message Format
              </Label>
              <p className="text-sm text-green-600 dark:text-green-300">
                Domain-bound signatures prevent cross-site signature reuse attacks
              </p>
            </div>
            <Switch
              checked={settings.enhancedMessaging}
              onCheckedChange={(checked) => updateSetting('enhancedMessaging', checked)}
              disabled={isLoading}
            />
          </div>

          {/* Device Fingerprinting - Optional */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <Label className="text-base font-medium flex items-center gap-2">
                <Smartphone className="w-4 h-4" />
                Device Fingerprinting
              </Label>
              <p className="text-sm text-muted-foreground">
                Detect when your account is accessed from new devices
              </p>
              {deviceFingerprint && (
                <p className="text-xs text-muted-foreground">
                  Current device: {deviceFingerprint}
                </p>
              )}
            </div>
            <Switch
              checked={settings.deviceFingerprinting}
              onCheckedChange={(checked) => updateSetting('deviceFingerprinting', checked)}
              disabled={isLoading}
            />
          </div>

          {/* Auto Session Invalidation - Optional */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <Label className="text-base font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Auto Session Invalidation
              </Label>
              <p className="text-sm text-muted-foreground">
                Automatically sign out when suspicious activity is detected
              </p>
            </div>
            <Switch
              checked={settings.autoSessionInvalidation}
              onCheckedChange={(checked) => updateSetting('autoSessionInvalidation', checked)}
              disabled={isLoading}
            />
          </div>

          {/* Activity Alerts */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <Label className="text-base font-medium">
                Suspicious Activity Alerts
              </Label>
              <p className="text-sm text-muted-foreground">
                Get notified of potential security threats to your account
              </p>
            </div>
            <Switch
              checked={settings.suspiciousActivityAlerts}
              onCheckedChange={(checked) => updateSetting('suspiciousActivityAlerts', checked)}
              disabled={isLoading}
            />
          </div>

        </CardContent>
      </Card>

      {/* Security Info */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Security Notice:</strong> These features enhance your account security but are entirely optional. 
          Enhanced messaging is recommended for all users. Device fingerprinting and auto-invalidation provide 
          additional protection but may require re-authentication more frequently.
        </AlertDescription>
      </Alert>

      {/* Current Security Level */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Current Security Level</h3>
              <p className="text-sm text-muted-foreground">
                {getSecurityLevel(settings)} Protection Active
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-green-600">
                {calculateSecurityScore(settings)}%
              </div>
              <p className="text-xs text-muted-foreground">Security Score</p>
            </div>
          </div>
          
          <div className="mt-4 h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-green-500 transition-all duration-500"
              style={{ width: `${calculateSecurityScore(settings)}%` }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function getSecurityLevel(settings: SecuritySettings): string {
  const score = calculateSecurityScore(settings)
  if (score >= 90) return 'Maximum'
  if (score >= 75) return 'High'
  if (score >= 60) return 'Enhanced'
  return 'Standard'
}

function calculateSecurityScore(settings: SecuritySettings): number {
  let score = 50 // Base security from existing system
  
  if (settings.enhancedMessaging) score += 20
  if (settings.deviceFingerprinting) score += 15
  if (settings.autoSessionInvalidation) score += 10
  if (settings.suspiciousActivityAlerts) score += 5
  
  return Math.min(score, 100)
}