'use client'

import { ReactNode } from 'react'
import { OnchainKitProvider } from '@coinbase/onchainkit'
import { base } from 'viem/chains'
import { WagmiProvider, createConfig, http } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { coinbaseWallet } from 'wagmi/connectors'
import { ThemeProvider } from 'next-themes'
import { OnchainKitAuthProvider } from '@/components/wallet/onchain-auth-hook'

const queryClient = new QueryClient()

const wagmiConfig = createConfig({
  chains: [base],
  connectors: [
    coinbaseWallet({
      appName: 'Base App Store',
      appLogoUrl: 'https://avatars.githubusercontent.com/u/108554348?s=280&v=4', // Use GitHub's Base logo
      preference: 'smartWalletOnly',
    }),
  ],
  transports: {
    [base.id]: http(),
  },
})

interface ProvidersProps {
  children: ReactNode
}

function WalletProviders({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <OnchainKitProvider
          apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_CLIENT_KEY}
          chain={base}
          config={{
            appearance: {
              name: 'Base App Store',
              logo: 'https://avatars.githubusercontent.com/u/108554348?s=280&v=4', // Use GitHub's Base logo
              mode: 'auto', // auto respects user's theme preference
              theme: 'default', // Use default theme instead of 'base'
            },
            wallet: {
              display: 'modal',
              termsUrl: '/terms',
              privacyUrl: '/privacy',
            },
          }}
        >
          <OnchainKitAuthProvider>
            {children}
          </OnchainKitAuthProvider>
        </OnchainKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export function Providers({ children }: ProvidersProps) {
  return (
    <ThemeProvider
      attribute="data-theme"
      defaultTheme="system"
      enableSystem
      themes={['light', 'dark']}
      disableTransitionOnChange={false}
    >
      <WalletProviders>
        {children}
      </WalletProviders>
    </ThemeProvider>
  )
}