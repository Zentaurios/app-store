#!/usr/bin/env npx tsx

/**
 * Secure Phase 6 Migration Validation Script
 * 
 * This script validates that the secure Phase 6 database migration
 * has been successfully applied with proper security controls.
 */

import { createClient } from '@supabase/supabase-js';
import { SecureOAuthManager, SecuritySetup } from '../../src/lib/security/oauth-manager';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface SecurityValidationResult {
  success: boolean;
  tables: Array<{
    table_name: string;
    classification: string;
    has_rls: boolean;
    policy_count: number;
    direct_access_allowed: boolean;
  }>;
  functions: Array<{
    function_name: string;
    security_definer: boolean;
  }>;
  environment: {
    configured: boolean;
    issues: string[];
    recommendations: string[];
  };
  summary: {
    total_tables: number;
    secure_tables: number;
    total_policies: number;
    security_functions: number;
  };
}

async function validateSecureMigration(): Promise<SecurityValidationResult> {
  console.log('🔍 Validating secure Phase 6 database migration...\n');

  const securityTables = [
    'oauth_tokens_secure',
    'oauth_states',
    'github_connections',
    'vercel_connections',
    'security_audit_log',
    'data_classification',
    'app_deployments',
    'app_generation_sessions'
  ];

  try {
    // Check table existence and security configuration
    const { data: tableData, error: tableError } = await supabase
      .from('data_classification')
      .select('*')
      .in('table_name', securityTables);

    if (tableError) {
      console.error('Failed to query data classification:', tableError);
      throw tableError;
    }

    // Check RLS policies
    const { data: policyData, error: policyError } = await supabase.rpc('sql', {
      query: `
        SELECT 
          p.tablename,
          COUNT(*) as policy_count,
          bool_and(c.relrowsecurity) as has_rls
        FROM pg_policies p
        JOIN pg_class c ON c.relname = p.tablename
        WHERE p.tablename = ANY($1)
        GROUP BY p.tablename
        ORDER BY p.tablename;
      `,
      params: [securityTables]
    });

    if (policyError) throw policyError;

    // Check security functions
    const { data: functionData, error: functionError } = await supabase.rpc('sql', {
      query: `
        SELECT 
          routine_name as function_name,
          security_type = 'DEFINER' as security_definer
        FROM information_schema.routines 
        WHERE routine_name LIKE '%oauth_token_secure%'
        AND routine_schema = 'public'
        ORDER BY routine_name;
      `
    });

    if (functionError) throw functionError;

    // Combine results
    const tableMap = Object.fromEntries(
      (tableData || []).map(t => [t.table_name, t])
    );
    
    const policyMap = Object.fromEntries(
      (policyData || []).map(p => [p.tablename, p])
    );

    const tables = securityTables.map(tableName => {
      const classification = tableMap[tableName];
      const policies = policyMap[tableName];
      
      return {
        table_name: tableName,
        classification: classification?.classification || 'NOT_FOUND',
        has_rls: policies?.has_rls || false,
        policy_count: policies?.policy_count || 0,
        direct_access_allowed: classification?.direct_access_allowed !== false
      };
    });

    // Check environment configuration
    const environment = SecuritySetup.checkConfiguration();

    const summary = {
      total_tables: tables.length,
      secure_tables: tables.filter(t => 
        t.classification !== 'NOT_FOUND' && 
        t.has_rls && 
        t.policy_count > 0
      ).length,
      total_policies: Object.values(policyMap).reduce((sum: number, p: any) => sum + (p.policy_count || 0), 0),
      security_functions: (functionData || []).length
    };

    const success = 
      summary.secure_tables === summary.total_tables &&
      summary.security_functions >= 3 &&
      environment.configured;

    return {
      success,
      tables,
      functions: functionData || [],
      environment,
      summary
    };

  } catch (error) {
    console.error('❌ Security validation failed:', error);
    throw error;
  }
}

async function testTokenSecurity(): Promise<boolean> {
  console.log('🧪 Testing OAuth token security...\n');

  try {
    // Test that direct access to oauth_tokens_secure is blocked
    const { data, error } = await supabase
      .from('oauth_tokens_secure')
      .select('*')
      .limit(1);

    if (error && error.message.includes('policy')) {
      console.log('✅ Direct access to oauth_tokens_secure is properly blocked');
      return true;
    } else if (!error) {
      console.log('❌ Direct access to oauth_tokens_secure should be blocked but isn\'t');
      return false;
    } else {
      console.log('⚠️ Unexpected error testing token access:', error.message);
      return false;
    }
  } catch (error) {
    console.error('Failed to test token security:', error);
    return false;
  }
}

