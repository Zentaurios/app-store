// Database Investigation and Subcategory Fix Script
// Run this with: node scripts/fix-subcategories.js

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

// Configuration
const SUPABASE_URL = 'http://127.0.0.1:54321';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Comprehensive subcategory data based on the migration
const SUBCATEGORIES_DATA = [
  // Games subcategories
  { category_slug: 'games', name: 'Action Games', slug: 'action-games', description: 'Fast-paced action and adventure games', sort_order: 1 },
  { category_slug: 'games', name: 'Puzzle Games', slug: 'puzzle-games', description: 'Brain teasers and puzzle challenges', sort_order: 2 },
  { category_slug: 'games', name: 'Strategy Games', slug: 'strategy-games', description: 'Strategic thinking and planning games', sort_order: 3 },
  { category_slug: 'games', name: 'Casual Games', slug: 'casual-games', description: 'Easy-to-play casual games', sort_order: 4 },
  { category_slug: 'games', name: 'RPG Games', slug: 'rpg-games', description: 'Role-playing games', sort_order: 5 },
  { category_slug: 'games', name: 'Sports Games', slug: 'sports-games', description: 'Sports and racing games', sort_order: 6 },

  // Entertainment subcategories
  { category_slug: 'entertainment', name: 'Movies', slug: 'movies', description: 'Movie streaming and reviews', sort_order: 1 },
  { category_slug: 'entertainment', name: 'TV Shows', slug: 'tv-shows', description: 'Television series and episodes', sort_order: 2 },
  { category_slug: 'entertainment', name: 'Streaming', slug: 'streaming', description: 'Live streaming platforms', sort_order: 3 },
  { category_slug: 'entertainment', name: 'Podcasts', slug: 'podcasts', description: 'Audio podcasts and shows', sort_order: 4 },
  { category_slug: 'entertainment', name: 'Videos', slug: 'videos', description: 'Video content and platforms', sort_order: 5 },

  // Finance subcategories
  { category_slug: 'finance', name: 'DeFi', slug: 'defi', description: 'Decentralized finance applications', sort_order: 1 },
  { category_slug: 'finance', name: 'Trading', slug: 'trading', description: 'Trading and exchange platforms', sort_order: 2 },
  { category_slug: 'finance', name: 'Wallets', slug: 'wallets', description: 'Cryptocurrency wallets', sort_order: 3 },
  { category_slug: 'finance', name: 'Analytics', slug: 'analytics', description: 'Financial analytics tools', sort_order: 4 },
  { category_slug: 'finance', name: 'Banking', slug: 'banking', description: 'Traditional banking services', sort_order: 5 },
  { category_slug: 'finance', name: 'Payments', slug: 'payments', description: 'Payment processing tools', sort_order: 6 },

  // Social subcategories
  { category_slug: 'social', name: 'Messaging', slug: 'messaging', description: 'Chat and messaging apps', sort_order: 1 },
  { category_slug: 'social', name: 'Community', slug: 'community', description: 'Community and forum platforms', sort_order: 2 },
  { category_slug: 'social', name: 'Dating', slug: 'dating', description: 'Dating and relationship apps', sort_order: 3 },
  { category_slug: 'social', name: 'Professional', slug: 'professional', description: 'Professional networking', sort_order: 4 },
  { category_slug: 'social', name: 'Content Creation', slug: 'content-creation', description: 'Tools for creating social content', sort_order: 5 },

  // Utilities subcategories
  { category_slug: 'utilities', name: 'Developer Tools', slug: 'developer-tools', description: 'Tools for developers', sort_order: 1 },
  { category_slug: 'utilities', name: 'File Management', slug: 'file-management', description: 'File organization tools', sort_order: 2 },
  { category_slug: 'utilities', name: 'System Tools', slug: 'system-tools', description: 'System utility applications', sort_order: 3 },
  { category_slug: 'utilities', name: 'Converters', slug: 'converters', description: 'Format conversion tools', sort_order: 4 },
  { category_slug: 'utilities', name: 'Calculators', slug: 'calculators', description: 'Calculator and computation tools', sort_order: 5 },

  // Productivity subcategories
  { category_slug: 'productivity', name: 'Task Management', slug: 'task-management', description: 'Task and project management tools', sort_order: 1 },
  { category_slug: 'productivity', name: 'Note Taking', slug: 'note-taking', description: 'Note-taking and documentation apps', sort_order: 2 },
  { category_slug: 'productivity', name: 'Time Tracking', slug: 'time-tracking', description: 'Time management and tracking tools', sort_order: 3 },
  { category_slug: 'productivity', name: 'Collaboration', slug: 'collaboration', description: 'Team collaboration tools', sort_order: 4 },
  { category_slug: 'productivity', name: 'Automation', slug: 'automation', description: 'Workflow automation tools', sort_order: 5 },

  // Health subcategories
  { category_slug: 'health', name: 'Fitness', slug: 'fitness', description: 'Fitness and exercise tracking', sort_order: 1 },
  { category_slug: 'health', name: 'Mental Health', slug: 'mental-health', description: 'Mental health and wellness apps', sort_order: 2 },
  { category_slug: 'health', name: 'Nutrition', slug: 'nutrition', description: 'Diet and nutrition tracking', sort_order: 3 },
  { category_slug: 'health', name: 'Medical', slug: 'medical', description: 'Medical and healthcare tools', sort_order: 4 },

  // Art subcategories
  { category_slug: 'art', name: 'Digital Art', slug: 'digital-art', description: 'Digital art creation tools', sort_order: 1 },
  { category_slug: 'art', name: 'NFT Platforms', slug: 'nft-platforms', description: 'NFT creation and marketplace tools', sort_order: 2 },
  { category_slug: 'art', name: 'Design Tools', slug: 'design-tools', description: 'Graphic and UI design tools', sort_order: 3 },
  { category_slug: 'art', name: 'Photography', slug: 'photography', description: 'Photo editing and management', sort_order: 4 },

  // News subcategories
  { category_slug: 'news', name: 'Breaking News', slug: 'breaking-news', description: 'Real-time breaking news', sort_order: 1 },
  { category_slug: 'news', name: 'Tech News', slug: 'tech-news', description: 'Technology and startup news', sort_order: 2 },
  { category_slug: 'news', name: 'Business News', slug: 'business-news', description: 'Business and finance news', sort_order: 3 },
  { category_slug: 'news', name: 'Sports News', slug: 'sports-news', description: 'Sports updates and scores', sort_order: 4 },

  // Music subcategories
  { category_slug: 'music', name: 'Streaming', slug: 'music-streaming', description: 'Music streaming services', sort_order: 1 },
  { category_slug: 'music', name: 'Discovery', slug: 'music-discovery', description: 'Music discovery and recommendation', sort_order: 2 },
  { category_slug: 'music', name: 'Creation', slug: 'music-creation', description: 'Music creation and production tools', sort_order: 3 },
  { category_slug: 'music', name: 'Podcasts', slug: 'music-podcasts', description: 'Music-related podcasts', sort_order: 4 },

  // Shopping subcategories
  { category_slug: 'shopping', name: 'Marketplace', slug: 'marketplace', description: 'Online marketplaces', sort_order: 1 },
  { category_slug: 'shopping', name: 'Fashion', slug: 'fashion', description: 'Fashion and clothing', sort_order: 2 },
  { category_slug: 'shopping', name: 'Electronics', slug: 'electronics', description: 'Electronics and gadgets', sort_order: 3 },
  { category_slug: 'shopping', name: 'Deals', slug: 'deals', description: 'Deals and discount platforms', sort_order: 4 },

  // Education subcategories
  { category_slug: 'education', name: 'Online Courses', slug: 'online-courses', description: 'Online learning courses', sort_order: 1 },
  { category_slug: 'education', name: 'Tutorials', slug: 'tutorials', description: 'Step-by-step tutorials', sort_order: 2 },
  { category_slug: 'education', name: 'Languages', slug: 'languages', description: 'Language learning tools', sort_order: 3 },
  { category_slug: 'education', name: 'Skills', slug: 'skills', description: 'Skill development platforms', sort_order: 4 },
];

