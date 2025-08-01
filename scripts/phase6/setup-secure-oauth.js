#!/usr/bin/env node

/**
 * Secure OAuth Environment Setup
 * 
 * This script helps you configure OAuth environment variables
 * with proper security controls for Phase 6.
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

function generateSecureMasterKey() {
  return crypto.randomBytes(32).toString('hex');
}

function validateMasterKey(key) {
  return /^[a-f0-9]{64,}$/i.test(key);
}

async function setupSecureOAuthEnvironment() {
  console.log('🔐 Secure OAuth Environment Setup for Phase 6\n');
  console.log('This script will configure secure OAuth credentials with encryption.\n');

  // Check if .env.local exists
  const envPath = path.join(process.cwd(), '.env.local');
  let envContent = '';
  
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
    console.log('✅ Found existing .env.local file\n');
  } else {
    console.log('📝 Creating new .env.local file\n');
  }

  // Check current configuration
  const hasOAuthKey = envContent.includes('OAUTH_MASTER_KEY');
  const hasGitHub = envContent.includes('GITHUB_CLIENT_ID') && envContent.includes('GITHUB_CLIENT_SECRET');
  const hasVercel = envContent.includes('VERCEL_CLIENT_ID') && envContent.includes('VERCEL_CLIENT_SECRET');

  if (hasOAuthKey && hasGitHub && hasVercel) {
    console.log('✅ OAuth credentials already configured!');
    
    const update = await question('🔄 Do you want to update the configuration? (y/N): ');
    if (update.toLowerCase() !== 'y') {
      console.log('\n👋 Exiting without changes');
      rl.close();
      return;
    }
  }

  console.log('🔑 Step 1: OAuth Master Key (for token encryption)');
  console.log('This key encrypts all OAuth tokens in the database.\n');

  let masterKey = '';
  const useExisting = hasOAuthKey && await question('Use existing OAUTH_MASTER_KEY? (Y/n): ');
  
  if (useExisting.toLowerCase() !== 'n' && hasOAuthKey) {
    // Extract existing key
    const match = envContent.match(/OAUTH_MASTER_KEY=([a-f0-9]+)/i);
    if (match && validateMasterKey(match[1])) {
      masterKey = match[1];
      console.log('✅ Using existing master key');
    }
  }
  
  if (!masterKey) {
    const generateNew = await question('Generate new secure master key? (Y/n): ');
    if (generateNew.toLowerCase() !== 'n') {
      masterKey = generateSecureMasterKey();
      console.log('✅ Generated new 256-bit master key');
    } else {
      do {
        masterKey = await question('Enter 64-character hex master key: ');
        if (!validateMasterKey(masterKey)) {
          console.log('❌ Invalid key. Must be 64+ hex characters.');
          console.log('💡 Generate with: node -e "console.log(crypto.randomBytes(32).toString(\'hex\'))"');
        }
      } while (!validateMasterKey(masterKey));
    }
  }

  console.log('\n📋 Step 2: OAuth Application Setup');
  console.log('\n1. GitHub OAuth App:');
  console.log('   • Go to: https://github.com/settings/applications/new');
  console.log('   • Application name: Multi-Platform App Creator');
  console.log('   • Homepage URL: http://localhost:3000');
  console.log('   • Authorization callback URL: http://localhost:3000/api/auth/github/callback');

  console.log('\n2. Vercel Integration:');
  console.log('   • Go to: https://vercel.com/dashboard/integrations/console');
  console.log('   • Create Integration: Multi-Platform App Creator');
  console.log('   • Redirect URL: http://localhost:3000/api/auth/vercel/callback');
  console.log('   • Scopes: user:read, project:read, project:write, deployment:read, deployment:write');

  console.log('\n' + '='.repeat(60));

  // Collect OAuth credentials
  console.log('\n🐱 GitHub OAuth Configuration:');
  const githubClientId = await question('GitHub Client ID: ');
  const githubClientSecret = await question('GitHub Client Secret: ');

  console.log('\n▲ Vercel OAuth Configuration:');
  const vercelClientId = await question('Vercel Client ID: ');
  const vercelClientSecret = await question('Vercel Client Secret: ');

  // Validate inputs
  if (!githubClientId || !githubClientSecret || !vercelClientId || !vercelClientSecret) {
    console.log('\n❌ All OAuth credentials are required. Exiting...');
    rl.close();
    return;
  }

  // Update environment file
  let newEnvContent = envContent;

  // Remove existing OAuth variables
  newEnvContent = newEnvContent.replace(/^OAUTH_MASTER_KEY=.*$/gm, '');
  newEnvContent = newEnvContent.replace(/^GITHUB_CLIENT_ID=.*$/gm, '');
  newEnvContent = newEnvContent.replace(/^GITHUB_CLIENT_SECRET=.*$/gm, '');
  newEnvContent = newEnvContent.replace(/^VERCEL_CLIENT_ID=.*$/gm, '');
  newEnvContent = newEnvContent.replace(/^VERCEL_CLIENT_SECRET=.*$/gm, '');

  // Add secure OAuth section
  if (!newEnvContent.includes('# Secure OAuth Configuration')) {
    newEnvContent += '\n# Secure OAuth Configuration\n# ===========================\n';
  }

  const secureOAuthSection = `
# CRITICAL: OAuth master key for token encryption (NEVER commit!)
OAUTH_MASTER_KEY=${masterKey}

# GitHub OAuth (for repository integration)
GITHUB_CLIENT_ID=${githubClientId}
GITHUB_CLIENT_SECRET=${githubClientSecret}

# Vercel OAuth (for deployment management)
VERCEL_CLIENT_ID=${vercelClientId}
VERCEL_CLIENT_SECRET=${vercelClientSecret}

# Optional: Token rotation policy
OAUTH_TOKEN_ROTATION_DAYS=30
OAUTH_MAX_ACCESS_COUNT=1000
`;

  newEnvContent += secureOAuthSection;

  // Clean up multiple newlines
  newEnvContent = newEnvContent.replace(/\n{3,}/g, '\n\n');

  // Write updated environment file
  try {
    fs.writeFileSync(envPath, newEnvContent);
    console.log('\n✅ Secure environment file updated successfully!');
    console.log(`📁 File location: ${envPath}`);
    
    console.log('\n🔐 Security Configuration Summary:');
    console.log(`• Master Key: ${masterKey.substring(0, 8)}... (${masterKey.length} chars)`);
    console.log(`• GitHub Client ID: ${githubClientId.substring(0, 8)}...`);
    console.log(`• Vercel Client ID: ${vercelClientId.substring(0, 8)}...`);

    console.log('\n🚀 Next Steps:');
    console.log('1. Run secure migration: Execute database/secure-phase6-migration.sql');
    console.log('2. Validate setup: npx tsx scripts/phase6/validate-secure-migration.ts');
    console.log('3. Start development server: npm run dev');
    console.log('4. Test OAuth flows at: http://localhost:3000/create');

    console.log('\n🔒 Security Reminders:');
    console.log('• NEVER commit .env.local to version control');
    console.log('• OAuth tokens are now encrypted in database');
    console.log('• All token access is audited');
    console.log('• Use HTTPS in production');
    console.log('• Rotate master key periodically');

    console.log('\n⚠️  Production Notes:');
    console.log('• Consider using HashiCorp Vault or AWS KMS');
    console.log('• Set up automated key rotation');
    console.log('• Monitor security audit logs');
    console.log('• Implement rate limiting on OAuth endpoints');

  } catch (error) {
    console.error('\n❌ Failed to update environment file:', error);
    console.error('Please check file permissions and try again.');
  }

  rl.close();
}

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n👋 Setup cancelled');
  rl.close();
  process.exit(0);
});

// Validate Node.js version
const nodeVersion = process.versions.node;
const majorVersion = parseInt(nodeVersion.split('.')[0]);
if (majorVersion < 16) {
  console.error('❌ Node.js 16+ required. Current version:', nodeVersion);
  process.exit(1);
}

setupSecureOAuthEnvironment().catch(error => {
  console.error('💥 Setup failed:', error);
  process.exit(1);
});
