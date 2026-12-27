import type { ActivityActor, ActivityKind } from '../../utils/getActivityEvents';

type IconName = 'User' | 'Zap' | 'Search' | 'CircleCheck' | 'RotateCcw' | 'RefreshCw';

// Drawn like the Lucide icons with the same names.
const PATHS: Record<IconName, string> = {
  User: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M5 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2',
  Zap: 'M13 2 3 14h9l-1 8 10-12h-9z',
  Search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4',
  CircleCheck: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12l3 3 5-6',
  RotateCcw: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
  RefreshCw: 'M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5l2-2.5M20 20v-5h-5',
};

const ICONS: Record<ActivityKind, Record<ActivityActor, IconName>> = {
  created: { user: 'User', system: 'Zap' },
  investigating: { user: 'Search', system: 'Search' },
  resolved: { user: 'CircleCheck', system: 'CircleCheck' },
  reopened: { user: 'RotateCcw', system: 'RefreshCw' },
  opened: { user: 'RotateCcw', system: 'RefreshCw' },
};

interface Props {
  kind: ActivityKind;
  actor: ActivityActor;
}

const ActivityIcon = ({ kind, actor }: Props) => {
  const name = ICONS[kind][actor];

  return (
    <svg data-icon={name} aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
};

export default ActivityIcon;
