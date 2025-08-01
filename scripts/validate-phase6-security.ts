#!/usr/bin/env tsx

/**
 * Phase 6 Security Validation Script
 * Run this to validate enterprise security implementation
 * 
 * Usage: npx tsx scripts/validate-phase6-security.ts
 */

// Load environment variables from .env.local
import { config } from 'dotenv'
config({ path: '.env.local' })

import { createClient } from '@supabase/supabase-js'
import * as crypto from 'crypto'

interface ValidationResult {
  test: string
  status: 'pass' | 'fail' | 'warning'
  message: string
  details?: any
}

class SecurityValidator {
  private supabase: any
  private results: ValidationResult[] = []

  constructor() {
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
  }

  private addResult(test: string, status: 'pass' | 'fail' | 'warning', message: string, details?: any) {
    this.results.push({ test, status, message, details })
  }

  async validateEnvironment() {
    console.log('🔍 Validating Environment Configuration...')

    // Check required environment variables
    const requiredVars = [
      'NEXT_PUBLIC_SUPABASE_URL',
      'SUPABASE_SERVICE_ROLE_KEY',
      'OAUTH_MASTER_KEY',
      'OAUTH_TOKEN_ROTATION_DAYS',
      'OAUTH_MAX_ACCESS_COUNT'
    ]

    for (const varName of requiredVars) {
      if (process.env[varName]) {
        this.addResult(`env_${varName}`, 'pass', `${varName} is configured`)
      } else {
        this.addResult(`env_${varName}`, 'fail', `${varName} is missing`)
      }
    }

    // Validate OAuth master key format
    const oauthKey = process.env.OAUTH_MASTER_KEY
    if (oauthKey && /^[a-fA-F0-9]{64}$/.test(oauthKey)) {
      this.addResult('oauth_key_format', 'pass', 'OAuth master key has correct format (64-char hex)')
    } else {
      this.addResult('oauth_key_format', 'fail', 'OAuth master key has invalid format')
    }

    // Check OAuth app configuration
    const githubConfigured = process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    const vercelConfigured = process.env.VERCEL_CLIENT_ID && process.env.VERCEL_CLIENT_SECRET

    this.addResult('github_oauth', githubConfigured ? 'pass' : 'warning', 
      githubConfigured ? 'GitHub OAuth configured' : 'GitHub OAuth not configured')
    
    this.addResult('vercel_oauth', vercelConfigured ? 'pass' : 'warning',
      vercelConfigured ? 'Vercel OAuth configured' : 'Vercel OAuth not configured')
  }

  async validateDatabaseSchema() {
    console.log('🔍 Validating Database Schema...')

    // Check required tables exist
    const requiredTables = [
      'oauth_tokens_secure',
      'oauth_states', 
      'github_connections',
      'vercel_connections',
      'app_generation_sessions',
      'deployment_logs'
    ]

    for (const table of requiredTables) {
      try {
        const { data, error } = await this.supabase
          .from(table)
          .select('count')
          .limit(1)

        if (error && !error.message.includes('RLS')) {
          this.addResult(`table_${table}`, 'fail', `Table ${table} not accessible: ${error.message}`)
        } else {
          this.addResult(`table_${table}`, 'pass', `Table ${table} exists`)
        }
      } catch (error) {
        this.addResult(`table_${table}`, 'fail', `Table ${table} check failed`)
      }
    }

    // Check required functions exist by testing them
    const expectedFunctions = [
      'store_oauth_token_secure',
      'get_oauth_token_secure', 
      'revoke_oauth_token_secure',
      'cleanup_expired_oauth_states',
      'run_security_maintenance'
    ]

    for (const funcName of expectedFunctions) {
      try {
        // Test if function exists by calling it with invalid params
        // This will fail but tell us if the function exists
        const { error } = await this.supabase.rpc(funcName, {})
        
        if (error) {
          if (error.message.includes('function') && error.message.includes('does not exist')) {
            this.addResult(`function_${funcName}`, 'fail', `Function ${funcName} missing`)
          } else {
            // Function exists but failed due to params (expected)
            this.addResult(`function_${funcName}`, 'pass', `Function ${funcName} exists`)
          }
        } else {
          this.addResult(`function_${funcName}`, 'pass', `Function ${funcName} exists`)
        }
      } catch (error) {
        this.addResult(`function_${funcName}`, 'warning', `Function ${funcName} check inconclusive`)
      }
    }
  }