async function investigateDatabase() {
  console.log('🔍 Starting database investigation...\n');

  try {
    // 1. Check categories
    console.log('📊 Investigating categories...');
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order');

    if (categoriesError) {
      console.error('❌ Error fetching categories:', categoriesError);
      return null;
    }

    console.log(`✅ Found ${categories?.length || 0} categories:`);
    if (categories) {
      categories.forEach(cat => {
        console.log(`  - ${cat.name} (${cat.slug}) - Active: ${cat.active}, Apps: ${cat.app_count}`);
      });
    }

    // 2. Check subcategories for each category
    console.log('\n📊 Investigating subcategories...');
    
    if (!categories || categories.length === 0) {
      console.log('❌ No categories found - cannot check subcategories');
      return null;
    }

    let totalSubcategories = 0;
    for (const category of categories) {
      const { data: subcategories, error: subcategoriesError } = await supabase
        .from('subcategories')
        .select('*')
        .eq('category_id', category.id)
        .eq('active', true)
        .order('sort_order');

      if (subcategoriesError) {
        console.error(`❌ Error fetching subcategories for ${category.name}:`, subcategoriesError);
        continue;
      }

      console.log(`\n  📂 ${category.name} (${category.id}):`);
      if (!subcategories || subcategories.length === 0) {
        console.log(`    ❌ No subcategories found`);
      } else {
        console.log(`    ✅ Found ${subcategories.length} subcategories:`);
        subcategories.forEach(sub => {
          console.log(`      - ${sub.name} (${sub.slug}) - Apps: ${sub.app_count}`);
        });
        totalSubcategories += subcategories.length;
      }
    }

    console.log(`\n📊 Summary: ${categories.length} categories, ${totalSubcategories} total subcategories`);
    return { categories, totalSubcategories };

  } catch (error) {
    console.error('❌ Investigation failed:', error);
    return null;
  }
}