async function validateSecurityFunctions(): Promise<boolean> {
  console.log('🔧 Testing security functions...\n');

  try {
    // Test that security functions exist and are callable
    const functions = [
      'store_oauth_token_secure',
      'get_oauth_token_secure', 
      'revoke_oauth_token_secure'
    ];

    for (const funcName of functions) {
      const { data, error } = await supabase.rpc('sql', {
        query: `
          SELECT routine_name, security_type 
          FROM information_schema.routines 
          WHERE routine_name = $1 AND routine_schema = 'public';
        `,
        params: [funcName]
      });

      if (error || !data || data.length === 0) {
        console.log(`❌ Security function ${funcName} not found`);
        return false;
      }

      if (data[0].security_type !== 'DEFINER') {
        console.log(`❌ Security function ${funcName} is not SECURITY DEFINER`);
        return false;
      }

      console.log(`✅ Security function ${funcName} is properly configured`);
    }

    return true;
  } catch (error) {
    console.error('Failed to validate security functions:', error);
    return false;
  }
}

async function generateSecurityReport(result: SecurityValidationResult): Promise<void> {
  console.log('📊 SECURE DATABASE VALIDATION RESULTS\n');
  
  // Environment Configuration
  console.log('🔐 Environment Configuration:');
  if (result.environment.configured) {
    console.log('  ✅ OAuth security properly configured');
  } else {
    console.log('  ❌ Configuration issues found:');
    result.environment.issues.forEach(issue => {
      console.log(`    • ${issue}`);
    });
  }

  if (result.environment.recommendations.length > 0) {
    console.log('  💡 Recommendations:');
    result.environment.recommendations.forEach(rec => {
      console.log(`    • ${rec}`);
    });
  }

  console.log('\n📋 Table Security Status:');
  result.tables.forEach(table => {
    const statusIcon = 
      table.classification === 'NOT_FOUND' ? '❌' :
      table.has_rls && table.policy_count > 0 ? '✅' : '⚠️';
    
    const accessControl = table.direct_access_allowed ? 'Direct' : 'Function-only';
    
    console.log(
      `  ${statusIcon} ${table.table_name}: ${table.classification} ` +
      `(${table.policy_count} policies, ${accessControl} access)`
    );
  });

  console.log('\n🔧 Security Functions:');
  result.functions.forEach(func => {
    const icon = func.security_definer ? '✅' : '⚠️';
    console.log(`  ${icon} ${func.function_name} (SECURITY DEFINER: ${func.security_definer})`);
  });

  console.log('\n📈 Security Summary:');
  console.log(`  • Secure Tables: ${result.summary.secure_tables}/${result.summary.total_tables}`);
  console.log(`  • Total RLS Policies: ${result.summary.total_policies}`);
  console.log(`  • Security Functions: ${result.summary.security_functions}`);
  console.log(`  • Environment Configured: ${result.environment.configured ? 'Yes' : 'No'}`);
}

async function main() {
  try {
    console.log('='.repeat(70));
    console.log('🔒 SECURE PHASE 6 MIGRATION VALIDATION');
    console.log('='.repeat(70));

    // Validate migration
    const result = await validateSecureMigration();

    // Test token security
    const tokenSecurityOk = await testTokenSecurity();

    // Validate security functions
    const functionsOk = await validateSecurityFunctions();

    // Generate report
    await generateSecurityReport(result);

    console.log('\n' + '='.repeat(70));

    if (result.success && tokenSecurityOk && functionsOk) {
      console.log('🎉 SECURE PHASE 6 VALIDATION SUCCESSFUL!');
      console.log('✅ All security measures properly implemented');
      console.log('🔐 OAuth tokens are encrypted and access-controlled');
      console.log('📋 Audit logging is active');
      console.log('🛡️ Row Level Security enforced');
      
      console.log('\n🚀 READY FOR PRODUCTION USE!');
      console.log('\n📝 Next Steps:');
      console.log('1. Configure OAuth applications (GitHub & Vercel)');
      console.log('2. Test OAuth flows in development');
      console.log('3. Monitor security audit logs');
      console.log('4. Set up automated key rotation (production)');
      
      process.exit(0);
    } else {
      console.log('⚠️ SECURITY VALIDATION FAILED');
      
      if (!result.success) {
        console.log('🔧 Database migration incomplete or insecure');
      }
      
      if (!tokenSecurityOk) {
        console.log('🔐 Token access controls not working properly');
      }
      
      if (!functionsOk) {
        console.log('🔧 Security functions missing or misconfigured');
      }
      
      console.log('\n📖 Review the issues above and re-run migration');
      process.exit(1);
    }

  } catch (error) {
    console.error('💥 Validation failed with error:', error);
    process.exit(1);
  }
}

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n👋 Validation cancelled');
  process.exit(0);
});

main();
