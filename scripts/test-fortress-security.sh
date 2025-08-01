#!/bin/bash

# Fortress Security Testing Script
# Comprehensive security validation for Base App Store

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Counters
TESTS_PASSED=0
TESTS_FAILED=0
TESTS_SKIPPED=0

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
    ((TESTS_PASSED++))
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
    ((TESTS_SKIPPED++))
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
    ((TESTS_FAILED++))
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Test environment configuration
test_environment() {
    print_info "Testing environment configuration..."
    
    if [ ! -f .env.local ]; then
        print_error "Environment file .env.local not found"
        return
    fi
    
    source .env.local
    
    # Test required variables
    if [ -z "$REQUEST_SIGNING_SECRET" ]; then
        print_error "REQUEST_SIGNING_SECRET not set"
    elif [ ${#REQUEST_SIGNING_SECRET} -lt 32 ]; then
        print_error "REQUEST_SIGNING_SECRET too short (minimum 32 characters)"
    else
        print_status "REQUEST_SIGNING_SECRET properly configured"
    fi
    
    if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ]; then
        print_error "NEXT_PUBLIC_SUPABASE_URL not set"
    else
        print_status "Supabase URL configured"
    fi
    
    if [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
        print_error "SUPABASE_SERVICE_ROLE_KEY not set"
    else
        print_status "Supabase service role key configured"
    fi
}

# Test security headers
test_security_headers() {
    print_info "Testing security headers..."
    
    # Start the development server if not running
    if ! curl -s http://localhost:3000 >/dev/null 2>&1; then
        print_warning "Development server not running - starting temporarily..."
        npm run dev &
        DEV_PID=$!
        sleep 5
    fi
    
    # Test security headers
    HEADERS=$(curl -s -I http://localhost:3000 2>/dev/null || echo "")
    
    if echo "$HEADERS" | grep -q "X-Frame-Options: DENY"; then
        print_status "X-Frame-Options header present"
    else
        print_error "X-Frame-Options header missing"
    fi
    
    if echo "$HEADERS" | grep -q "X-Content-Type-Options: nosniff"; then
        print_status "X-Content-Type-Options header present"
    else
        print_error "X-Content-Type-Options header missing"
    fi
    
    if echo "$HEADERS" | grep -q "Strict-Transport-Security"; then
        print_status "HSTS header present"
    else
        print_error "HSTS header missing"
    fi
    
    if echo "$HEADERS" | grep -q "Content-Security-Policy"; then
        print_status "CSP header present"
    else
        print_error "CSP header missing"
    fi
    
    # Clean up development server if we started it
    if [ ! -z "$DEV_PID" ]; then
        kill $DEV_PID 2>/dev/null || true
    fi
}

# Test rate limiting
test_rate_limiting() {
    print_info "Testing rate limiting functionality..."
    
    # Create test script
    cat > test-rate-limit.js << 'EOF'
const { RateLimiter } = require('./src/lib/security/rate-limiter');
const { RequestValidator } = require('./src/lib/security/validator');

async function testRateLimit() {
    try {
        // Initialize rate limiter
        await RateLimiter.initializeRedis();
        
        // Create test fingerprint
        const fingerprint = {
            ip: '127.0.0.1',
            userAgent: 'test-agent',
            acceptLanguage: 'en-US',
            hash: 'test123456789abc',
            riskScore: 10
        };
        
        // Test multiple requests
        let allowedCount = 0;
        for (let i = 0; i < 10; i++) {
            const result = await RateLimiter.checkRateLimit(fingerprint, 'auth');
            if (result.allowed) allowedCount++;
        }
        
        console.log(`Rate limiting test: ${allowedCount}/10 requests allowed`);
        
        if (allowedCount <= 5) {
            console.log('✅ Rate limiting working correctly');
        } else {
            console.log('❌ Rate limiting not working properly');
        }
    } catch (error) {
        console.log('❌ Rate limiting test failed:', error.message);
    }
}

testRateLimit();
EOF
    
    if node test-rate-limit.js 2>/dev/null | grep -q "Rate limiting working correctly"; then
        print_status "Rate limiting functionality working"
    else
        print_error "Rate limiting test failed"
    fi
    
    rm -f test-rate-limit.js
}

# Test intrusion detection
test_intrusion_detection() {
    print_info "Testing intrusion detection..."
    
    cat > test-intrusion.js << 'EOF'
const { IntrusionDetector } = require('./src/lib/security/intrusion-detection');

function createMockRequest(url, headers = {}) {
    return {
        nextUrl: { href: url, pathname: url, search: '' },
        headers: {
            get: (name) => headers[name] || null
        },
        method: 'GET'
    };
}

function testIntrusion() {
    try {
        // Test SQL injection detection
        const sqlRequest = createMockRequest('/api/users?id=1; DROP TABLE users;--');
        const sqlResult = IntrusionDetector.analyzeRequest(sqlRequest);
        
        if (sqlResult.isThreat) {
            console.log('✅ SQL injection detected correctly');
        } else {
            console.log('❌ SQL injection not detected');
        }
        
        // Test XSS detection
        const xssRequest = createMockRequest('/api/search?q=<script>alert("xss")</script>');
        const xssResult = IntrusionDetector.analyzeRequest(xssRequest);
        
        if (xssResult.isThreat) {
            console.log('✅ XSS attempt detected correctly');
        } else {
            console.log('❌ XSS attempt not detected');
        }
        
        // Test clean request
        const cleanRequest = createMockRequest('/api/users?page=1&limit=10');
        const cleanResult = IntrusionDetector.analyzeRequest(cleanRequest);
        
        if (!cleanResult.isThreat) {
            console.log('✅ Clean request passed correctly');
        } else {
            console.log('❌ Clean request incorrectly flagged as threat');
        }
        
    } catch (error) {
        console.log('❌ Intrusion detection test failed:', error.message);
    }
}

testIntrusion();
EOF
    
    OUTPUT=$(node test-intrusion.js 2>/dev/null)
    
    if echo "$OUTPUT" | grep -q "SQL injection detected correctly" && 
       echo "$OUTPUT" | grep -q "XSS attempt detected correctly" && 
       echo "$OUTPUT" | grep -q "Clean request passed correctly"; then
        print_status "Intrusion detection working correctly"
    else
        print_error "Intrusion detection test failed"
        echo "$OUTPUT"
    fi
    
    rm -f test-intrusion.js
}

# Test request validation
test_request_validation() {
    print_info "Testing request validation..."
    
    cat > test-validation.js << 'EOF'
const { RequestValidator } = require('./src/lib/security/validator');

function createMockRequest(pathname, headers = {}) {
    return {
        nextUrl: { pathname },
        headers: {
            get: (name) => headers[name] || null
        },
        method: 'GET'
    };
}

function testValidation() {
    try {
        // Test wallet address validation
        const validWallet = RequestValidator.validateWalletAddress('0x742d35Cc5E3AC7e0Ca4F5b3f5b0E1e0D1C8f2Ac9');
        const invalidWallet = RequestValidator.validateWalletAddress('invalid-address');
        
        if (validWallet && !invalidWallet) {
            console.log('✅ Wallet address validation working');
        } else {
            console.log('❌ Wallet address validation failed');
        }
        
        // Test UUID validation
        const validUUID = RequestValidator.validateUUID('123e4567-e89b-12d3-a456-426614174000');
        const invalidUUID = RequestValidator.validateUUID('not-a-uuid');
        
        if (validUUID && !invalidUUID) {
            console.log('✅ UUID validation working');
        } else {
            console.log('❌ UUID validation failed');
        }
        
        // Test input sanitization
        const dirtyInput = '<script>alert("xss")</script>';
        const cleanInput = RequestValidator.sanitizeInput(dirtyInput);
        
        if (!cleanInput.includes('<script>')) {
            console.log('✅ Input sanitization working');
        } else {
            console.log('❌ Input sanitization failed');
        }
        
    } catch (error) {
        console.log('❌ Request validation test failed:', error.message);
    }
}

testValidation();
EOF
    
    OUTPUT=$(node test-validation.js 2>/dev/null)
    
    if echo "$OUTPUT" | grep -q "Wallet address validation working" &&
       echo "$OUTPUT" | grep -q "UUID validation working" &&
       echo "$OUTPUT" | grep -q "Input sanitization working"; then
        print_status "Request validation working correctly"
    else
        print_error "Request validation test failed"
        echo "$OUTPUT"
    fi
    
    rm -f test-validation.js
}

# Test database security
test_database_security() {
    print_info "Testing database security configuration..."
    
    source .env.local 2>/dev/null || true
    
    if [ -z "$DATABASE_URL" ] && [ -z "$NEXT_PUBLIC_SUPABASE_URL" ]; then
        print_warning "No database configuration found - skipping database tests"
        return
    fi
    
    # Test if security tables exist (requires psql)
    if command -v psql &> /dev/null && [ -n "$DATABASE_URL" ]; then
        if psql "$DATABASE_URL" -c "\dt security_events" &>/dev/null; then
            print_status "Security events table exists"
        else
            print_error "Security events table missing - run database migration"
        fi
        
        if psql "$DATABASE_URL" -c "\dt performance_events" &>/dev/null; then
            print_status "Performance events table exists"
        else
            print_error "Performance events table missing - run database migration"
        fi
    else
        print_warning "Cannot test database - psql not available or DATABASE_URL not set"
    fi
}

# Test middleware configuration
test_middleware() {
    print_info "Testing middleware configuration..."
    
    if [ -f middleware.ts ]; then
        if grep -q "fortress" middleware.ts; then
            print_status "Fortress middleware configured"
        else
            print_error "Fortress middleware not properly configured"
        fi
        
        if grep -q "RateLimiter" middleware.ts; then
            print_status "Rate limiting middleware present"
        else
            print_error "Rate limiting middleware missing"
        fi
        
        if grep -q "IntrusionDetector" middleware.ts; then
            print_status "Intrusion detection middleware present"
        else
            print_error "Intrusion detection middleware missing"
        fi
    else
        print_error "Middleware file not found"
    fi
}

# Test TypeScript compilation
test_typescript() {
    print_info "Testing TypeScript compilation..."
    
    if npm run build --silent 2>/dev/null; then
        print_status "TypeScript compilation successful"
    else
        print_error "TypeScript compilation failed"
    fi
}

# Test dependency vulnerabilities
test_dependencies() {
    print_info "Testing dependency vulnerabilities..."
    
    AUDIT_OUTPUT=$(npm audit --audit-level=moderate 2>&1)
    
    if echo "$AUDIT_OUTPUT" | grep -q "found 0 vulnerabilities"; then
        print_status "No dependency vulnerabilities found"
    elif echo "$AUDIT_OUTPUT" | grep -q "vulnerabilities"; then
        print_error "Dependency vulnerabilities found - run 'npm audit fix'"
    else
        print_warning "Could not check dependency vulnerabilities"
    fi
}

# Generate test report
generate_report() {
    echo ""
    echo "🔒 Fortress Security Test Report"
    echo "================================"
    echo "Tests Passed:  $TESTS_PASSED"
    echo "Tests Failed:  $TESTS_FAILED"
    echo "Tests Skipped: $TESTS_SKIPPED"
    echo ""
    
    TOTAL_TESTS=$((TESTS_PASSED + TESTS_FAILED + TESTS_SKIPPED))
    if [ $TOTAL_TESTS -eq 0 ]; then
        echo "No tests run"
        exit 1
    fi
    
    SUCCESS_RATE=$((TESTS_PASSED * 100 / (TESTS_PASSED + TESTS_FAILED)))
    
    if [ $TESTS_FAILED -eq 0 ]; then
        print_status "All security tests passed! Success rate: ${SUCCESS_RATE}%"
        echo "🏰 Your fortress is secure!"
    elif [ $SUCCESS_RATE -ge 80 ]; then
        print_warning "Most security tests passed. Success rate: ${SUCCESS_RATE}%"
        echo "⚠️  Please address the failed tests before production deployment"
    else
        print_error "Multiple security tests failed. Success rate: ${SUCCESS_RATE}%"
        echo "🚨 Critical security issues detected - DO NOT deploy to production"
        exit 1
    fi
}

# Main execution
main() {
    echo "🏰 Fortress Security Testing for Base App Store"
    echo "==============================================="
    
    test_environment
    test_security_headers
    test_rate_limiting
    test_intrusion_detection
    test_request_validation
    test_database_security
    test_middleware
    test_typescript
    test_dependencies
    
    generate_report
}

# Run main function
main "$@"
