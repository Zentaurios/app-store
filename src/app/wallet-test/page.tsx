'use client'

import { ThemeDebugInfo } from '@/components/theme-debug-info'
import { OnchainKitInspector } from '@/components/onchainkit-inspector'
import { CleanWalletButton } from '@/components/wallet/clean-wallet-button'
import { ThemeToggle } from '@/components/theme-toggle'

export default function WalletTestPage() {
  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold">🧪 Wallet Dark Mode Test</h1>
          <p className="text-muted-foreground">
            Test the wallet component dark mode functionality
          </p>
        </div>

        <div className="flex items-center justify-center gap-4">
          <ThemeToggle />
          <span className="text-sm text-muted-foreground">Toggle theme to test</span>
        </div>

        <div className="border rounded-lg p-6 bg-card">
          <h2 className="text-xl font-semibold mb-4">Wallet Component</h2>
          <div className="flex justify-center">
            <CleanWalletButton variant="dropdown" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="border rounded-lg p-4 bg-card">
            <h3 className="font-semibold mb-2">Expected Results</h3>
            <div className="space-y-2 text-sm">
              <div>
                <strong>Light Mode:</strong>
                <ul className="list-disc list-inside ml-4 text-muted-foreground">
                  <li>White wallet dropdown background</li>
                  <li>Dark text</li>
                  <li>Light gray borders</li>
                </ul>
              </div>
              <div>
                <strong>Dark Mode:</strong>
                <ul className="list-disc list-inside ml-4 text-muted-foreground">
                  <li>Dark wallet dropdown background (#0a0b0d)</li>
                  <li>Light text (#f8fafc)</li>
                  <li>Dark gray borders (#334155)</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="border rounded-lg p-4 bg-card">
            <h3 className="font-semibold mb-2">Test Checklist</h3>
            <div className="space-y-1 text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" />
                <span>Theme toggle switches properly</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" />
                <span>Wallet connects successfully</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" />
                <span>Dropdown appears on click</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" />
                <span>Dropdown has correct background in light mode</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" />
                <span>Dropdown has correct background in dark mode</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" />
                <span>Text is readable in both modes</span>
              </label>
            </div>
          </div>
        </div>

        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            Check the debug panels for detailed theme information
          </p>
          <div className="flex justify-center gap-4 text-xs">
            <span className="px-2 py-1 bg-primary text-primary-foreground rounded">ThemeDebug</span>
            <span className="px-2 py-1 bg-destructive text-destructive-foreground rounded">OnchainKit Inspector</span>
          </div>
        </div>
      </div>

      {/* Debug Components */}
      <ThemeDebugInfo />
      <OnchainKitInspector />
    </div>
  )
}