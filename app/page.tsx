import { getMatchdays } from '@/lib/actions';
import { ScheduleView } from '@/components/ScheduleView';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const matchdays = await getMatchdays();
  return <ScheduleView matchdays={matchdays} />;
}
