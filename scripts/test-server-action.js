// Test Server Action Script
// Run this with: npm run db:test-server-action

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Configuration
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Simulate the exact same logic as the server action
async function getSubcategoriesByCategory(categoryId) {
  try {
    console.log(`🔍 Testing getSubcategoriesByCategory with ID: ${categoryId}`);
    
    // Validate category ID (same validation as server action)
    if (!categoryId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(categoryId)) {
      throw new Error('Invalid category ID');
    }

    const { data, error } = await supabase
      .from('subcategories')
      .select('*')
      .eq('category_id', categoryId)
      .eq('active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      console.error('❌ Error fetching subcategories:', error);
      throw new Error(`Failed to fetch subcategories: ${error.message}`);
    }

    console.log(`✅ Query successful: Found ${data?.length || 0} subcategories`);
    return data || [];
  } catch (error) {
    console.error('❌ Server error in getSubcategoriesByCategory:', error);
    throw new Error('Failed to fetch subcategories');
  }
}

async function testServerAction() {
  console.log('🧪 Testing Server Action Logic\n');
  console.log('=' .repeat(50));

  try {
    // 1. Get categories first
    console.log('1️⃣ Fetching categories...');
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });

    if (categoriesError) {
      console.error('❌ Failed to fetch categories:', categoriesError);
      return;
    }

    if (!categories || categories.length === 0) {
      console.log('❌ No categories found');
      return;
    }

    console.log(`✅ Found ${categories.length} categories`);

    // 2. Test server action with each category
    console.log('\n2️⃣ Testing server action with each category...');
    
    for (const category of categories.slice(0, 5)) { // Test first 5 categories
      try {
        console.log(`\n📂 Testing category: ${category.name} (${category.id})`);
        const subcategories = await getSubcategoriesByCategory(category.id);
        
        if (subcategories.length === 0) {
          console.log(`⚠️  No subcategories found for ${category.name}`);
        } else {
          console.log(`✅ Found ${subcategories.length} subcategories:`);
          subcategories.slice(0, 3).forEach(sub => {
            console.log(`    - ${sub.name} (${sub.slug})`);
          });
        }
      } catch (error) {
        console.error(`❌ Error testing ${category.name}:`, error.message);
      }
    }

    // 3. Test with invalid category ID
    console.log('\n3️⃣ Testing with invalid category ID...');
    try {
      await getSubcategoriesByCategory('invalid-id');
      console.log('❌ Should have thrown error for invalid ID');
    } catch (error) {
      console.log('✅ Correctly rejected invalid category ID');
    }

    // 4. Test with non-existent but valid UUID
    console.log('\n4️⃣ Testing with non-existent category ID...');
    try {
      const fakeId = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
      const result = await getSubcategoriesByCategory(fakeId);
      console.log(`✅ Non-existent ID handled correctly: Found ${result.length} subcategories`);
    } catch (error) {
      console.error(`❌ Error with non-existent ID:`, error.message);
    }

  } catch (error) {
    console.error('❌ Test failed:', error);
  }

  console.log('\n' + '=' .repeat(50));
  console.log('🏁 Server action test completed!');
}

// Run the test
testServerAction().catch(console.error);
