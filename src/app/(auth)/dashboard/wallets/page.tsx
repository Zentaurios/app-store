import { ComingSoonPage } from '@/components/dashboard/coming-soon-page';
import { Wallet } from 'lucide-react';

export default function WalletsPage() {
  return (
    <ComingSoonPage
      title="Wallets"
      description="Manage multiple wallets for payments, storage, and blockchain interactions."
      icon={Wallet}
      features={[
        "Base wallet integration for payments",
        "Arweave wallet for permanent storage",
        "Sui wallet for Walrus decentralized storage",
        "Multi-chain wallet management",
        "Transaction history and monitoring",
        "Automated payment routing and processing"
      ]}
    />
  );
}