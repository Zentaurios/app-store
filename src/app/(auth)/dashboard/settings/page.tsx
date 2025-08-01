'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Settings, 
  Shield, 
  Cookie, 
  Lock, 
  Download, 
  Trash2, 
  AlertTriangle, 
  CheckCircle, 
  Info,
  Eye,
  EyeOff,
  Smartphone,
  Clock,
  Users,
  Database,
  Share,
  Bell,
  Wallet,
  RotateCcw,
  FileText,
  Activity,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { useWalletCookieManagement } from '@/hooks/use-wallet-cookie-management';
import { COOKIE_CATEGORIES, PRIVACY_LEVEL_CONFIGS } from '@/types/security';
import { formatDistanceToNow } from 'date-fns';

export default function SettingsPage() {
  const {
    cookiePreferences,
    securitySettings,
    conflicts,
    activityLog,
    exportRequests,
    isLoading,
    error,
    isWalletConnected,
    walletAddress,
    updatePreferences,
    updateSecurity,
    resetSettings,
    refreshData
  } = useWalletCookieManagement();

  const [activeTab, setActiveTab] = useState('general');
  const [expandedCookieCategories, setExpandedCookieCategories] = useState<Record<string, boolean>>({});
  const [expandedActivities, setExpandedActivities] = useState<Record<string, boolean>>({});
  const [isResetting, setIsResetting] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);

  // Security score calculation
  const securityScore = securitySettings?.security_score || 0;
  const getSecurityScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSecurityScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  const handleCookieToggle = async (category: string, value: boolean) => {
    if (!cookiePreferences) return;
    
    const newPreferences = {
      ...cookiePreferences.preferences,
      [category]: value
    };
    
    await updatePreferences(newPreferences, 'settings');
  };

  const handleSecurityUpdate = async (field: string, value: string | number | boolean) => {
    await updateSecurity({ [field]: value });
  };

  const handlePrivacyLevelChange = async (level: 'strict' | 'balanced' | 'convenience') => {
    const config = PRIVACY_LEVEL_CONFIGS[level];
    
    // Update security settings
    await updateSecurity({
      privacy_level: level,
      ...config.defaultSettings
    });
    
    // Update cookie preferences
    await updatePreferences(config.defaultCookies, 'settings');
  };

  const handleDataExport = async (type: string) => {
    // TODO: Implement wallet-based data export
    console.log('Data export requested:', type);
  };

  const handleResolveConflict = async (conflictId: string, resolution: string) => {
    // TODO: Implement wallet-based conflict resolution
    console.log('Conflict resolution:', conflictId, resolution);
  };

  const handleResetToDefaults = async () => {
    setIsResetting(true);
    try {
      await resetSettings();
    } finally {
      setIsResetting(false);
    }
  };

  const formatActivityType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getRiskBadgeColor = (risk: string) => {
    switch (risk) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-green-100 text-green-800 border-green-200';
    }
  };

  if (!isWalletConnected) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <Wallet className="w-16 h-16 text-muted-foreground mx-auto" />
          <div>
            <h2 className="text-2xl font-bold mb-2">Wallet Connection Required</h2>
            <p className="text-muted-foreground mb-4">
              Please connect your wallet to access settings and preferences.
            </p>
            <p className="text-sm text-muted-foreground">
              Your settings are securely stored and linked to your wallet address.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
            <Settings className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-foreground">Settings</h1>
            {walletAddress && (
              <div className="flex items-center gap-2 mt-1">
                <Wallet className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground font-mono">
                  {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                </span>
              </div>
            )}
          </div>
        </div>
        <p className="text-muted-foreground">
          Manage your wallet-based preferences, security settings, and privacy controls.
        </p>
      </div>

      {/* Security Score & Conflicts Alert */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Security Score */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Security Score</CardTitle>
              <Shield className={`w-5 h-5 ${getSecurityScoreColor(securityScore)}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-foreground">{securityScore}/100</span>
                <Badge variant="secondary" className={getSecurityScoreColor(securityScore)}>
                  {getSecurityScoreLabel(securityScore)}
                </Badge>
              </div>
              <Progress value={securityScore} className="h-2" />
              <p className="text-sm text-muted-foreground">
                {securityScore >= 80 ? 'Your account has excellent security!' :
                 securityScore >= 60 ? 'Good security, consider enabling 2FA for better protection.' :
                 'Your security could be improved. Enable 2FA and review your settings.'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Security Conflicts */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Security Conflicts
              {conflicts.length > 0 && (
                <Badge variant="destructive">{conflicts.length}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {conflicts.length === 0 ? (
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="w-4 h-4" />
                <span className="text-sm">No conflicts detected</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {conflicts.slice(0, 3).map((conflict) => (
                  <Alert key={conflict.id} className="py-2">
                    <AlertDescription className="text-xs">
                      <div className="flex items-center justify-between">
                        <span>{conflict.description}</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleResolveConflict(conflict.id, 'resolved')}
                          className="h-6 px-2 text-xs"
                        >
                          Fix
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                ))}
                {conflicts.length > 3 && (
                  <p className="text-xs text-muted-foreground">
                    +{conflicts.length - 3} more conflicts. View all in Security tab.
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert className="mb-6" variant="destructive">
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Main Settings Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="!flex w-full flex-wrap gap-1 h-auto p-1">
          <TabsTrigger value="general" className="flex-1 min-w-[80px]">General</TabsTrigger>
          <TabsTrigger value="cookies" className="flex-1 min-w-[80px]">Cookies</TabsTrigger>
          <TabsTrigger value="security" className="flex-1 min-w-[80px]">Security</TabsTrigger>
          <TabsTrigger value="privacy" className="flex-1 min-w-[80px]">Privacy</TabsTrigger>
          <TabsTrigger value="data" className="flex-1 min-w-[80px]">Data</TabsTrigger>
        </TabsList>

        {/* General Tab */}
        <TabsContent value="general" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account Information</CardTitle>
              <CardDescription>Basic account settings and preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input id="email" type="email" placeholder="your@email.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input id="username" placeholder="username" />
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">App Preferences</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="theme">Theme</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select theme" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="system">System</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="es">Spanish</SelectItem>
                        <SelectItem value="fr">French</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Cookies Tab */}
        <TabsContent value="cookies" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Cookie className="w-5 h-5" />
                Cookie Management
              </CardTitle>
              <CardDescription>
                Control which cookies we use to enhance your experience
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Cookie Categories */}
              {Object.entries(COOKIE_CATEGORIES).map(([key, category]) => (
                <div key={key} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={cookiePreferences?.preferences[key as keyof typeof cookiePreferences.preferences] || false}
                        onCheckedChange={(value) => handleCookieToggle(key, value)}
                        disabled={category.required}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{category.name}</h4>
                          {category.required && (
                            <Badge variant="secondary" className="text-xs">Required</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{category.description}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedCookieCategories(prev => ({
                        ...prev,
                        [key]: !prev[key]
                      }))}
                    >
                      {expandedCookieCategories[key] ? 
                        <ChevronDown className="w-4 h-4" /> : 
                        <ChevronRight className="w-4 h-4" />
                      }
                    </Button>
                  </div>

                  {/* Expanded Cookie Details */}
                  {expandedCookieCategories[key] && (
                    <div className="space-y-3 pt-3 border-t">
                      {category.cookies.map((cookie, index) => (
                        <div key={index} className="bg-muted rounded-lg p-3">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-sm">
                            <div>
                              <span className="font-medium">Name:</span>
                              <div className="font-mono text-xs text-muted-foreground">{cookie.name}</div>
                            </div>
                            <div>
                              <span className="font-medium">Duration:</span>
                              <div className="text-muted-foreground">{cookie.duration}</div>
                            </div>
                            <div>
                              <span className="font-medium">Provider:</span>
                              <div className="text-muted-foreground">{cookie.provider}</div>
                            </div>
                            <div>
                              <span className="font-medium">Purpose:</span>
                              <div className="text-muted-foreground">{cookie.purpose}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              <div className="flex gap-3 pt-4">
                <Button 
                  onClick={handleResetToDefaults}
                  variant="outline"
                  disabled={isResetting}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset to Defaults
                </Button>
                <Button onClick={refreshData} variant="outline">
                  <Activity className="w-4 h-4 mr-2" />
                  Refresh Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-6">
          {/* Two-Factor Authentication */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Two-Factor Authentication
              </CardTitle>
              <CardDescription>
                Add an extra layer of security to your account
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-medium">Enable 2FA</div>
                  <div className="text-sm text-muted-foreground">
                    Use an authenticator app to generate verification codes
                  </div>
                </div>
                <Switch
                  checked={securitySettings?.two_fa_enabled || false}
                  onCheckedChange={(value) => handleSecurityUpdate('two_fa_enabled', value)}
                />
              </div>

              {securitySettings?.two_fa_enabled && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="font-medium">Backup Codes</div>
                      <div className="text-sm text-muted-foreground">
                        Use these codes if you lose access to your authenticator
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowBackupCodes(!showBackupCodes)}
                    >
                      {showBackupCodes ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </Button>
                  </div>
                  
                  {showBackupCodes && (
                    <div className="bg-muted rounded-lg p-3">
                      <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                        {/* Mock backup codes */}
                        {['ABC123', 'DEF456', 'GHI789', 'JKL012'].map((code, i) => (
                          <div key={i} className="bg-background p-2 rounded">{code}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Session Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Session Management
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="session-timeout">Session Timeout (minutes)</Label>
                  <Input
                    id="session-timeout"
                    type="number"
                    min="5"
                    max="43200"
                    value={securitySettings?.session_timeout_minutes || 480}
                    onChange={(e) => handleSecurityUpdate('session_timeout_minutes', parseInt(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-sessions">Max Concurrent Sessions</Label>
                  <Input
                    id="max-sessions"
                    type="number"
                    min="1"
                    max="20"
                    value={securitySettings?.max_concurrent_sessions || 5}
                    onChange={(e) => handleSecurityUpdate('max_concurrent_sessions', parseInt(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium">Remember Me</div>
                    <div className="text-sm text-muted-foreground">
                      Stay logged in on trusted devices
                    </div>
                  </div>
                  <Switch
                    checked={securitySettings?.remember_me_enabled || false}
                    onCheckedChange={(value) => handleSecurityUpdate('remember_me_enabled', value)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium">Auto Logout</div>
                    <div className="text-sm text-muted-foreground">
                      Automatically log out after session timeout
                    </div>
                  </div>
                  <Switch
                    checked={securitySettings?.auto_logout_enabled || false}
                    onCheckedChange={(value) => handleSecurityUpdate('auto_logout_enabled', value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Wallet Security */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="w-5 h-5" />
                Wallet Security
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="wallet-timeout">Wallet Connection Timeout (minutes)</Label>
                <Input
                  id="wallet-timeout"
                  type="number"
                  min="5"
                  max="1440"
                  value={securitySettings?.wallet_connection_timeout_minutes || 60}
                  onChange={(e) => handleSecurityUpdate('wallet_connection_timeout_minutes', parseInt(e.target.value))}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium">Require Wallet Confirmation</div>
                    <div className="text-sm text-muted-foreground">
                      Require wallet signature for sensitive actions
                    </div>
                  </div>
                  <Switch
                    checked={securitySettings?.require_wallet_confirmation || false}
                    onCheckedChange={(value) => handleSecurityUpdate('require_wallet_confirmation', value)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="font-medium">Transaction Notifications</div>
                    <div className="text-sm text-muted-foreground">
                      Get notified of wallet transactions
                    </div>
                  </div>
                  <Switch
                    checked={securitySettings?.wallet_transaction_notifications || false}
                    onCheckedChange={(value) => handleSecurityUpdate('wallet_transaction_notifications', value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Conflicts */}
          {conflicts.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-500" />
                  Security Conflicts
                </CardTitle>
                <CardDescription>
                  Resolve these conflicts to improve your security
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {conflicts.map((conflict) => (
                    <Alert key={conflict.id}>
                      <AlertTriangle className="w-4 h-4" />
                      <AlertDescription>
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{conflict.conflict_type.replace(/_/g, ' ')}</div>
                            <div className="text-sm">{conflict.description}</div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleResolveConflict(conflict.id, 'ignored')}
                            >
                              Ignore
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleResolveConflict(conflict.id, 'resolved')}
                            >
                              Resolve
                            </Button>
                          </div>
                        </div>
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Privacy Tab */}
        <TabsContent value="privacy" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Privacy Level</CardTitle>
              <CardDescription>
                Choose your privacy level to automatically configure settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(PRIVACY_LEVEL_CONFIGS).map(([key, config]) => (
                  <Card 
                    key={key} 
                    className={`cursor-pointer transition-all ${
                      securitySettings?.privacy_level === key 
                        ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/30' 
                        : 'hover:bg-muted'
                    }`}
                    onClick={() => handlePrivacyLevelChange(key as 'strict' | 'balanced' | 'convenience')}
                  >
                    <CardContent className="p-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="font-medium">{config.name}</h4>
                          {securitySettings?.privacy_level === key && (
                            <CheckCircle className="w-4 h-4 text-blue-600" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{config.description}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share className="w-5 h-5" />
                Data Sharing & Marketing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-medium">Data Sharing</div>
                  <div className="text-sm text-muted-foreground">
                    Allow sharing anonymized data for product improvement
                  </div>
                </div>
                <Switch
                  checked={securitySettings?.data_sharing_enabled || false}
                  onCheckedChange={(value) => handleSecurityUpdate('data_sharing_enabled', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-medium">Analytics</div>
                  <div className="text-sm text-muted-foreground">
                    Help us improve by sharing usage analytics
                  </div>
                </div>
                <Switch
                  checked={securitySettings?.analytics_opt_in || false}
                  onCheckedChange={(value) => handleSecurityUpdate('analytics_opt_in', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-medium">Marketing Communications</div>
                  <div className="text-sm text-muted-foreground">
                    Receive product updates and promotional content
                  </div>
                </div>
                <Switch
                  checked={securitySettings?.marketing_opt_in || false}
                  onCheckedChange={(value) => handleSecurityUpdate('marketing_opt_in', value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-medium">Security Notifications</div>
                  <div className="text-sm text-muted-foreground">
                    Important security alerts and warnings
                  </div>
                </div>
                <Switch
                  checked={securitySettings?.security_notifications || false}
                  onCheckedChange={(value) => handleSecurityUpdate('security_notifications', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-medium">Login Notifications</div>
                  <div className="text-sm text-muted-foreground">
                    Alerts when someone logs into your account
                  </div>
                </div>
                <Switch
                  checked={securitySettings?.login_notifications || false}
                  onCheckedChange={(value) => handleSecurityUpdate('login_notifications', value)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-medium">Suspicious Activity</div>
                  <div className="text-sm text-muted-foreground">
                    Immediate alerts for unusual account activity
                  </div>
                </div>
                <Switch
                  checked={securitySettings?.suspicious_activity_notifications || false}
                  onCheckedChange={(value) => handleSecurityUpdate('suspicious_activity_notifications', value)}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Tab */}
        <TabsContent value="data" className="space-y-6">
          {/* Data Export */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="w-5 h-5" />
                Data Export
              </CardTitle>
              <CardDescription>
                Download your personal data in various formats
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  onClick={() => handleDataExport('full_profile')}
                  className="justify-start"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Full Profile Data
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => handleDataExport('cookie_preferences')}
                  className="justify-start"
                >
                  <Cookie className="w-4 h-4 mr-2" />
                  Cookie Preferences
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => handleDataExport('security_settings')}
                  className="justify-start"
                >
                  <Shield className="w-4 h-4 mr-2" />
                  Security Settings
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => handleDataExport('activity_log')}
                  className="justify-start"
                >
                  <Activity className="w-4 h-4 mr-2" />
                  Activity Log
                </Button>
              </div>

              {/* Export Requests */}
              {exportRequests.length > 0 && (
                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-3">Recent Export Requests</h4>
                  <div className="space-y-2">
                    {exportRequests.slice(0, 5).map((request) => (
                      <div key={request.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div>
                          <div className="font-medium text-sm">{request.export_type.replace(/_/g, ' ')}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(request.requested_at), { addSuffix: true })}
                          </div>
                        </div>
                        <Badge 
                          variant={request.status === 'completed' ? 'default' : 'secondary'}
                        >
                          {request.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Data Retention */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                Data Retention
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="retention-days">Data Retention Period (days)</Label>
                <Input
                  id="retention-days"
                  type="number"
                  min="30"
                  max="2555"
                  value={securitySettings?.data_retention_days || 365}
                  onChange={(e) => handleSecurityUpdate('data_retention_days', parseInt(e.target.value))}
                />
                <div className="text-sm text-muted-foreground">
                  How long we keep your personal data (30 days to 7 years)
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Activity Log */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>
                Your recent account activity and security events
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {activityLog.slice(0, 10).map((activity) => (
                  <div key={activity.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">
                          {formatActivityType(activity.activity_type)}
                        </span>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${getRiskBadgeColor(activity.risk_level)}`}
                        >
                          {activity.risk_level}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setExpandedActivities(prev => ({
                        ...prev,
                        [activity.id]: !prev[activity.id]
                      }))}
                    >
                      {expandedActivities[activity.id] ? 
                        <ChevronDown className="w-4 h-4" /> : 
                        <ChevronRight className="w-4 h-4" />
                      }
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Account Deletion */}
          <Card className="border-red-200 dark:border-red-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="w-5 h-5" />
                Delete Account
              </CardTitle>
              <CardDescription>
                Permanently delete your account and all associated data
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <AlertTriangle className="w-4 h-4" />
                <AlertDescription>
                  This action cannot be undone. All your data will be permanently deleted.
                </AlertDescription>
              </Alert>
              <Button variant="destructive" className="mt-4">
                Request Account Deletion
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}