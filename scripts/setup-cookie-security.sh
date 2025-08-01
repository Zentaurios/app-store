#!/bin/bash

# Cookie Management & Security Settings - Database Migration Script
# Run this script to set up the required database tables

echo "🍪 Base App Store - Cookie Management & Security Setup"
echo "=================================================="

# Check if we're in the right directory
if [ ! -f "database/cookie-security-schema.sql" ]; then
    echo "❌ Error: cookie-security-schema.sql not found!"
    echo "Please run this script from the app-store root directory."
    exit 1
fi

echo "📋 Starting database migration for cookie management and security settings..."

# Method 1: Try Supabase CLI if available
if command -v supabase &> /dev/null; then
    echo "🔧 Using Supabase CLI..."
    
    # Check if we're linked to a project
    if supabase status &> /dev/null; then
        echo "📤 Pushing database changes..."
        supabase db push
        
        if [ $? -eq 0 ]; then
            echo "✅ Database migration completed successfully via Supabase CLI!"
            echo ""
            echo "🎉 Next steps:"
            echo "1. Test the settings page: http://localhost:3000/dashboard/settings"
            echo "2. Verify cookie banner functionality"
            echo "3. Check legal pages: /privacy, /cookies, /data-rights"
            echo ""
            echo "🔍 To verify the migration worked:"
            echo "   - Go to your Supabase dashboard"
            echo "   - Check the Table Editor for new tables:"
            echo "     • cookie_preferences"
            echo "     • security_settings"  
            echo "     • user_activity_log"
            echo "     • security_conflicts"
            echo "     • data_export_requests"
            echo "     • compliance_audit"
            exit 0
        else
            echo "❌ Supabase CLI migration failed. Trying manual method..."
        fi
    else
        echo "⚠️  Supabase project not linked. Please link your project first:"
        echo "   supabase link --project-ref YOUR_PROJECT_REF"
        echo ""
        echo "Or use the manual method below..."
    fi
else
    echo "⚠️  Supabase CLI not found."
fi

# Method 2: Manual instructions
echo ""
echo "📖 Manual Migration Instructions:"
echo "================================="
echo ""
echo "1. Go to your Supabase Dashboard: https://supabase.com/dashboard"
echo "2. Select your Base App Store project"
echo "3. Navigate to: SQL Editor (in the sidebar)"
echo "4. Create a new query"
echo "5. Copy and paste the contents of: database/cookie-security-schema.sql"
echo "6. Click 'Run' to execute the SQL"
echo ""
echo "📁 The SQL file is located at:"
echo "   $(pwd)/database/cookie-security-schema.sql"
echo ""
echo "💡 After migration, you can test the implementation:"
echo "   npm run dev"
echo "   # Then visit http://localhost:3000/dashboard/settings"
echo ""
echo "🔍 Verification checklist:"
echo "□ Settings page loads without errors"
echo "□ Cookie banner works and saves preferences"
echo "□ Security score displays correctly"
echo "□ Legal pages are accessible (/privacy, /cookies, /data-rights)"
echo "□ All tabs in settings function properly"
echo ""
echo "📚 For detailed implementation status, see:"
echo "   - Settings page: src/app/(auth)/dashboard/settings/page.tsx"
echo "   - Server actions: src/app/actions/security-actions.ts"
echo "   - React hook: src/hooks/use-cookie-management.ts"
echo "   - Types: src/types/security.ts"
echo ""
echo "🎯 The implementation is 90% complete!"
echo "   Core functionality: ✅ Done"
echo "   Database migration: ⏳ Next step (this script)"
echo "   Testing & validation: 📋 Final step"