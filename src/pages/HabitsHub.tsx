import { useNavigate, useSearchParams } from 'react-router-dom';

import PageShell, { PageShellTabs } from '@/components/PageShell';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from '@/components/ui/icons';
import EventsPage from '@/pages/EventsPage';
import HabitsPage from '@/pages/HabitsPage';

/** Habits and Events under one header: only the body changes between them. */
export default function HabitsHub() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const tab = params.get('tab') === 'events' ? 'events' : 'habits';
  const eventId = tab === 'events' ? params.get('id') : null;
  const go = (value: 'habits' | 'events') => navigate(value === 'events' ? '/habits?tab=events' : '/habits');

  return (
    <PageShell
      title="Habits"
      scrollKey={`${tab}:${eventId ?? ''}`}
      navigation={
        <PageShellTabs
          bare
          ariaLabel="Habits sections"
          value={tab}
          options={[
            { value: 'habits', label: 'Habits' },
            { value: 'events', label: 'Events' },
          ]}
          onChange={go}
        />
      }
      leading={
        eventId && (
          <Button variant="ghost" size="icon-sm" onClick={() => go('events')} aria-label="Back to events">
            <ArrowLeft className="size-4" />
          </Button>
        )
      }
      actionsSlot
    >
      {tab === 'events' ? <EventsPage /> : <HabitsPage />}
    </PageShell>
  );
}
