import { PageHero } from '@/components/PageHero';
import { NotificationBoard } from '@/components/NotificationBoard';

export default function NotificationsPage() {
  return (
    <>
      <PageHero
        titleAccent="Notification"
        description="Informasi terbaru untuk seluruh pengguna Casting Tools."
      />
      <NotificationBoard />
    </>
  );
}
