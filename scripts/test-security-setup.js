#!/usr/bin/env node

/**
 * Security Setup Validation Script
 * Verifies that all security components are properly configured
 */

const fs = require('fs');
const path = require('path');

console.log('🔐 Testing Base App Store Security Setup...\n');

// Test 1: Check environment variables
console.log('1️⃣ Checking environment variables...');
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  const requiredVars = [
    'NEXT_PUBLIC_SUPABASE_URL',
    'NEXT_PUBLIC_SUPABASE_ANON_KEY', 
    'SUPABASE_SERVICE_ROLE_KEY'
  ];
  
  const missing = requiredVars.filter(varName => !envContent.includes(varName));
  
  if (missing.length === 0) {
    console.log('✅ All required environment variables found');
  } else {
    console.log('❌ Missing environment variables:', missing.join(', '));
  }
} else {
  console.log('❌ .env.local file not found');
}

// Test 2: Check security files exist
console.log('\n2️⃣ Checking security component files...');
const securityFiles = [
  'src/lib/security/device-fingerprint.ts',
  'src/utils/enhanced-wallet-auth.ts',
  'src/app/actions/enhanced-wallet-auth.ts',
  'src/components/security/security-settings.tsx',
  'src/components/wallet/wallet-button-enhanced.tsx',
  'src/app/(auth)/dashboard/security/page.tsx',
  'database/security-alignment-migration.sql'
];

let allFilesExist = true;
securityFiles.forEach(file => {
  if (fs.existsSync(path.join(process.cwd(), file))) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - NOT FOUND`);
    allFilesExist = false;
  }
});

// Test 3: Check package.json dependencies
console.log('\n3️⃣ Checking security dependencies...');
const packageJsonPath = path.join(process.cwd(), 'package.json');
if (fs.existsSync(packageJsonPath)) {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
  
  const requiredDeps = [
    '@radix-ui/react-switch',
    '@supabase/supabase-js',
    'viem',
    'wagmi',
    '@coinbase/onchainkit'
  ];
  
  const missingDeps = requiredDeps.filter(dep => !deps[dep]);
  
  if (missingDeps.length === 0) {
    console.log('✅ All security dependencies installed');
  } else {
    console.log('❌ Missing dependencies:', missingDeps.join(', '));
    console.log('💡 Run: npm install ' + missingDeps.join(' '));
  }
} else {
  console.log('❌ package.json not found');
}

// Test 4: Check migration file content
console.log('\n4️⃣ Checking database migration...');
const migrationPath = path.join(process.cwd(), 'database/security-alignment-migration.sql');
if (fs.existsSync(migrationPath)) {
  const migrationContent = fs.readFileSync(migrationPath, 'utf8');
  
  const requiredTables = ['security_devices', 'security_events'];
  const requiredFunctions = ['get_user_security_summary', 'upsert_device_fingerprint'];
  
  const tablesFound = requiredTables.filter(table => 
    migrationContent.includes(`CREATE TABLE IF NOT EXISTS public.${table}`)
  );
  
  const functionsFound = requiredFunctions.filter(func => 
    migrationContent.includes(`CREATE OR REPLACE FUNCTION ${func}`)
  );
  
  console.log(`✅ Tables: ${tablesFound.join(', ')}`);
  console.log(`✅ Functions: ${functionsFound.join(', ')}`);
  
  if (tablesFound.length === requiredTables.length && functionsFound.length === requiredFunctions.length) {
    console.log('✅ Migration file contains all required components');
  } else {
    console.log('⚠️ Migration file may be incomplete');
  }
} else {
  console.log('❌ Security migration file not found');
}

// Summary
console.log('\n🎯 Security Setup Summary:');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

if (allFilesExist) {
  console.log('✅ All security components are present');
  console.log('');
  console.log('📋 Next Steps:');
  console.log('1. Run the security migration in Supabase SQL Editor');
  console.log('2. Start your dev server: npm run dev');
  console.log('3. Test wallet connection at http://localhost:3000');
  console.log('4. Visit security dashboard at /dashboard/security');
  console.log('5. Enable device fingerprinting and test features');
  console.log('');
  console.log('🔗 Migration file location:');
  console.log('   database/security-alignment-migration.sql');
  console.log('');
  console.log('🎉 Your security system is ready for testing!');
} else {
  console.log('❌ Some security components are missing');
  console.log('📝 Please check the missing files above');
}

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
