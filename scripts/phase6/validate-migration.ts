#!/usr/bin/env npx tsx

/**
 * Phase 6 Migration Validation Script
 * 
 * This script validates that the Phase 6 database migration
 * has been successfully applied to your Supabase instance.
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing Supabase environment variables');
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface TableInfo {
  table_name: string;
  column_count: number;
  has_rls: boolean;
  policy_count: number;
}

interface ValidationResult {
  success: boolean;
  tables: TableInfo[];
  missing_tables: string[];
  missing_policies: string[];
  summary: {
    total_tables: number;
    tables_with_rls: number;
    total_policies: number;
  };
}

async function validateMigration(): Promise<ValidationResult> {
  console.log('🔍 Validating Phase 6 database migration...\n');

  const expectedTables = [
    'oauth_states',
    'github_connections', 
    'vercel_connections',
    'app_deployments',
    'app_generation_sessions',
    'deployment_logs'
  ];

  try {
    // Check which tables exist
    const { data: tableData, error: tableError } = await supabase.rpc('sql', {
      query: `
        SELECT 
          t.table_name,
          COUNT(c.column_name) as column_count,
          COALESCE(cl.relrowsecurity, false) as has_rls
        FROM information_schema.tables t
        LEFT JOIN information_schema.columns c ON c.table_name = t.table_name
        LEFT JOIN pg_class cl ON cl.relname = t.table_name
        WHERE t.table_name = ANY($1)
        AND t.table_schema = 'public'
        GROUP BY t.table_name, cl.relrowsecurity
        ORDER BY t.table_name;
      `,
      params: [expectedTables]
    });

    if (tableError) throw tableError;

    // Check RLS policies
    const { data: policyData, error: policyError } = await supabase.rpc('sql', {
      query: `
        SELECT tablename, COUNT(*) as policy_count
        FROM pg_policies 
        WHERE tablename = ANY($1)
        GROUP BY tablename
        ORDER BY tablename;
      `,
      params: [expectedTables]
    });

    if (policyError) throw policyError;

    // Process results
    const existingTables = tableData.map((t: any) => t.table_name);
    const missingTables = expectedTables.filter(t => !existingTables.includes(t));
    
    const policyMap = Object.fromEntries(
      policyData.map((p: any) => [p.tablename, p.policy_count])
    );

    const tables: TableInfo[] = tableData.map((t: any) => ({
      table_name: t.table_name,
      column_count: t.column_count,
      has_rls: t.has_rls,
      policy_count: policyMap[t.table_name] || 0
    }));

    const missingPolicies = tables
      .filter(t => !t.has_rls || t.policy_count === 0)
      .map(t => t.table_name);

    const summary = {
      total_tables: tables.length,
      tables_with_rls: tables.filter(t => t.has_rls).length,
      total_policies: Object.values(policyMap).reduce((sum: number, count: any) => sum + count, 0)
    };

    const success = missingTables.length === 0 && missingPolicies.length === 0;

    return {
      success,
      tables,
      missing_tables: missingTables,
      missing_policies: missingPolicies,
      summary
    };

  } catch (error) {
    console.error('❌ Validation failed:', error);
    throw error;
  }
}

async function checkOAuthEnvironment() {
  console.log('🔐 Checking OAuth environment configuration...\n');

  const oauthVars = [
    'GITHUB_CLIENT_ID',
    'GITHUB_CLIENT_SECRET', 
    'VERCEL_CLIENT_ID',
    'VERCEL_CLIENT_SECRET'
  ];

  const missing = oauthVars.filter(key => !process.env[key]);
  const configured = oauthVars.filter(key => process.env[key]);

  console.log('✅ Configured:', configured.join(', '));
  if (missing.length > 0) {
    console.log('❌ Missing:', missing.join(', '));
    console.log('\n💡 Add these to your .env.local file');
  }

  return missing.length === 0;
}

async function main() {
  try {
    console.log('='.repeat(60));
    console.log('🚀 PHASE 6 MIGRATION VALIDATION');
    console.log('='.repeat(60));

    // Check OAuth environment
    const oauthConfigured = await checkOAuthEnvironment();

    // Check database migration
    const result = await validateMigration();

    // Print detailed results
    console.log('📊 DATABASE MIGRATION RESULTS\n');
    
    console.log('📋 Table Status:');
    result.tables.forEach(table => {
      const rlsStatus = table.has_rls ? '🔒' : '❌';
      const policyStatus = table.policy_count > 0 ? `${table.policy_count} policies` : 'No policies';
      console.log(`  ${table.table_name}: ${table.column_count} columns, ${rlsStatus} RLS, ${policyStatus}`);
    });

    if (result.missing_tables.length > 0) {
      console.log('\n❌ Missing Tables:', result.missing_tables.join(', '));
    }

    if (result.missing_policies.length > 0) {
      console.log('\n⚠️ Tables Missing RLS Policies:', result.missing_policies.join(', '));
    }

    console.log('\n📈 Summary:');
    console.log(`  • Tables Created: ${result.summary.total_tables}/6`);
    console.log(`  • Tables with RLS: ${result.summary.tables_with_rls}/6`);
    console.log(`  • Total RLS Policies: ${result.summary.total_policies}`);

    console.log('\n' + '='.repeat(60));

    if (result.success && oauthConfigured) {
      console.log('🎉 PHASE 6 MIGRATION COMPLETE!');
      console.log('✅ All tables created with proper security');
      console.log('✅ OAuth environment configured');
      console.log('\n🚀 Ready to test OAuth flows!');
      process.exit(0);
    } else {
      console.log('⚠️ MIGRATION INCOMPLETE');
      
      if (!result.success) {
        console.log('🔧 Run the Phase 6 migration SQL script');
      }
      
      if (!oauthConfigured) {
        console.log('🔐 Configure OAuth environment variables');
      }
      
      console.log('\n📖 See the implementation guide for next steps');
      process.exit(1);
    }

  } catch (error) {
    console.error('💥 Validation failed:', error);
    process.exit(1);
  }
}

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n👋 Validation cancelled');
  process.exit(0);
});

main();
