'use client'

import { useState } from 'react'

export default function WalletTestPage() {
  const [testResults, setTestResults] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`])
  }

  const testCSPDomains = async () => {
    setIsLoading(true)
    setTestResults([])
    
    const domains = [
      'https://api.developer.coinbase.com',
      'https://metamask-sdk.api.cx.metamask.io', 
      'https://eth.merkle.io',
      'https://bridge.walletconnect.org',
      'https://relay.walletconnect.com'
    ]

    addResult('🧪 Starting CSP domain tests...')

    for (const domain of domains) {
      try {
        const response = await fetch(domain + '/test', { 
          method: 'GET',
          mode: 'cors'
        })
        addResult(`✅ ${domain} - Connection allowed by CSP`)
      } catch (error: any) {
        if (error.message.includes('Content Security Policy')) {
          addResult(`❌ ${domain} - BLOCKED by CSP: ${error.message}`)
        } else {
          addResult(`⚠️  ${domain} - Connection error (but CSP allows it): ${error.message.substring(0, 100)}`)
        }
      }
    }

    setIsLoading(false)
  }

  const checkCurrentCSP = () => {
    addResult('🔍 Checking current page CSP...')
    
    // Try to access a blocked resource to trigger CSP
    const img = new Image()
    img.onerror = () => {
      addResult('📋 CSP is active (blocked test image)')
    }
    img.onload = () => {
      addResult('⚠️  CSP might not be working (test image loaded)')
    }
    img.src = 'https://blocked-domain-test.com/test.jpg'
    
    // Check for CSP header in network requests
    addResult('💡 Check DevTools → Network → Any request → Response Headers for Content-Security-Policy')
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">
            🦊 MetaMask CSP Debug Tool
          </h1>
          
          <div className="space-y-4 mb-6">
            <button
              onClick={testCSPDomains}
              disabled={isLoading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md transition-colors"
            >
              {isLoading ? '🔄 Testing...' : '🧪 Test Wallet Domains'}
            </button>
            
            <button
              onClick={checkCurrentCSP}
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md transition-colors ml-2"
            >
              🔍 Check CSP Status
            </button>
          </div>

          <div className="bg-gray-100 rounded-md p-4 max-h-96 overflow-y-auto">
            <h3 className="font-semibold text-gray-700 mb-2">Test Results:</h3>
            {testResults.length === 0 ? (
              <p className="text-gray-500">Click "Test Wallet Domains" to start testing...</p>
            ) : (
              <div className="space-y-1">
                {testResults.map((result, index) => (
                  <div 
                    key={index} 
                    className={`text-sm font-mono ${
                      result.includes('❌') ? 'text-red-600' : 
                      result.includes('✅') ? 'text-green-600' : 
                      result.includes('⚠️') ? 'text-yellow-600' : 
                      'text-gray-700'
                    }`}
                  >
                    {result}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4">
            <h3 className="font-semibold text-blue-800 mb-2">💡 How to use this tool:</h3>
            <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
              <li>Click "Test Wallet Domains" to check if CSP allows wallet connections</li>
              <li>Look for ❌ errors - these indicate CSP is blocking the domain</li>
              <li>⚠️ warnings are usually OK (domain allows connection but endpoint doesn't exist)</li>
              <li>✅ means CSP allows the connection</li>
              <li>Open DevTools Console to see any additional CSP violation messages</li>
            </ol>
          </div>

          <div className="mt-4 bg-red-50 border border-red-200 rounded-md p-4">
            <h3 className="font-semibold text-red-800 mb-2">🔧 If you see CSP errors:</h3>
            <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
              <li>Clear browser cache completely (Ctrl+Shift+R)</li>
              <li>Try incognito/private browsing mode</li>
              <li>Check that middleware.ts includes the blocked domain</li>
              <li>Restart the dev server: <code className="bg-red-100 px-1 rounded">./scripts/fresh-restart.sh</code></li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
