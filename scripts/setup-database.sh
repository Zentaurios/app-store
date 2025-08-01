#!/bin/bash

# Quick Database Setup for Fortress Security
# This script helps you set up the security database tables

echo "🏰 Fortress Security Database Setup"
echo "=================================="

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local not found. Please run the fortress setup first:"
    echo "   ./scripts/setup-fortress-security.sh"
    exit 1
fi

# Source environment variables
source .env.local

echo "📋 Database Setup Options:"
echo "1. Copy SQL to Supabase Dashboard (Recommended)"
echo "2. Direct database connection (if DATABASE_URL is set)"
echo "3. Initialize local Supabase"

read -p "Choose option (1-3): " choice

case $choice in
    1)
        echo ""
        echo "🎯 Option 1: Manual Setup via Supabase Dashboard"
        echo "================================================"
        echo ""
        echo "1. Go to your Supabase project dashboard"
        echo "2. Navigate to: SQL Editor"
        echo "3. Click 'New Query'"
        echo "4. Copy and paste the following file contents:"
        echo "   📄 database/fortress-security-migration.sql"
        echo "5. Click 'Run' to execute the migration"
        echo ""
        echo "📁 The migration file is located at:"
        echo "   $(pwd)/database/fortress-security-migration.sql"
        echo ""
        echo "✅ After running the SQL, your fortress security will be active!"
        ;;
    2)
        if [ -z "$DATABASE_URL" ]; then
            echo "❌ DATABASE_URL not set in .env.local"
            echo "   Add your database URL and try again"
            exit 1
        fi
        
        echo ""
        echo "🎯 Option 2: Direct Database Connection"
        echo "======================================"
        echo ""
        echo "Running fortress security migration..."
        
        if command -v psql &> /dev/null; then
            psql "$DATABASE_URL" -f database/fortress-security-migration.sql
            if [ $? -eq 0 ]; then
                echo "✅ Fortress security migration completed successfully!"
            else
                echo "❌ Migration failed. Please check your DATABASE_URL and try Option 1"
            fi
        else
            echo "❌ psql not found. Please use Option 1 (Supabase Dashboard)"
        fi
        ;;
    3)
        echo ""
        echo "🎯 Option 3: Local Supabase Setup"
        echo "================================"
        echo ""
        
        if ! command -v supabase &> /dev/null; then
            echo "❌ Supabase CLI not installed"
            echo "   Install with: npm install -g supabase"
            exit 1
        fi
        
        echo "Initializing local Supabase..."
        supabase init
        
        echo ""
        echo "📝 Next steps:"
        echo "1. Link to your project: supabase link --project-ref YOUR_PROJECT_REF"
        echo "2. Pull existing schema: supabase db pull"
        echo "3. Run migration: supabase migration up"
        ;;
    *)
        echo "❌ Invalid option. Please choose 1, 2, or 3"
        exit 1
        ;;
esac

echo ""
echo "🔍 After setup, validate your security:"
echo "   npm run security:validate-env"
echo "   npm run security:test"
echo ""
echo "🚀 Start development:"
echo "   npm run dev"
