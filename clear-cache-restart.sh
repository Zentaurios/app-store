#!/bin/bash

# Clear Next.js cache and restart development server
echo "🧹 Cleaning Next.js cache..."
rm -rf .next

echo "🔄 Clearing npm cache..."
npm run build --silent || true

echo "🚀 Starting development server..."
npm run dev
