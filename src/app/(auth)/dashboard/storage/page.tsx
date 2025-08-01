import { ComingSoonPage } from '@/components/dashboard/coming-soon-page';
import { Database } from 'lucide-react';

export default function StoragePage() {
  return (
    <ComingSoonPage
      title="Storage"
      description="Manage your decentralized storage across Arweave and Walrus networks."
      icon={Database}
      features={[
        "Arweave permanent storage management",
        "Walrus on Sui dynamic file storage",
        "File versioning and backup systems",
        "Decentralized CDN integration",
        "Storage cost optimization",
        "File sharing and access controls"
      ]}
    />
  );
}