async function fixSubcategories() {
  console.log('\n🔧 Starting subcategory fix...\n');

  try {
    // 1. Get all categories
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .select('*');

    if (categoriesError || !categories) {
      console.error('❌ Could not fetch categories:', categoriesError);
      return false;
    }

    console.log(`✅ Found ${categories.length} categories to process`);

    // 2. Create a map of category slug to ID
    const categoryMap = new Map();
    categories.forEach(cat => {
      categoryMap.set(cat.slug, cat.id);
    });

    // 3. Process each subcategory
    let inserted = 0;
    let skipped = 0;

    console.log('\n📝 Processing subcategories...');

    for (const subcat of SUBCATEGORIES_DATA) {
      const categoryId = categoryMap.get(subcat.category_slug);
      
      if (!categoryId) {
        console.log(`⚠️  Category not found for slug: ${subcat.category_slug}`);
        skipped++;
        continue;
      }

      // Check if subcategory already exists
      const { data: existing } = await supabase
        .from('subcategories')
        .select('id')
        .eq('category_id', categoryId)
        .eq('slug', subcat.slug)
        .single();

      if (existing) {
        // console.log(`⏭️  Subcategory already exists: ${subcat.name}`);
        skipped++;
        continue;
      }

      // Insert new subcategory
      const { error: insertError } = await supabase
        .from('subcategories')
        .insert([{
          category_id: categoryId,
          name: subcat.name,
          slug: subcat.slug,
          description: subcat.description,
          sort_order: subcat.sort_order,
          active: true,
          app_count: 0
        }]);

      if (insertError) {
        console.error(`❌ Failed to insert ${subcat.name}:`, insertError);
        skipped++;
      } else {
        console.log(`✅ Inserted: ${subcat.name} (${subcat.category_slug})`);
        inserted++;
      }
    }

    console.log(`\n📊 Subcategory fix completed:`);
    console.log(`  ✅ Inserted: ${inserted}`);
    console.log(`  ⏭️  Skipped: ${skipped}`);
    console.log(`  📝 Total processed: ${SUBCATEGORIES_DATA.length}`);

    return inserted > 0;

  } catch (error) {
    console.error('❌ Fix failed:', error);
    return false;
  }
}

async function testSubcategoryRetrieval() {
  console.log('\n🧪 Testing subcategory retrieval after fix...\n');

  try {
    const { data: categories } = await supabase
      .from('categories')
      .select('*')
      .eq('active', true)
      .order('sort_order');

    if (!categories) {
      console.log('❌ No categories found');
      return false;
    }

    let allTestsPassed = true;
    
    for (const category of categories.slice(0, 3)) { // Test first 3 categories
      console.log(`🔍 Testing category: ${category.name}`);
      
      const { data: subcategories, error } = await supabase
        .from('subcategories')
        .select('*')
        .eq('category_id', category.id)
        .eq('active', true)
        .order('sort_order', { ascending: true });

      if (error) {
        console.error(`❌ Error for ${category.name}:`, error);
        allTestsPassed = false;
      } else {
        const count = subcategories?.length || 0;
        console.log(`✅ Found ${count} subcategories for ${category.name}`);
        if (count === 0) {
          allTestsPassed = false;
        }
        subcategories?.slice(0, 3).forEach(sub => {
          console.log(`    - ${sub.name}`);
        });
      }
    }

    return allTestsPassed;

  } catch (error) {
    console.error('❌ Test failed:', error);
    return false;
  }
}

async function runDatabaseDiagnostics() {
  console.log('🚀 Starting Database Diagnostics and Fix\n');
  console.log('=' .repeat(60));

  // Step 1: Investigate current state
  const investigation = await investigateDatabase();

  if (!investigation) {
    console.log('\n❌ Investigation failed - cannot proceed with fix');
    return;
  }

  // Step 2: Fix subcategories if needed
  const needsFix = investigation.totalSubcategories === 0;
  
  if (needsFix) {
    console.log('\n' + '=' .repeat(60));
    console.log('🔧 No subcategories found - running fix...');
    const fixSuccessful = await fixSubcategories();
    
    if (fixSuccessful) {
      console.log('\n✅ Fix completed successfully!');
    } else {
      console.log('\n❌ Fix completed but no new subcategories were added');
    }
  } else {
    console.log('\n✅ Subcategories already exist - no fix needed');
  }

  // Step 3: Test the fix
  console.log('\n' + '=' .repeat(60));
  const testPassed = await testSubcategoryRetrieval();

  console.log('\n' + '=' .repeat(60));
  console.log('🏁 Database diagnostics completed!');
  
  if (testPassed) {
    console.log('\n🎉 SUCCESS: All subcategory tests passed!');
  } else {
    console.log('\n⚠️  WARNING: Some tests failed or subcategories are still missing');
  }

  console.log('\n📋 Next Steps:');
  console.log('1. Restart your Next.js development server');
  console.log('2. Clear browser cache');
  console.log('3. Test the subcategory functionality in the UI');
  console.log('4. Check the browser console for any remaining errors');
  
  if (needsFix) {
    console.log('5. Verify that the getSubcategoriesByCategory server action now works');
  }
}

// Run the diagnostics
runDatabaseDiagnostics().catch(console.error);
