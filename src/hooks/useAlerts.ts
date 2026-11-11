import { useSimulation } from '../context/SimulationContext';

export function useAlerts() {
  const { alerts, emergencyModeActive, emergencyDetails, resolveIncident } = useSimulation();
  return {
    alerts,
    emergencyModeActive,
    emergencyDetails,
    resolveIncident,
  };
}
