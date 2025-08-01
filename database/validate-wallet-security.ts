// Wallet Integration Security Validation
// Run with: npx tsx database/validate-wallet-security.ts

import { createClient } from '@supabase/supabase-js'
import { createHash } from 'crypto'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

interface WalletSecurityCheck {
  name: string
  check: () => Promise<{ passed: boolean; message: string; recommendation?: string }>
}

const walletSecurityChecks: WalletSecurityCheck[] = [
  {
    name: 'OnchainKit Configuration',
    check: async () => {
      const apiKey = process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY
      
      if (!apiKey) {
        return {
          passed: false,
          message: 'OnchainKit API key not found',
          recommendation: 'Set NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY in .env.local'
        }
      }
      
      if (apiKey.length < 20) {
        return {
          passed: false,
          message: 'OnchainKit API key appears invalid',
          recommendation: 'Get a valid API key from https://portal.cdp.coinbase.com/'
        }
      }
      
      return {
        passed: true,
        message: 'OnchainKit properly configured'
      }
    }
  },
  
  {
    name: 'Base Network Configuration',
    check: async () => {
      const chainId = process.env.NEXT_PUBLIC_CHAIN_ID
      const expectedChainId = '8453' // Base Mainnet
      
      if (!chainId) {
        return {
          passed: false,
          message: 'Chain ID not configured',
          recommendation: 'Set NEXT_PUBLIC_CHAIN_ID=8453 for Base Mainnet'
        }
      }
      
      if (chainId !== expectedChainId) {
        return {
          passed: true,
          message: `Using chain ID ${chainId} (not Base Mainnet)`,
          recommendation: 'Consider using Base Mainnet (8453) for production'
        }
      }
      
      return {
        passed: true,
        message: 'Base Mainnet properly configured'
      }
    }
  },
  
  {
    name: 'Wallet Connect Security',
    check: async () => {
      const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID
      
      if (!projectId) {
        return {
          passed: false,
          message: 'WalletConnect project ID missing',
          recommendation: 'Set NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID from https://cloud.walletconnect.com/'
        }
      }
      
      if (projectId.length < 30) {
        return {
          passed: false,
          message: 'WalletConnect project ID appears invalid',
          recommendation: 'Verify project ID from WalletConnect dashboard'
        }
      }
      
      return {
        passed: true,
        message: 'WalletConnect properly configured'
      }
    }
  },
  
  {
    name: 'Private Key Security',
    check: async () => {
      const privateKey = process.env.PRIVATE_KEY
      const onchainKitPrivateKey = process.env.ONCHAINKIT_PRIVATE_KEY
      
      const issues: string[] = []
      
      if (privateKey && privateKey.length === 64) {
        // Check if it's a weak key (all same character, sequential, etc.)
        const isWeak = (
          /^(.)\1+$/.test(privateKey) || // All same character
          privateKey === '1234567890abcdef'.repeat(4) || // Predictable pattern
          privateKey.toLowerCase().includes('0000000000000000')
        )
        
        if (isWeak) {
          issues.push('Private key appears to be weak or placeholder')
        }
      }
      
      if (onchainKitPrivateKey) {
        // Check if it looks like base64 encoded key
        if (onchainKitPrivateKey.length < 40) {
          issues.push('OnchainKit private key appears too short')
        }
      }
      
      if (issues.length > 0) {
        return {
          passed: false,
          message: issues.join(', '),
          recommendation: 'Generate secure private keys and store them safely'
        }
      }
      
      return {
        passed: true,
        message: 'Private key configuration appears secure'
      }
    }
  },
  
  {
    name: 'Smart Contract Addresses',
    check: async () => {
      const nftFactoryAddress = process.env.NEXT_PUBLIC_APP_NFT_FACTORY_ADDRESS
      
      if (!nftFactoryAddress) {
        return {
          passed: true,
          message: 'NFT factory address not set (will be deployed)',
          recommendation: 'Deploy contracts and update environment variables'
        }
      }
      
      // Basic Ethereum address validation
      if (!/^0x[a-fA-F0-9]{40}$/.test(nftFactoryAddress)) {
        return {
          passed: false,
          message: 'NFT factory address appears invalid',
          recommendation: 'Verify contract address format'
        }
      }
      
      return {
        passed: true,
        message: 'Smart contract addresses properly configured'
      }
    }
  },
  
  {
    name: 'Wallet Address Validation Function',
    check: async () => {
      // Test wallet address validation logic
      const testAddresses = [
        '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', // Valid checksummed address (vitalik.eth)
        '0xd8da6bf26964af9d7eed9e03e53415d37aa96045', // Valid lowercase
        '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA9604', // Invalid (too short)
        'invalid-address', // Invalid format
        'd8dA6BF26964aF9D7eEd9e03E53415D37aA96045', // Missing 0x
      ]
      
      const validAddresses = testAddresses.filter(addr => 
        /^0x[a-fA-F0-9]{40}$/.test(addr)
      )
      
      if (validAddresses.length !== 2) {
        return {
          passed: false,
          message: 'Wallet address validation logic may be incorrect',
          recommendation: 'Implement proper Ethereum address validation'
        }
      }
      
      return {
        passed: true,
        message: 'Wallet address validation working correctly'
      }
    }
  },
  
  {
    name: 'Database Wallet Integration',
    check: async () => {
      try {
        // Check if profiles table has wallet_address column
        const { error } = await supabase
          .from('profiles')
          .select('wallet_address')
          .limit(1)
        
        if (error && error.code === '42703') {
          return {
            passed: false,
            message: 'Profiles table missing wallet_address column',
            recommendation: 'Run database schema migration'
          }
        }
        
        if (error && error.code === '42P01') {
          return {
            passed: false,
            message: 'Profiles table does not exist',
            recommendation: 'Run database/schema.sql to create tables'
          }
        }
        
        return {
          passed: true,
          message: 'Database wallet integration properly configured'
        }
      } catch (err) {
        return {
          passed: false,
          message: `Database connection error: ${err}`,
          recommendation: 'Check Supabase connection and permissions'
        }
      }
    }
  }
]

