import { useSimulation } from '../context/SimulationContext';

export function useTraffic() {
  const {
    trafficStats,
    entrySignal,
    exitSignal,
    signalRecommendation,
    applySignalRecommendation,
    activateEmergencyStop,
    resumeNormalTraffic,
    manualToggleSignal,
  } = useSimulation();

  return {
    trafficStats,
    entrySignal,
    exitSignal,
    signalRecommendation,
    applySignalRecommendation,
    activateEmergencyStop,
    resumeNormalTraffic,
    manualToggleSignal,
  };
}
