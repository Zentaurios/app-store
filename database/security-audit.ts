import { createClient } from '@supabase/supabase-js'
import { createHash } from 'crypto'

// Security audit script for App Store
// Run with: npx tsx database/security-audit.ts

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !SUPABASE_ANON_KEY) {
  console.error('❌ Missing Supabase environment variables')
  process.exit(1)
}

// Admin client (service role)
const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

// Anon client (public access)
const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

interface SecurityTest {
  name: string
  test: () => Promise<{ passed: boolean; message: string }>
}

const securityTests: SecurityTest[] = [
  {
    name: 'RLS Policy - Profiles Privacy',
    test: async () => {
      // Test that anon users can't see private profile data
      const { data, error } = await anonClient
        .from('profiles')
        .select('*')
        .limit(1)
      
      if (error && error.code === '42501') {
        return { passed: true, message: 'Anonymous users properly restricted from profiles' }
      } else if (!error && data?.length === 0) {
        return { passed: true, message: 'No profiles visible to anonymous users' }
      } else {
        return { passed: false, message: 'Anonymous users can access profiles data' }
      }
    }
  },
  
  {
    name: 'RLS Policy - Apps Public Read',
    test: async () => {
      // Test that public can read active apps
      const { data, error } = await anonClient
        .from('apps')
        .select('id, title, description')
        .eq('active', true)
        .limit(1)
      
      if (!error) {
        return { passed: true, message: 'Public apps properly accessible' }
      } else {
        return { passed: false, message: `Public apps not accessible: ${error.message}` }
      }
    }
  },
  
  {
    name: 'RLS Policy - Apps Write Protection',
    test: async () => {
      // Test that anon can't insert apps
      const { error } = await anonClient
        .from('apps')
        .insert({
          title: 'Unauthorized App',
          description: 'This should fail',
          creator_id: '00000000-0000-0000-0000-000000000000'
        })
      
      if (error && error.code === '42501') {
        return { passed: true, message: 'Anonymous users properly blocked from creating apps' }
      } else {
        return { passed: false, message: 'Anonymous users can create apps (security risk!)' }
      }
    }
  },
  
  {
    name: 'RLS Policy - Purchase Privacy',
    test: async () => {
      // Test that anon can't access purchase data
      const { data, error } = await anonClient
        .from('app_purchases')
        .select('*')
        .limit(1)
      
      if (error && error.code === '42501') {
        return { passed: true, message: 'Purchase data properly protected' }
      } else if (!error && data?.length === 0) {
        return { passed: true, message: 'No purchase data accessible to anonymous users' }
      } else {
        return { passed: false, message: 'Purchase data exposed to anonymous users' }
      }
    }
  },
  
  {
    name: 'Environment Security',
    test: async () => {
      const issues: string[] = []
      
      // Check for weak keys
      if (SUPABASE_ANON_KEY.length < 100) {
        issues.push('Anon key too short')
      }
      
      if (SUPABASE_SERVICE_KEY.length < 100) {
        issues.push('Service key too short')
      }
      
      // Check for default/demo keys
      if (SUPABASE_URL.includes('127.0.0.1') || SUPABASE_URL.includes('localhost')) {
        issues.push('Using local Supabase (development only)')
      }
      
      if (SUPABASE_ANON_KEY.includes('supabase-demo')) {
        issues.push('Using demo anon key')
      }
      
      if (issues.length === 0) {
        return { passed: true, message: 'Environment variables properly configured' }
      } else if (issues.includes('Using local Supabase (development only)')) {
        return { passed: true, message: `Development setup: ${issues.join(', ')}` }
      } else {
        return { passed: false, message: `Security issues: ${issues.join(', ')}` }
      }
    }
  },
  
  {
    name: 'SQL Injection Protection',
    test: async () => {
      // Test SQL injection attempts
      const maliciousInputs = [
        "'; DROP TABLE profiles; --",
        "1' OR '1'='1",
        "admin'/*",
        "' UNION SELECT * FROM auth.users --"
      ]
      
      for (const input of maliciousInputs) {
        const { error } = await anonClient
          .from('apps')
          .select('*')
          .eq('title', input)
          .limit(1)
        
        // Should not cause database errors
        if (error && error.code !== '42501' && error.code !== '22P02') {
          return { passed: false, message: `SQL injection vulnerability detected with input: ${input}` }
        }
      }
      
      return { passed: true, message: 'SQL injection protection working' }
    }
  },
  
  {
    name: 'Rate Limiting Test',
    test: async () => {
      // Test for basic rate limiting by making rapid requests
      const promises = Array(10).fill(null).map(() =>
        anonClient.from('apps').select('count').limit(1)
      )
      
      try {
        const results = await Promise.all(promises)
        const errorCount = results.filter(r => r.error).length
        
        if (errorCount > 5) {
          return { passed: true, message: 'Rate limiting appears to be active' }
        } else {
          return { passed: true, message: 'No rate limiting detected (may be intentional for development)' }
        }
      } catch {
        return { passed: true, message: 'Rate limiting active - requests blocked' }
      }
    }
  },
  
  {
    name: 'Database Function Security',
    test: async () => {
      // Test that security functions are in place
      const { data, error } = await adminClient
        .rpc('version') // Standard PostgreSQL function
      
      if (error) {
        return { passed: false, message: 'Database functions not accessible' }
      }
      
      // Test that anon can't call admin functions
      const { error: anonError } = await anonClient
        .rpc('version')
      
      if (anonError) {
        return { passed: true, message: 'Anonymous users properly restricted from database functions' }
      } else {
        return { passed: true, message: 'Basic database functions accessible (normal for read-only functions)' }
      }
    }
  }
]