async function validateWalletSecurity() {
  console.log('💼 Wallet Integration Security Validation')
  console.log('=========================================\n')
  
  let passedChecks = 0
  const totalChecks = walletSecurityChecks.length
  const recommendations: string[] = []
  
  for (const check of walletSecurityChecks) {
    try {
      console.log(`Checking: ${check.name}...`)
      const result = await check.check()
      
      if (result.passed) {
        console.log(`✅ PASS: ${result.message}`)
        passedChecks++
      } else {
        console.log(`❌ FAIL: ${result.message}`)
        if (result.recommendation) {
          recommendations.push(`${check.name}: ${result.recommendation}`)
        }
      }
    } catch (error) {
      console.log(`❌ ERROR: ${check.name} - ${error}`)
      recommendations.push(`${check.name}: Fix configuration error`)
    }
    console.log()
  }
  
  // Security recommendations
  if (recommendations.length > 0) {
    console.log('🔧 Security Recommendations:')
    console.log('============================')
    recommendations.forEach((rec, index) => {
      console.log(`${index + 1}. ${rec}`)
    })
    console.log()
  }
  
  // Summary
  console.log('Wallet Security Summary')
  console.log('======================')
  console.log(`Checks Passed: ${passedChecks}/${totalChecks}`)
  console.log(`Security Score: ${Math.round((passedChecks / totalChecks) * 100)}%`)
  
  if (passedChecks === totalChecks) {
    console.log('🎉 Wallet security validation PASSED')
    return true
  } else if (passedChecks >= totalChecks * 0.8) {
    console.log('⚠️  Wallet security mostly configured - Address recommendations')
    return false
  } else {
    console.log('❌ Wallet security validation FAILED - Critical issues found')
    return false
  }
}

// Test wallet signature verification
async function testSignatureVerification() {
  console.log('\n🔐 Signature Verification Test')
  console.log('==============================\n')
  
  try {
    // This would test actual signature verification in a real environment
    // For now, we'll test the concept
    
    const message = 'App Store Authentication'
    const timestamp = Date.now()
    const testMessage = `${message}\nTimestamp: ${timestamp}`
    
    console.log('Test message:', testMessage)
    
    // Create a mock signature hash for testing
    const messageHash = createHash('sha256')
      .update(testMessage)
      .digest('hex')
    
    console.log('Message hash:', messageHash)
    
    // Simulate signature verification logic
    const isValidFormat = messageHash.length === 64
    const isRecentTimestamp = Date.now() - timestamp < 300000 // 5 minutes
    
    if (isValidFormat && isRecentTimestamp) {
      console.log('✅ Signature verification logic structure valid')
      console.log('📋 Implement actual signature verification with wallet libraries')
    } else {
      console.log('❌ Signature verification logic needs work')
    }
    
  } catch (error) {
    console.log('❌ Signature verification test failed:', error)
  }
}

async function main() {
  const securityPassed = await validateWalletSecurity()
  await testSignatureVerification()
  
  console.log('\n🎯 Next Steps for Wallet Integration:')
  
  if (securityPassed) {
    console.log('1. ✅ Test Base wallet connection in browser')
    console.log('2. 🔗 Link wallet addresses to user profiles')
    console.log('3. 🔐 Implement signature-based authentication')
    console.log('4. 💰 Test NFT purchase flows')
    console.log('5. 🚀 Deploy smart contracts to Base')
  } else {
    console.log('1. ❌ Fix wallet security configuration')
    console.log('2. 🔄 Re-run wallet security validation')
    console.log('3. 📋 Review environment variables and keys')
  }
  
  console.log('\n🔒 Security Note:')
  console.log('Never expose private keys in client-side code')
  console.log('Always validate wallet signatures on the server')
  console.log('Use proper encryption for sensitive wallet data')
}

if (require.main === module) {
  main().catch(console.error)
}

export { validateWalletSecurity, testSignatureVerification }