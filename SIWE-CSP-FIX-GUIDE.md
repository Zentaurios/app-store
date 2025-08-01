# SIWE Authentication CSP Fix - Implementation Guide

## Problem Identified
The Content Security Policy (CSP) in both middleware and Next.js configuration was blocking external domains required for Sign-In With Ethereum (SIWE) authentication, causing these errors:

```
Fetch API cannot load https://api.developer.coinbase.com/rpc/v1/base/... 
Refused to connect because it violates the document's Content Security Policy.

Fetch API cannot load https://eth.merkle.io/. 
Refused to connect because it violates the document's Content Security Policy.
```

## Changes Made

### 1. Updated `src/middleware.ts`
**Location**: Line ~234-260 (CSP configuration)

**Before**: Limited connect-src domains
```typescript
"connect-src 'self' https://*.supabase.co https://www.google-analytics.com https://vitals.vercel-insights.com"
```

**After**: Added all necessary wallet/blockchain domains
```typescript
"connect-src 'self' https://*.supabase.co https://www.google-analytics.com https://vitals.vercel-insights.com https://api.developer.coinbase.com https://*.coinbase.com https://eth.merkle.io https://*.base.org https://base-mainnet.g.alchemy.com https://mainnet.base.org https://rpc.ankr.com https://base.blockpi.network https://*.metamask.io https://metamask-sdk.api.cx.metamask.io https://*.walletconnect.com https://*.walletconnect.org https://bridge.walletconnect.org https://relay.walletconnect.com https://*.infura.io https://cloudflare-eth.com"
```

Also updated `frame-src` to allow wallet frames:
```typescript
"frame-src 'self' https://*.coinbase.com https://coinbase.com https://*.metamask.io https://connect.trezor.io"
```

**Added CSP debugging logs** for wallet routes to verify correct domains are included.

### 2. Updated `next.config.ts`
**Location**: Line ~10-30 (CSP headers configuration)

**DISABLED Next.js CSP** to avoid conflicts with middleware CSP:
```typescript
// Content Security Policy - DISABLED (handled by middleware)
// {
//   key: 'Content-Security-Policy',
//   ...
```

**Why**: Having CSP in both middleware and Next.js config caused conflicts and unpredictable behavior.

### 3. Created Debug Tools
- **`scripts/debug-metamask-csp.sh`** - Comprehensive CSP debugging script
- **`src/app/csp-test/page.tsx`** - Browser-based CSP testing tool
- **Updated `scripts/test-wallet-csp.sh`** - Enhanced domain testing

## Domains Added for SIWE Support

| Domain | Purpose |
|--------|---------|
| `api.developer.coinbase.com` | Base RPC endpoint for OnchainKit |
| `eth.merkle.io` | ENS name resolution |
| `*.coinbase.com` | Coinbase Wallet SDK |
| `*.base.org` | Base network endpoints |
| `base-mainnet.g.alchemy.com` | Alchemy Base RPC |
| `mainnet.base.org` | Official Base RPC |
| `rpc.ankr.com` | Ankr RPC services |
| `base.blockpi.network` | BlockPI RPC services |
| `*.metamask.io` | MetaMask wallet provider |
| `metamask-sdk.api.cx.metamask.io` | MetaMask SDK API |
| `*.walletconnect.com` | WalletConnect protocol |
| `*.walletconnect.org` | WalletConnect services |
| `bridge.walletconnect.org` | WalletConnect bridge |
| `relay.walletconnect.com` | WalletConnect relay |
| `*.infura.io` | Infura RPC services |
| `cloudflare-eth.com` | Cloudflare Ethereum gateway |

## Testing Instructions

### 1. Clear Cache and Restart
```bash
# Use the comprehensive debug script (RECOMMENDED)
chmod +x scripts/debug-metamask-csp.sh
./scripts/debug-metamask-csp.sh

# OR use the existing fresh restart script
chmod +x scripts/fresh-restart.sh
./scripts/fresh-restart.sh
```

### 2. Test CSP Configuration

**Option A: Browser-based testing (RECOMMENDED)**
1. Visit http://localhost:3000/csp-test
2. Click "Test Wallet Domains"
3. Look for ❌ errors indicating CSP blocks
4. ⚠️ warnings are usually OK (CSP allows, but endpoint doesn't exist)
5. ✅ means CSP allows the connection

**Option B: Command line testing**
```bash
chmod +x scripts/test-wallet-csp.sh
./scripts/test-wallet-csp.sh
```

### 3. Manual Testing Steps
1. Open http://localhost:3000 in browser
2. Open DevTools Console (F12)
3. Try connecting your wallet
4. **Check for CSP violations** in console
5. Test SIWE authentication flow
6. Verify creator dashboard access works

### 4. Debug CSP Issues
If still seeing CSP errors:

1. **Check actual CSP header being sent**:
   ```bash
   curl -I http://localhost:3000 | grep -i content-security-policy
   ```

2. **Hard refresh browser** (Ctrl+Shift+R / Cmd+Shift+R)

3. **Try incognito/private browsing mode**

4. **Check middleware logs** for CSP debug messages

5. **Verify domains in middleware**: Look for this log in terminal:
   ```
   🔒 CSP for wallet route: {
     connectSrcIncludes: {
       metamask: true,
       coinbase: true,
       walletconnect: true
     }
   }
   ```

### 5. Monitor for Additional CSP Violations
If you see new CSP errors like:
```
Refused to connect to 'https://some-new-domain.com' because it violates CSP
```

Add the domain to both files:
- `src/middleware.ts` (connect-src)
- `next.config.ts` (connect-src)

## Environment Variables Required
Ensure these are set in `.env.local`:
```
NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY=0b986223-e128-4ef3-ba4d-a123787b43cf
NEXT_PUBLIC_WALLET_CONNECT_PROJECT_ID=a6f95cda1ea187e7006148e25d173ccf
NEXT_PUBLIC_CHAIN_ID=8453
WALLET_HASH_SECRET=your_secret_key
```

## Expected Results
After these changes:
- ✅ Wallet connection should work without CSP errors
- ✅ SIWE authentication flow should complete
- ✅ Creator dashboard should be accessible
- ✅ OnchainKit components should function properly
- ✅ ENS name resolution should work

## Troubleshooting

### If CSP errors persist:
1. Check browser console for specific blocked domains
2. Add missing domains to both CSP configurations
3. Clear browser cache completely
4. Restart development server

### If authentication still fails:
1. Verify environment variables are correct
2. Check SIWE message generation in `/api/auth/wallet`
3. Verify JWT token creation/validation
4. Check middleware auth status logs

## Security Notes
- CSP is still restrictive - only necessary domains added
- frame-src only allows trusted wallet providers
- All connections require HTTPS except localhost
- Rate limiting and security headers remain active

This fix maintains security while enabling full SIWE functionality.
