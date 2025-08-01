// Environment validation script for fortress security
const fs = require('fs');
const path = require('path');

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function validateEnvironment() {
  log('🔍 Validating Fortress Security Environment Configuration', 'blue');
  log('=========================================================', 'blue');
  
  const envPath = path.join(process.cwd(), '.env.local');
  
  if (!fs.existsSync(envPath)) {
    log('❌ .env.local file not found', 'red');
    log('   Run: cp .env.fortress .env.local', 'yellow');
    process.exit(1);
  }
  
  // Read environment file
  const envContent = fs.readFileSync(envPath, 'utf8');
  const envVars = {};
  
  envContent.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=');
    if (key && !key.startsWith('#')) {
      envVars[key.trim()] = valueParts.join('=').trim();
    }
  });
  
  let errors = 0;
  let warnings = 0;
  
  // Required security variables
  const requiredVars = [
    'REQUEST_SIGNING_SECRET',
    'SESSION_SECRET',
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY'
  ];
  
  // Security-critical variables
  const securityVars = [
    { name: 'REQUEST_SIGNING_SECRET', minLength: 32, description: 'HMAC request signing key' },
    { name: 'SESSION_SECRET', minLength: 32, description: 'Session encryption key' },
    { name: 'CSRF_SECRET', minLength: 32, description: 'CSRF protection key' }
  ];
  
  // Production-only variables
  const productionVars = [
    'SECURITY_WEBHOOK_URL',
    'ADMIN_IP_WHITELIST',
    'REDIS_URL'
  ];
  
  log('\n📋 Required Variables Check:', 'blue');
  requiredVars.forEach(varName => {
    if (envVars[varName]) {
      log(`✅ ${varName}: Present`, 'green');
    } else {
      log(`❌ ${varName}: Missing`, 'red');
      errors++;
    }
  });
  
  log('\n🔐 Security Variables Check:', 'blue');
  securityVars.forEach(({ name, minLength, description }) => {
    const value = envVars[name];
    if (!value) {
      log(`❌ ${name}: Missing (${description})`, 'red');
      errors++;
    } else if (value.length < minLength) {
      log(`❌ ${name}: Too short (minimum ${minLength} characters)`, 'red');
      errors++;
    } else if (value.includes('your_') || value.includes('fallback')) {
      log(`❌ ${name}: Using placeholder value`, 'red');
      errors++;
    } else {
      log(`✅ ${name}: Valid (${value.length} characters)`, 'green');
    }
  });
  
  log('\n🏭 Production Variables Check:', 'blue');
  productionVars.forEach(varName => {
    if (envVars[varName] && !envVars[varName].includes('your_')) {
      log(`✅ ${varName}: Configured`, 'green');
    } else {
      log(`⚠️  ${varName}: Not configured (recommended for production)`, 'yellow');
      warnings++;
    }
  });
  
  // Security flags validation
  log('\n🚩 Security Flags Check:', 'blue');
  const securityFlags = [
    { name: 'FORTRESS_MODE', expected: 'true' },
    { name: 'AUTO_BLOCK_THREATS', expected: 'true' },
    { name: 'REALTIME_THREAT_DETECTION', expected: 'true' }
  ];
  
  securityFlags.forEach(({ name, expected }) => {
    const value = envVars[name];
    if (value === expected) {
      log(`✅ ${name}: Enabled`, 'green');
    } else {
      log(`⚠️  ${name}: ${value || 'Not set'} (recommended: ${expected})`, 'yellow');
      warnings++;
    }
  });
  
  // Development flags check
  log('\n🔧 Development Flags Check:', 'blue');
  const devFlags = [
    { name: 'DISABLE_RATE_LIMITING', safe: 'false' },
    { name: 'DISABLE_SIGNATURE_VERIFICATION', safe: 'false' },
    { name: 'SECURITY_DEBUG', safe: 'false' }
  ];
  
  devFlags.forEach(({ name, safe }) => {
    const value = envVars[name];
    if (value === safe || !value) {
      log(`✅ ${name}: ${value || 'Not set'} (safe for production)`, 'green');
    } else {
      log(`⚠️  ${name}: ${value} (should be ${safe} in production)`, 'yellow');
      warnings++;
    }
  });
  
  // Supabase configuration check
  log('\n🗄️  Database Configuration Check:', 'blue');
  const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = envVars.SUPABASE_SERVICE_ROLE_KEY;
  
  if (supabaseUrl && (supabaseUrl.includes('supabase.co') || supabaseUrl.includes('127.0.0.1') || supabaseUrl.includes('localhost'))) {
    log(`✅ Supabase URL: Valid format (${supabaseUrl.includes('127.0.0.1') ? 'local' : 'remote'})`, 'green');
  } else {
    log(`❌ Supabase URL: Invalid or missing`, 'red');
    errors++;
  }
  
  if (serviceKey && serviceKey.length > 100) {
    log(`✅ Service Role Key: Present and valid length`, 'green');
  } else {
    log(`❌ Service Role Key: Missing or invalid`, 'red');
    errors++;
  }
  
  // Final report
  log('\n📊 Validation Summary:', 'blue');
  log('====================', 'blue');
  
  if (errors === 0 && warnings === 0) {
    log('🎉 Perfect! All security configurations are valid.', 'green');
    log('🏰 Your fortress is ready for deployment!', 'green');
  } else if (errors === 0) {
    log(`✅ No critical errors found.`, 'green');
    log(`⚠️  ${warnings} warnings - consider addressing for optimal security.`, 'yellow');
    log('🏰 Your fortress is deployment-ready with minor optimizations needed.', 'yellow');
  } else {
    log(`❌ ${errors} critical errors found.`, 'red');
    log(`⚠️  ${warnings} warnings found.`, 'yellow');
    log('🚨 DO NOT deploy to production until errors are resolved!', 'red');
    
    log('\n🔧 Quick fixes:', 'yellow');
    log('1. Generate secure secrets: openssl rand -hex 32', 'yellow');
    log('2. Update Supabase credentials from your dashboard', 'yellow');
    log('3. Review .env.fortress template for guidance', 'yellow');
    
    process.exit(1);
  }
  
  // Security checklist
  log('\n📋 Pre-Deployment Security Checklist:', 'blue');
  const checklist = [
    'All secrets are cryptographically secure (✓ if no errors above)',
    'Supabase RLS policies are enabled and tested',
    'Database migration has been run successfully',
    'Security headers are configured (check with npm run security:test)',
    'Rate limiting is enabled and tested',
    'Admin IP whitelist is configured for production',
    'Security monitoring webhook is configured',
    'SSL/TLS certificates are valid and current',
    'All development flags are disabled for production'
  ];
  
  checklist.forEach((item, index) => {
    log(`${index + 1}. ${item}`, 'blue');
  });
  
  log('\n🔒 Remember: Security is an ongoing process!', 'yellow');
  log('   - Regularly update dependencies', 'yellow');
  log('   - Monitor security events dashboard', 'yellow');
  log('   - Review and rotate secrets periodically', 'yellow');
  log('   - Keep security policies up to date', 'yellow');
}

// Run validation
try {
  validateEnvironment();
} catch (error) {
  log(`❌ Validation failed: ${error.message}`, 'red');
  process.exit(1);
}
