import { ComingSoonPage } from '@/components/dashboard/coming-soon-page';
import { Bell } from 'lucide-react';

export default function NotificationsPage() {
  return (
    <ComingSoonPage
      title="Notifications"
      description="Stay updated with app activity, system alerts, and important updates."
      icon={Bell}
      features={[
        "Real-time app activity notifications",
        "System maintenance and update alerts",
        "Revenue and payment notifications",
        "Security alerts and warnings",
        "Community interactions and mentions",
        "Customizable notification preferences"
      ]}
    />
  );
}