import type { ActivityKind } from '../../utils/getActivityEvents';

const PATHS: Record<ActivityKind, string> = {
  created: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8v8M8 12h8',
  investigating: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4 4',
  resolved: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12l3 3 5-6',
  reopened: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
  opened: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5',
};

interface Props {
  kind: ActivityKind;
}

const ActivityIcon = ({ kind }: Props) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[kind]} />
  </svg>
);

export default ActivityIcon;
