import { useSimulation } from '../context/SimulationContext';

export function useSensors() {
  const { bends, selectedBend, setSelectedBend, refreshTelemetry } = useSimulation();
  return {
    bends,
    selectedBend,
    setSelectedBend,
    refreshTelemetry,
  };
}
