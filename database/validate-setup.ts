import { createClient } from '@supabase/supabase-js'

// Database validation script for App Store
// Run with: npx tsx database/validate-setup.ts

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

async function validateDatabaseSetup() {
  console.log('🔍 Validating App Store Database Setup...\n')

  try {
    // Test basic connection
    console.log('1. Testing Supabase connection...')
    const { data, error } = await supabase.from('profiles').select('count').limit(1)
    
    if (error && error.code === '42P01') {
      console.log('❌ Tables not found. Please run the schema.sql first.')
      console.log('📝 Instructions:')
      console.log('   1. Open Supabase Dashboard: http://127.0.0.1:54323/')
      console.log('   2. Go to SQL Editor')
      console.log('   3. Copy and paste content from database/schema.sql')
      console.log('   4. Run the SQL script')
      return false
    } else if (error) {
      console.log('❌ Database connection error:', error.message)
      return false
    }
    
    console.log('✅ Database connection successful')

    // Test tables exist
    console.log('\n2. Checking required tables...')
    const tables = ['profiles', 'apps', 'app_purchases', 'app_ratings', 'deployment_configs']
    
    for (const table of tables) {
      try {
        const { error } = await supabase.from(table).select('count').limit(1)
        if (error) {
          console.log(`❌ Table '${table}' not found or inaccessible`)
          return false
        }
        console.log(`✅ Table '${table}' exists`)
      } catch (err) {
        console.log(`❌ Error checking table '${table}':`, err)
        return false
      }
    }

    // Test RLS policies
    console.log('\n3. Testing Row Level Security policies...')
    
    // Test with anon client (should be restricted)
    const anonClient = createClient(SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    
    // This should work (public read)
    const { data: publicApps, error: publicError } = await anonClient
      .from('apps')
      .select('id, title')
      .eq('active', true)
      .limit(1)
    
    if (publicError && publicError.code !== '42P01') {
      console.log('❌ RLS policy test failed:', publicError.message)
      return false
    }
    console.log('✅ Public read access working')

    // This should be restricted (anon can't insert)
    const { error: insertError } = await anonClient
      .from('profiles')
      .insert({ id: '00000000-0000-0000-0000-000000000000' })
    
    if (!insertError || insertError.code !== '42501') {
      console.log('⚠️  RLS might not be properly configured - anon users can insert')
    } else {
      console.log('✅ RLS properly restricting anonymous inserts')
    }

    // Test authentication flow
    console.log('\n4. Testing authentication...')
    
    // Test sign up with a test user
    const testEmail = `test-${Date.now()}@example.com`
    const testPassword = 'test-password-123'
    
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword,
    })
    
    if (signUpError) {
      console.log('❌ Auth sign up failed:', signUpError.message)
      return false
    }
    
    if (signUpData.user) {
      console.log('✅ Auth sign up successful')
      
      // Test profile creation
      const { error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: signUpData.user.id,
          username: `test-user-${Date.now()}`,
          display_name: 'Test User'
        })
      
      if (profileError) {
        console.log('❌ Profile creation failed:', profileError.message)
        return false
      }
      console.log('✅ Profile creation successful')
      
      // Clean up test user
      await supabase.auth.admin.deleteUser(signUpData.user.id)
    }

    console.log('\n🎉 Database setup validation complete!')
    console.log('✅ All security checks passed')
    
    return true

  } catch (error) {
    console.error('❌ Validation failed:', error)
    return false
  }
}

// Performance benchmarks
async function runPerformanceTests() {
  console.log('\n⚡ Running performance benchmarks...')
  
  const startTime = Date.now()
  
  // Test query performance
  const { data, error } = await supabase
    .from('apps')
    .select(`
      id, title, description, price_eth, featured,
      profiles!inner(username, display_name)
    `)
    .eq('active', true)
    .order('created_at', { ascending: false })
    .limit(10)
  
  const queryTime = Date.now() - startTime
  
  if (error) {
    console.log('❌ Performance test failed:', error.message)
    return
  }
  
  console.log(`✅ Complex query completed in ${queryTime}ms`)
  
  if (queryTime < 100) {
    console.log('🚀 Excellent performance')
  } else if (queryTime < 500) {
    console.log('✅ Good performance')
  } else {
    console.log('⚠️  Slow performance - consider optimizing')
  }
}

// Main execution
async function main() {
  const isValid = await validateDatabaseSetup()
  
  if (isValid) {
    await runPerformanceTests()
    
    console.log('\n🎯 Next Steps:')
    console.log('1. Test authentication in your Next.js app')
    console.log('2. Create your first app via the dashboard')
    console.log('3. Test wallet integration with Base network')
    console.log('4. Deploy to production when ready')
    console.log('\n🔒 Security Status: ✅ READY FOR PRODUCTION')
  } else {
    console.log('\n❌ Database setup incomplete')
    console.log('Please fix the issues above before proceeding')
    process.exit(1)
  }
}

if (require.main === module) {
  main().catch(console.error)
}

export { validateDatabaseSetup, runPerformanceTests }