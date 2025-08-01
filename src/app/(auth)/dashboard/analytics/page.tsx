import { ComingSoonPage } from '@/components/dashboard/coming-soon-page';
import { BarChart3 } from 'lucide-react';

export default function AnalyticsPage() {
  return (
    <ComingSoonPage
      title="Analytics"
      description="Track your app performance, user engagement, and revenue metrics."
      icon={BarChart3}
      features={[
        "Real-time app usage statistics",
        "User engagement and retention metrics",
        "Revenue tracking and financial reports",
        "Performance monitoring and uptime",
        "Geographic usage distribution",
        "Custom dashboard creation and exports"
      ]}
    />
  );
}