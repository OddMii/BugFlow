export const formatIncidentCode = (number: number): string => `BUG-${String(number).padStart(3, '0')}`;
