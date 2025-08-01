#!/bin/bash

# Fortress Security Setup Script
# Initializes comprehensive security infrastructure for Base App Store

set -e

echo "🔒 Starting Fortress Security Setup..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check if required tools are installed
check_dependencies() {
    print_info "Checking dependencies..."
    
    # Check for Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed"
        exit 1
    fi
    
    # Check for npm
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed"
        exit 1
    fi
    
    # Check for psql (optional, for database setup)
    if ! command -v psql &> /dev/null; then
        print_warning "psql not found - database migration will need to be run manually"
    fi
    
    print_status "Dependencies check completed"
}

# Generate secure secrets
generate_secrets() {
    print_info "Generating cryptographically secure secrets..."
    
    # Generate REQUEST_SIGNING_SECRET (64 characters)
    REQUEST_SIGNING_SECRET=$(openssl rand -hex 32)
    
    # Generate SESSION_SECRET (64 characters)
    SESSION_SECRET=$(openssl rand -hex 32)
    
    # Generate CSRF_SECRET (64 characters)
    CSRF_SECRET=$(openssl rand -hex 32)
    
    print_status "Secure secrets generated"
}

# Setup environment file
setup_environment() {
    print_info "Setting up environment configuration..."
    
    if [ ! -f .env.local ]; then
        print_info "Creating .env.local from fortress template..."
        cp .env.fortress .env.local
        
        # Replace placeholder secrets with generated ones
        if [[ "$OSTYPE" == "darwin"* ]]; then
            # macOS
            sed -i '' "s/REQUEST_SIGNING_SECRET=.*/REQUEST_SIGNING_SECRET=${REQUEST_SIGNING_SECRET}/" .env.local
            sed -i '' "s/SESSION_SECRET=.*/SESSION_SECRET=${SESSION_SECRET}/" .env.local
            sed -i '' "s/CSRF_SECRET=.*/CSRF_SECRET=${CSRF_SECRET}/" .env.local
        else
            # Linux
            sed -i "s/REQUEST_SIGNING_SECRET=.*/REQUEST_SIGNING_SECRET=${REQUEST_SIGNING_SECRET}/" .env.local
            sed -i "s/SESSION_SECRET=.*/SESSION_SECRET=${SESSION_SECRET}/" .env.local
            sed -i "s/CSRF_SECRET=.*/CSRF_SECRET=${CSRF_SECRET}/" .env.local
        fi
        
        print_status "Environment file created with secure secrets"
        print_warning "Please update .env.local with your Supabase and other service credentials"
    else
        print_warning ".env.local already exists - skipping environment setup"
    fi
}

# Install security dependencies
install_dependencies() {
    print_info "Installing security dependencies..."
    
    # Add security-related dependencies if not already present
    npm install --save @supabase/supabase-js
    npm install --save-dev @types/node
    
    print_status "Security dependencies installed"
}

# Run database migration
run_database_migration() {
    print_info "Running fortress security database migration..."
    
    if command -v psql &> /dev/null && [ -n "$DATABASE_URL" ]; then
        print_info "Running migration with psql..."
        psql "$DATABASE_URL" -f database/fortress-security-migration.sql
        print_status "Database migration completed"
    else
        print_warning "Database migration needs to be run manually:"
        print_info "Run: psql your_database_url -f database/fortress-security-migration.sql"
        print_info "Or run the SQL file in your Supabase dashboard"
    fi
}

# Setup security monitoring
setup_monitoring() {
    print_info "Setting up security monitoring..."
    
    # Create logs directory
    mkdir -p logs/security
    
    # Create monitoring configuration
    cat > security-config.json << EOF
{
  "security": {
    "level": "fortress",
    "monitoring": {
      "enabled": true,
      "logLevel": "warn",
      "realTimeAlerts": true
    },
    "rateLimiting": {
      "enabled": true,
      "strictMode": true
    },
    "intrusionDetection": {
      "enabled": true,
      "autoBlock": true
    },
    "requestSigning": {
      "enabled": true,
      "strictMode": true
    }
  }
}
EOF
    
    print_status "Security monitoring configured"
}

# Validate security configuration
validate_configuration() {
    print_info "Validating security configuration..."
    
    # Check if all required environment variables are set
    source .env.local 2>/dev/null || true
    
    errors=0
    
    if [ -z "$REQUEST_SIGNING_SECRET" ] || [ ${#REQUEST_SIGNING_SECRET} -lt 32 ]; then
        print_error "REQUEST_SIGNING_SECRET is missing or too short"
        ((errors++))
    fi
    
    if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ]; then
        print_error "NEXT_PUBLIC_SUPABASE_URL is missing"
        ((errors++))
    fi
    
    if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
        print_error "SUPABASE_SERVICE_ROLE_KEY is missing"
        ((errors++))
    fi
    
    if [ $errors -eq 0 ]; then
        print_status "Security configuration validation passed"
    else
        print_error "Security configuration validation failed with $errors errors"
        print_warning "Please update .env.local with missing variables"
    fi
}

# Setup package.json scripts
setup_scripts() {
    print_info "Adding security scripts to package.json..."
    
    # Create a temporary script to update package.json
    node << 'EOF'
const fs = require('fs');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));

packageJson.scripts = packageJson.scripts || {};

// Add security scripts
Object.assign(packageJson.scripts, {
  'security:setup': 'bash scripts/setup-fortress-security.sh',
  'security:test': 'bash scripts/test-fortress-security.sh',
  'security:audit': 'npm audit && bash scripts/test-fortress-security.sh',
  'security:validate-env': 'node scripts/validate-env.js',
  'security:monitor': 'node scripts/security-monitor.js',
  'security:report': 'node scripts/generate-security-report.js'
});

fs.writeFileSync('package.json', JSON.stringify(packageJson, null, 2));
EOF
    
    print_status "Security scripts added to package.json"
}

# Main execution
main() {
    echo "🏰 Fortress Security Setup for Base App Store"
    echo "=============================================="
    
    check_dependencies
    generate_secrets
    setup_environment
    install_dependencies
    setup_monitoring
    setup_scripts
    validate_configuration
    
    echo ""
    echo "🎉 Fortress Security Setup Completed!"
    echo ""
    print_status "Security infrastructure initialized"
    print_info "Next steps:"
    echo "  1. Update .env.local with your Supabase credentials"
    echo "  2. Run database migration: npm run db:migrate"
    echo "  3. Test security: npm run security:test"
    echo "  4. Start development: npm run dev"
    echo ""
    print_warning "Remember to never commit .env.local to version control!"
}

# Run main function
main "$@"