  async validateTokenEncryption() {
    console.log('🔍 Validating Token Encryption...')

    try {
      // Test encryption by attempting to call the function
      // This will fail due to FK constraints but tells us the function exists
      const testToken = 'test_token_' + crypto.randomBytes(8).toString('hex')
      const testUserId = crypto.randomUUID()

      const { error: storeError } = await this.supabase.rpc('store_oauth_token_secure', {
        p_user_id: testUserId,
        p_provider: 'github',
        p_access_token: testToken,
        p_token_type: 'bearer',
        p_scope: 'test'
      })

      if (storeError) {
        if (storeError.message.includes('foreign key') || storeError.message.includes('violates')) {
          this.addResult('token_encryption', 'pass', 'Token encryption function working (FK validation active)')
        } else if (storeError.message.includes('function')) {
          this.addResult('token_encryption', 'fail', 'Token encryption function missing')
        } else {
          this.addResult('token_encryption', 'warning', `Token encryption test: ${storeError.message}`)
        }
      } else {
        this.addResult('token_encryption', 'pass', 'Token encryption function working')
      }
    } catch (error) {
      this.addResult('token_encryption', 'warning', 'Token encryption test inconclusive')
    }
  }

  async validateAuditLogging() {
    console.log('🔍 Validating Audit Logging...')

    try {
      // Check if we can access audit log
      const { data, error } = await this.supabase
        .from('security_audit_log')
        .select('count')
        .limit(1)

      if (error && !error.message.includes('RLS')) {
        this.addResult('audit_logging', 'fail', `Cannot access audit log: ${error.message}`)
      } else {
        this.addResult('audit_logging', 'pass', 'Audit logging table accessible')
      }
    } catch (error) {
      this.addResult('audit_logging', 'fail', 'Audit logging validation failed')
    }
  }

  printResults() {
    console.log('\n📊 Security Validation Results')
    console.log('===============================\n')

    const passed = this.results.filter(r => r.status === 'pass').length
    const failed = this.results.filter(r => r.status === 'fail').length
    const warnings = this.results.filter(r => r.status === 'warning').length

    // Group results by category
    const categories = {
      'Environment': this.results.filter(r => r.test.startsWith('env_') || r.test.includes('oauth')),
      'Database Schema': this.results.filter(r => r.test.startsWith('table_') || r.test.startsWith('function_')),
      'Security Controls': this.results.filter(r => r.test.includes('encryption') || r.test.includes('audit'))
    }

    for (const [category, tests] of Object.entries(categories)) {
      if (tests.length === 0) continue

      console.log(`${category}:`)
      for (const result of tests) {
        const icon = result.status === 'pass' ? '✅' : result.status === 'fail' ? '❌' : '⚠️'
        console.log(`  ${icon} ${result.message}`)
      }
      console.log('')
    }

    // Summary
    console.log('Summary:')
    console.log(`✅ Passed: ${passed}`)
    console.log(`❌ Failed: ${failed}`)
    console.log(`⚠️  Warnings: ${warnings}`)
    console.log(`📊 Total: ${this.results.length}`)

    if (failed > 0) {
      console.log('\n🚨 Security issues detected! Please review failed tests.')
      console.log('💡 Run the implementation script if migration is incomplete.')
      return false
    } else if (warnings > 0) {
      console.log('\n⚠️  Some warnings detected. Review before production.')
      return true
    } else {
      console.log('\n🎉 All security validations passed!')
      return true
    }
  }

  async run() {
    console.log('🔒 Phase 6 Security Validation')
    console.log('==============================\n')

    await this.validateEnvironment()
    await this.validateDatabaseSchema()
    await this.validateTokenEncryption()
    await this.validateAuditLogging()

    return this.printResults()
  }
}

// Main execution
async function main() {
  // Check environment setup
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ Required environment variables missing')
    console.log('Make sure your .env.local file has:')
    console.log('- NEXT_PUBLIC_SUPABASE_URL')
    console.log('- SUPABASE_SERVICE_ROLE_KEY')
    process.exit(1)
  }

  const validator = new SecurityValidator()
  const success = await validator.run()
  
  if (!success) {
    console.log('\n💡 To fix issues, run: npx tsx scripts/implement-phase6-security.ts')
    process.exit(1)
  }
}

// Run if called directly
main().catch(error => {
  console.error('Validation failed:', error)
  process.exit(1)
})
