'use client'

import { ReactNode } from 'react'
import { OnchainKitProvider } from '@coinbase/onchainkit'
import { base, mainnet } from 'viem/chains'
import { WagmiProvider, createConfig, http, createStorage, cookieStorage, State } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { coinbaseWallet } from 'wagmi/connectors'
import { ThemeProvider } from 'next-themes'
import { AuthProvider } from '@/lib/auth-context'
import { LoadingProvider } from '@/lib/loading-provider'

// Create clients outside component to avoid recreation
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: false,
    },
  },
})

export const wagmiConfig = createConfig({
  chains: [base, mainnet],
  connectors: [
    coinbaseWallet({
      appName: 'Base App Store',
      appLogoUrl: 'https://localhost:3000/logo/Base_Symbol_Blue.svg', // Use full URL
    }),
  ],
  transports: {
    // Use Coinbase RPC with CLIENT KEY if available, fallback to public RPC
    [base.id]: process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY 
      ? http(`https://api.developer.coinbase.com/rpc/v1/base/${process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY}`)
      : http('https://mainnet.base.org'), // Public Base RPC fallback
    [mainnet.id]: http('https://ethereum.publicnode.com'), // Public Ethereum RPC
  },
  storage: createStorage({
    storage: cookieStorage,
  }),
  ssr: true, // Enable SSR support
})

interface ProvidersProps {
  children: ReactNode
  initialState?: State
}

export default function Providers({ children, initialState }: ProvidersProps) {
  return (
    <ThemeProvider
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      themes={['light', 'dark']}
      disableTransitionOnChange={false}
      suppressHydrationWarning
    >
      <WagmiProvider config={wagmiConfig} initialState={initialState}>
        <QueryClientProvider client={queryClient}>
          <OnchainKitProvider
            apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY}
            chain={base}
            config={{
              appearance: {
                name: 'Base App Store',
                logo: 'https://localhost:3000/logo/Base_Symbol_Blue.svg', // Use full URL
                mode: 'auto', // Automatically detect light/dark
                theme: 'custom', // Use our custom theme
              },
              wallet: {
                display: 'modal',
                termsUrl: '/terms',
                privacyUrl: '/privacy',
                supportedWallets: {
                  rabby: true,
                  trust: true,
                  frame: true,
                },
              },
            }}
          >
            <LoadingProvider>
              <AuthProvider>
                {children}
              </AuthProvider>
            </LoadingProvider>
          </OnchainKitProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </ThemeProvider>
  )
}