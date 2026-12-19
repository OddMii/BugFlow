import useStoredIncidents from './useStoredIncidents';

const useProjectIncidentsCleanup = () => {
  const { allIncidents, setIncidents, counters, setCounters } = useStoredIncidents();

  const countProjectIncidents = (projectId: string) =>
    allIncidents.filter((incident) => incident.projectId === projectId).length;

  const deleteProjectIncidents = (projectId: string) => {
    if (countProjectIncidents(projectId) > 0) {
      setIncidents((current) => current.filter((incident) => incident.projectId !== projectId));
    }
    if (projectId in counters) {
      setCounters(({ [projectId]: _deleted, ...others }) => others);
    }
  };

  return { countProjectIncidents, deleteProjectIncidents };
};

export default useProjectIncidentsCleanup;
