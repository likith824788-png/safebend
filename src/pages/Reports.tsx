import React, { useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  RefreshCw,
  CheckCircle2,
  Calendar,
  Layers,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { useSimulation } from '../context/SimulationContext';
import { downloadCSV } from '../utils/csvExport';

type ReportType =
  | 'daily_traffic'
  | 'incident_report'
  | 'sensor_health'
  | 'traffic_prediction'
  | 'system_performance';

export const Reports: React.FC = () => {
  const { bends, alerts, trafficStats, systemHealth, weather, addToast } = useSimulation();

  const [selectedReport, setSelectedReport] = useState<ReportType>('daily_traffic');
  const [generatedDate, setGeneratedDate] = useState<string>(new Date().toLocaleString());
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const handleGenerateReport = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setGeneratedDate(new Date().toLocaleString());
      setIsGenerating(false);
      addToast('Report Compiled', 'Fresh telemetry synthesized from all 8 bends.', 'success');
    }, 600);
  };

  const handleDownloadCSV = () => {
    let filename = `SafeBend_${selectedReport}_${Date.now()}`;
    let headers: string[] = [];
    let rows: (string | number)[][] = [];

    switch (selectedReport) {
      case 'daily_traffic':
        filename = 'SafeBend_Daily_Traffic_Report';
        headers = ['Point_ID', 'Vehicles_Per_Hour', 'Average_Speed_KMH', 'Stopped_Vehicles', 'Status'];
        rows = trafficStats.flowBreakdown.map((item) => [
          item.point,
          item.vehiclesPerHour,
          item.avgSpeedKmh,
          item.stoppedVehicles,
          item.status,
        ]);
        break;

      case 'incident_report':
        filename = 'SafeBend_Incident_Log';
        headers = ['Incident_ID', 'Bend_ID', 'Type', 'Severity', 'Confidence_Pct', 'Detected_At', 'Status'];
        rows = alerts.map((a) => [
          a.id,
          a.bendId,
          a.title,
          a.severity,
          Math.round(a.confidence * 100),
          a.detectedAt,
          a.status,
        ]);
        break;

      case 'sensor_health':
        filename = 'SafeBend_Sensor_Health_Report';
        headers = [
          'Bend_ID',
          'Bend_Name',
          'IR_Detected',
          'Acceleration_g',
          'Gyro_Tilt_Deg',
          'Vibration_Index',
          'Status',
          'Last_Updated',
        ];
        rows = bends.map((b) => [
          b.id,
          b.name,
          b.sensors.irDetected ? 'TRUE' : 'FALSE',
          b.sensors.acceleration,
          b.sensors.gyroTilt,
          b.sensors.vibration,
          b.status,
          b.lastUpdated,
        ]);
        break;

      case 'traffic_prediction':
        filename = 'SafeBend_Prediction_Report';
        headers = ['Model_Name', 'Accuracy', 'Task', 'Inference_Output', 'Confidence_Metric'];
        rows = [
          ['XGBoost', '94.2%', 'Traffic Congestion', 'High congestion predicted in 18 min', '78.4%'],
          ['LSTM', '92.8%', 'Traffic Flow Forecast', '+23% flow surge next 30 min', '108 veh/min'],
          ['Random Forest', '91.5%', 'Risk Classification', 'Bend 4 elevated hazard', '74 / 100'],
          ['Isolation Forest', '95.1%', 'Anomaly Detection', 'Bend 7 vibration anomaly', '0.042'],
          ['1D-CNN', '96.4%', 'Accident Impact Detection', 'Nominal waveform pattern', '3.2%'],
        ];
        break;

      case 'system_performance':
        filename = 'SafeBend_System_Performance';
        headers = ['Subsystem', 'Operational_Status', 'Metric_Value'];
        rows = [
          ['Sensor Network Reachability', 'ONLINE', `${systemHealth.sensorNetworkPercent}%`],
          ['Communication Mesh', systemHealth.communicationStatus, 'Low-Power LoRa/GSM Gateway'],
          ['Cloud Firestore Backend', systemHealth.firebaseStatus, 'Synchronized'],
          ['ML Inference Engine', systemHealth.mlServiceStatus, 'Active'],
          ['Entry ESP32 Node', systemHealth.entryEsp32Status, 'Operational'],
          ['Exit ESP32 Node', systemHealth.exitEsp32Status, 'Operational'],
          ['Solar Power Array', 'NOMINAL', `${systemHealth.solarPowerPercent}%`],
          ['Battery Reserves', 'OPTIMAL', `${systemHealth.batteryPowerPercent}%`],
        ];
        break;
    }

    downloadCSV(filename, rows, headers);
    addToast('CSV Downloaded', `${filename}.csv saved successfully.`, 'info');
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400" />
            <h1 className="text-xl sm:text-2xl font-black text-white font-mono-num tracking-wide">
              Official Corridor Telemetry Reports
            </h1>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit-ready export of traffic volume, safety incidents, sensor health, and AI forecasts
          </p>
        </div>

        {/* Action Buttons (Section 25) */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>{isGenerating ? 'Compiling...' : 'Generate Report'}</span>
          </button>

          <button
            onClick={handleDownloadCSV}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition shadow-md shadow-cyan-950"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition"
          >
            <Printer className="w-3.5 h-3.5 text-slate-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Report Type Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {[
          { id: 'daily_traffic', title: 'Daily Traffic Report' },
          { id: 'incident_report', title: 'Incident Report' },
          { id: 'sensor_health', title: 'Sensor Health Report' },
          { id: 'traffic_prediction', title: 'Traffic Prediction Report' },
          { id: 'system_performance', title: 'System Performance Report' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedReport(tab.id as ReportType)}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition ${
              selectedReport === tab.id
                ? 'bg-cyan-950/80 border border-cyan-700 text-cyan-300 font-bold shadow'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {tab.title}
          </button>
        ))}
      </div>

      {/* Report Document Preview */}
      <div className="rounded-xl glass-panel border border-slate-800 p-6 shadow-2xl space-y-6 bg-[#0a101f]">
        {/* Report Top Meta */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-2">
          <div>
            <span className="text-[10px] font-mono text-cyan-400 uppercase font-bold tracking-widest">
              SAFEBEND INTELLIGENT TRANSPORT SYSTEMS
            </span>
            <h2 className="text-lg font-black text-white uppercase tracking-wide">
              {selectedReport.replace('_', ' ')}
            </h2>
            <p className="text-xs text-slate-400">
              Corridor Sector: Anamalai Ghats Pass • Section Km 0.0 to Km 14.8
            </p>
          </div>

          <div className="text-right text-xs font-mono text-slate-400">
            <div>Generated: {generatedDate}</div>
            <div>Auth: SafeBend Operations Division</div>
          </div>
        </div>

        {/* Executive Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Total Vehicles</span>
            <span className="text-white font-mono font-bold text-base">
              {trafficStats.totalVehiclesPassedToday}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Active Incidents</span>
            <span className="text-amber-400 font-mono font-bold text-base">
              {alerts.filter((a) => a.status === 'active').length}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Network Reachability</span>
            <span className="text-emerald-400 font-mono font-bold text-base">
              {systemHealth.sensorNetworkPercent}%
            </span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase font-bold">Surface Friction</span>
            <span className="text-slate-200 font-mono font-bold text-base">
              {weather.roadSurfaceCondition}
            </span>
          </div>
        </div>

        {/* Dynamic Table Preview according to selected tab */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Detailed Telemetry Extract
          </h3>

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-[#090f1d] text-[10px] uppercase font-bold text-slate-400 border-b border-slate-800">
                {selectedReport === 'daily_traffic' && (
                  <tr>
                    <th className="px-4 py-2.5">Route Point</th>
                    <th className="px-4 py-2.5">Flow Rate (Veh/Hr)</th>
                    <th className="px-4 py-2.5">Average Speed</th>
                    <th className="px-4 py-2.5">Stopped Vehicles</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                )}
                {selectedReport === 'incident_report' && (
                  <tr>
                    <th className="px-4 py-2.5">Incident ID</th>
                    <th className="px-4 py-2.5">Bend</th>
                    <th className="px-4 py-2.5">Classification</th>
                    <th className="px-4 py-2.5">Severity</th>
                    <th className="px-4 py-2.5">Confidence</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                )}
                {selectedReport === 'sensor_health' && (
                  <tr>
                    <th className="px-4 py-2.5">Bend</th>
                    <th className="px-4 py-2.5">IR Optical</th>
                    <th className="px-4 py-2.5">Acceleration</th>
                    <th className="px-4 py-2.5">Gyro Tilt</th>
                    <th className="px-4 py-2.5">Vibration Index</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                )}
                {selectedReport === 'traffic_prediction' && (
                  <tr>
                    <th className="px-4 py-2.5">AI Architecture</th>
                    <th className="px-4 py-2.5">Target Objective</th>
                    <th className="px-4 py-2.5">Accuracy</th>
                    <th className="px-4 py-2.5">Simulated Output</th>
                  </tr>
                )}
                {selectedReport === 'system_performance' && (
                  <tr>
                    <th className="px-4 py-2.5">Subsystem Node</th>
                    <th className="px-4 py-2.5">Hardware Role</th>
                    <th className="px-4 py-2.5">Operational Status</th>
                    <th className="px-4 py-2.5">Health Score</th>
                  </tr>
                )}
              </thead>

              <tbody className="divide-y divide-slate-800/70 font-mono text-[11px]">
                {selectedReport === 'daily_traffic' &&
                  trafficStats.flowBreakdown.map((item) => (
                    <tr key={item.point} className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-white">{item.point}</td>
                      <td className="px-4 py-2 text-cyan-300">{item.vehiclesPerHour}</td>
                      <td className="px-4 py-2">{item.avgSpeedKmh} km/h</td>
                      <td className="px-4 py-2">{item.stoppedVehicles}</td>
                      <td className="px-4 py-2 uppercase text-emerald-400">{item.status}</td>
                    </tr>
                  ))}

                {selectedReport === 'incident_report' &&
                  alerts.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 text-slate-400">{a.id}</td>
                      <td className="px-4 py-2 font-bold text-white">{a.bendName}</td>
                      <td className="px-4 py-2 text-slate-200">{a.title}</td>
                      <td className="px-4 py-2 uppercase font-bold text-red-400">{a.severity}</td>
                      <td className="px-4 py-2 text-cyan-300">{Math.round(a.confidence * 100)}%</td>
                      <td className="px-4 py-2 uppercase">{a.status}</td>
                    </tr>
                  ))}

                {selectedReport === 'sensor_health' &&
                  bends.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-white">{b.id}</td>
                      <td className="px-4 py-2 text-emerald-400">
                        {b.sensors.irDetected ? 'ACTIVE' : 'IDLE'}
                      </td>
                      <td className="px-4 py-2">{b.sensors.acceleration} g</td>
                      <td className="px-4 py-2">{b.sensors.gyroTilt}°</td>
                      <td className="px-4 py-2">{b.sensors.vibration} (Norm)</td>
                      <td className="px-4 py-2 uppercase text-emerald-400">{b.status}</td>
                    </tr>
                  ))}

                {selectedReport === 'traffic_prediction' && (
                  <>
                    <tr className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-cyan-300">XGBoost</td>
                      <td className="px-4 py-2">Congestion Prediction</td>
                      <td className="px-4 py-2">94.2%</td>
                      <td className="px-4 py-2 text-amber-300">High congestion in 18 min</td>
                    </tr>
                    <tr className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-cyan-300">LSTM</td>
                      <td className="px-4 py-2">Flow Rate Forecasting</td>
                      <td className="px-4 py-2">92.8%</td>
                      <td className="px-4 py-2 text-emerald-300">+23% surge next 30 min</td>
                    </tr>
                    <tr className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-cyan-300">Random Forest</td>
                      <td className="px-4 py-2">Risk Classification</td>
                      <td className="px-4 py-2">91.5%</td>
                      <td className="px-4 py-2 text-orange-300">Bend 4 High Risk</td>
                    </tr>
                  </>
                )}

                {selectedReport === 'system_performance' && (
                  <>
                    <tr className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-white">Entry ESP32 Node</td>
                      <td className="px-4 py-2">Entrance Signal & LoRa Gateway</td>
                      <td className="px-4 py-2 text-emerald-400">ONLINE</td>
                      <td className="px-4 py-2 text-cyan-300">99.8%</td>
                    </tr>
                    <tr className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-white">Exit ESP32 Node</td>
                      <td className="px-4 py-2">Exit Signal & Egress Gateway</td>
                      <td className="px-4 py-2 text-emerald-400">ONLINE</td>
                      <td className="px-4 py-2 text-cyan-300">99.6%</td>
                    </tr>
                    <tr className="hover:bg-slate-850/40">
                      <td className="px-4 py-2 font-bold text-white">Solar Storage Battery</td>
                      <td className="px-4 py-2">Off-Grid Power Resilience</td>
                      <td className="px-4 py-2 text-emerald-400">NOMINAL</td>
                      <td className="px-4 py-2 text-cyan-300">{systemHealth.batteryPowerPercent}%</td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Report Footer Certification */}
        <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between">
          <span>SafeBend Automated Telemetry Compiler v2.4</span>
          <span>End of Report</span>
        </div>
      </div>
    </div>
  );
};