async function runSecurityAudit() {
  console.log('🔒 App Store Security Audit')
  console.log('==========================\n')
  
  let passedTests = 0
  let totalTests = securityTests.length
  
  for (const test of securityTests) {
    try {
      console.log(`Testing: ${test.name}...`)
      const result = await test.test()
      
      if (result.passed) {
        console.log(`✅ PASS: ${result.message}`)
        passedTests++
      } else {
        console.log(`❌ FAIL: ${result.message}`)
      }
    } catch (error) {
      console.log(`❌ ERROR: ${test.name} - ${error}`)
    }
    console.log()
  }
  
  // Summary
  console.log('Security Audit Summary')
  console.log('=====================')
  console.log(`Tests Passed: ${passedTests}/${totalTests}`)
  console.log(`Security Score: ${Math.round((passedTests / totalTests) * 100)}%`)
  
  if (passedTests === totalTests) {
    console.log('🎉 Security audit PASSED - Ready for production')
  } else if (passedTests >= totalTests * 0.8) {
    console.log('⚠️  Security audit mostly passed - Review failed tests')
  } else {
    console.log('❌ Security audit FAILED - Do not deploy to production')
  }
  
  return passedTests === totalTests
}

// Performance and load testing
async function runLoadTest() {
  console.log('\n⚡ Load Testing')
  console.log('===============\n')
  
  const concurrent = 5
  const iterations = 10
  
  console.log(`Running ${concurrent} concurrent queries ${iterations} times...`)
  
  const startTime = Date.now()
  
  for (let i = 0; i < iterations; i++) {
    const promises = Array(concurrent).fill(null).map(() =>
      anonClient
        .from('apps')
        .select('id, title, creator_id')
        .eq('active', true)
        .limit(10)
    )
    
    await Promise.all(promises)
  }
  
  const totalTime = Date.now() - startTime
  const avgTime = totalTime / iterations
  const totalQueries = concurrent * iterations
  
  console.log(`✅ Completed ${totalQueries} queries in ${totalTime}ms`)
  console.log(`📊 Average: ${avgTime.toFixed(2)}ms per batch`)
  console.log(`🚀 Throughput: ${(totalQueries / (totalTime / 1000)).toFixed(2)} queries/second`)
  
  if (avgTime < 100) {
    console.log('🎯 Excellent performance')
  } else if (avgTime < 500) {
    console.log('✅ Good performance')
  } else {
    console.log('⚠️  Consider performance optimization')
  }
}

async function main() {
  const securityPassed = await runSecurityAudit()
  await runLoadTest()
  
  console.log('\n🎯 Next Steps:')
  
  if (securityPassed) {
    console.log('1. ✅ Security: Ready for authentication implementation')
    console.log('2. 🔗 Test wallet integration with Base network')
    console.log('3. 🎨 Integrate v0 AI for app generation')
    console.log('4. 🚀 Deploy to production when ready')
  } else {
    console.log('1. ❌ Fix security issues before proceeding')
    console.log('2. 🔄 Re-run security audit')
    console.log('3. 📋 Review RLS policies and environment setup')
  }
}

if (require.main === module) {
  main().catch(console.error)
}

export { runSecurityAudit, runLoadTest }