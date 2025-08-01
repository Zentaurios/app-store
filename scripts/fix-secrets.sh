#!/bin/bash

# Quick fix for missing security secrets

echo "🔧 Fixing missing security secrets..."

# Check if secrets are already present
if grep -q "REQUEST_SIGNING_SECRET=" .env.local && ! grep -q "REQUEST_SIGNING_SECRET=$" .env.local; then
    echo "✅ REQUEST_SIGNING_SECRET already exists"
else
    echo "REQUEST_SIGNING_SECRET=$(openssl rand -hex 32)" >> .env.local
    echo "✅ Generated REQUEST_SIGNING_SECRET"
fi

if grep -q "SESSION_SECRET=" .env.local && ! grep -q "SESSION_SECRET=$" .env.local; then
    echo "✅ SESSION_SECRET already exists"
else
    echo "SESSION_SECRET=$(openssl rand -hex 32)" >> .env.local
    echo "✅ Generated SESSION_SECRET"
fi

if grep -q "CSRF_SECRET=" .env.local && ! grep -q "CSRF_SECRET=$" .env.local; then
    echo "✅ CSRF_SECRET already exists"
else
    echo "CSRF_SECRET=$(openssl rand -hex 32)" >> .env.local
    echo "✅ Generated CSRF_SECRET"
fi

echo ""
echo "🎉 Security secrets generated!"
echo "Now run: npm run security:validate-env"
