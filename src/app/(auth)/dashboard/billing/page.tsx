import { ComingSoonPage } from '@/components/dashboard/coming-soon-page';
import { CreditCard } from 'lucide-react';

export default function BillingPage() {
  return (
    <ComingSoonPage
      title="Billing"
      description="Track revenue, manage payments, and view financial analytics for your apps."
      icon={CreditCard}
      features={[
        "Revenue tracking across all apps",
        "Payment processing and automation",
        "Financial reports and tax documents",
        "Subscription and billing management",
        "Multi-currency support with Base",
        "Payout scheduling and management"
      ]}
    />
  );
}