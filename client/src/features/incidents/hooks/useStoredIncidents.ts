import { useAtom } from 'jotai';
import { incidentCountersAtom, incidentsAtom } from '../store/incidentAtoms';

const useStoredIncidents = () => {
  const [allIncidents, setIncidents] = useAtom(incidentsAtom);
  const [counters, setCounters] = useAtom(incidentCountersAtom);

  return { allIncidents, setIncidents, counters, setCounters };
};

export default useStoredIncidents;
