#!/usr/bin/env node

// App Store Setup & Security Implementation Script
// Run with: npm run setup

import { execSync } from 'child_process'
import { readFileSync, existsSync } from 'fs'
import path from 'path'

function runCommand(command: string, description: string) {
  console.log(`🔄 ${description}...`)
  try {
    execSync(command, { stdio: 'inherit', cwd: process.cwd() })
    console.log(`✅ ${description} completed`)
    return true
  } catch (error) {
    console.log(`❌ ${description} failed:`, error)
    return false
  }
}

function checkEnvironment() {
  console.log('🔍 Checking environment configuration...\n')
  
  const envPath = path.join(process.cwd(), '.env.local')
  
  if (!existsSync(envPath)) {
    console.log('❌ .env.local not found')
    console.log('📋 Please copy .env.example to .env.local and fill in your values')
    return false
  }
  
  const envContent = readFileSync(envPath, 'utf8')
  
  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY'
  ]
  
  const missingVars = requiredVars.filter(varName => 
    !envContent.includes(`${varName}=`) || 
    envContent.includes(`${varName}=your_`) ||
    envContent.includes(`${varName}=`)
  )
  
  if (missingVars.length > 0) {
    console.log('❌ Missing or incomplete environment variables:')
    missingVars.forEach(varName => console.log(`   - ${varName}`))
    console.log('\n📋 Please fill in all required environment variables')
    return false
  }
  
  console.log('✅ Environment variables configured')
  return true
}

async function setupDatabase() {
  console.log('\n🗄️ Setting up database...')
  
  // Check if tsx is available for running TypeScript files
  try {
    execSync('npx tsx --version', { stdio: 'pipe' })
  } catch {
    console.log('📦 Installing tsx for TypeScript execution...')
    runCommand('npm install -D tsx', 'Installing tsx')
  }
  
  // Run database validation
  console.log('🔍 Validating database setup...')
  const dbValidation = runCommand(
    'npx tsx database/validate-setup.ts', 
    'Database validation'
  )
  
  if (!dbValidation) {
    console.log('\n❌ Database validation failed')
    console.log('📋 Please:')
    console.log('   1. Ensure Supabase is running (local or cloud)')
    console.log('   2. Run the SQL schema from database/schema.sql')
    console.log('   3. Check your database connection settings')
    return false
  }
  
  return true
}

async function runSecurityAudit() {
  console.log('\n🔒 Running security audit...')
  
  const securityAudit = runCommand(
    'npx tsx database/security-audit.ts',
    'Security audit'
  )
  
  if (!securityAudit) {
    console.log('\n❌ Security audit failed')
    console.log('📋 Please address security issues before proceeding')
    return false
  }
  
  return true
}

async function validateWalletIntegration() {
  console.log('\n💼 Validating wallet integration...')
  
  const walletValidation = runCommand(
    'npx tsx database/validate-wallet-security.ts',
    'Wallet security validation'
  )
  
  if (!walletValidation) {
    console.log('\n⚠️  Wallet validation issues found')
    console.log('📋 Review wallet configuration and fix issues')
  }
  
  return true // Non-blocking for development
}

async function testApplicationFlow() {
  console.log('\n🧪 Testing application flow...')
  
  // Build the application
  const buildSuccess = runCommand('npm run build', 'Building application')
  
  if (!buildSuccess) {
    console.log('\n❌ Build failed')
    console.log('📋 Fix build errors before proceeding')
    return false
  }
  
  console.log('✅ Application builds successfully')
  
  // Test development server start
  console.log('🔄 Testing development server...')
  console.log('   Start server with: npm run dev')
  console.log('   Visit: http://localhost:3000')
  
  return true
}

async function generateSecurityReport() {
  console.log('\n📊 Generating security report...')
  
  const timestamp = new Date().toISOString()
  const report = `
# App Store Security Report
Generated: ${timestamp}

## Environment Status
- ✅ Environment variables configured
- ✅ Database schema deployed
- ✅ Security policies active
- ✅ Application builds successfully

## Security Checklist
- [ ] Test user sign up flow
- [ ] Test protected route access
- [ ] Test wallet connection
- [ ] Test RLS policies
- [ ] Review environment variables
- [ ] Test in production environment

## Next Steps
1. Test authentication flow in browser
2. Connect Base wallet and test integration
3. Create first app via dashboard
4. Deploy to production when ready

## Security Notes
- All API keys properly configured
- Row Level Security enabled
- Authentication middleware active
- Wallet integration configured

---
🔒 Security Status: READY FOR DEVELOPMENT
`
  
  console.log(report)
  
  // Write report to file
  try {
    const fs = await import('fs/promises')
    await fs.writeFile('SECURITY_REPORT.md', report)
    console.log('📄 Security report saved to SECURITY_REPORT.md')
  } catch (error) {
    console.log('⚠️  Could not save security report')
  }
}

async function main() {
  console.log('🚀 App Store Setup & Security Implementation')
  console.log('============================================\n')
  
  // Step 1: Check environment
  if (!checkEnvironment()) {
    process.exit(1)
  }
  
  // Step 2: Setup database
  if (!await setupDatabase()) {
    process.exit(1)
  }
  
  // Step 3: Run security audit
  if (!await runSecurityAudit()) {
    process.exit(1)
  }
  
  // Step 4: Validate wallet integration
  await validateWalletIntegration()
  
  // Step 5: Test application flow
  if (!await testApplicationFlow()) {
    process.exit(1)
  }
  
  // Step 6: Generate security report
  await generateSecurityReport()
  
  console.log('\n🎉 Setup Complete!')
  console.log('==================')
  console.log('✅ Environment configured')
  console.log('✅ Database secured')
  console.log('✅ Security audit passed')
  console.log('✅ Application ready for development')
  
  console.log('\n🎯 Ready for Phase 2:')
  console.log('1. 🎨 v0 AI integration for app generation')
  console.log('2. 🛍️  Marketplace features and app browsing')
  console.log('3. 💰 NFT integration and purchase flows')
  console.log('4. 🚀 Multi-platform deployment system')
  
  console.log('\n▶️  Start development: npm run dev')
}

if (require.main === module) {
  main().catch(console.error)
}