import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Download,
  FileSpreadsheet,
  Printer,
  Calendar,
  ShieldAlert,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Car,
  Clock,
  Sparkles,
  PieChart as PieIcon,
  Activity,
  Layers,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { useSimulation } from '../context/SimulationContext';
import { SourceBadge } from '../components/common/SourceBadge';
import { downloadCSV } from '../utils/csvExport';
import { AVERAGE_PCU_FACTOR } from '../data/demoTraffic';

// Time Period Type
export type ReportPeriod = 'today' | 'yesterday' | 'weekly' | 'monthly' | 'yearly';

// Traffic Row Data Type
interface TrafficReportRow {
  intervalLabel: string;
  entryAVeh: number;
  entryBVeh: number;
  totalVeh: number;
  pcu: number;
  densityVehKm: number;
  densityPcuKm: number;
  vcRatio: number;
  los: 'A' | 'B' | 'C' | 'D';
}

// Incident Item Data Type
interface IncidentReportRow {
  id: string;
  category: 'ACCIDENT' | 'WARNING' | 'BLOCKAGE' | 'CRITICAL SITUATION';
  bendId: string;
  bendName: string;
  chainageM: number;
  timestamp: string;
  severity: 'Critical' | 'Warning' | 'Caution';
  reasonExplanation: string;
  sensorEvidence: string;
  hazardImpact: string;
  operationalResolution: string;
  stoppageDurationSec: number;
  status: 'Confirmed' | 'Cleared' | 'Released';
}

export const AnalyticsReports: React.FC = () => {
  const { addToast } = useSimulation();

  // Active Report Tab: Traffic Report vs Incidents Report
  const [activeReportTab, setActiveReportTab] = useState<'traffic' | 'incidents'>('traffic');

  // Selected Time Period: Today, Yesterday, Weekly, Monthly, Yearly
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriod>('today');

  // Period Display Labels
  const periodMeta: Record<
    ReportPeriod,
    { label: string; dateRange: string; refSuffix: string }
  > = {
    today: { label: 'Today', dateRange: 'November 10, 2026 (00:00–23:59 IST)', refSuffix: 'TDY' },
    yesterday: { label: 'Yesterday', dateRange: 'November 9, 2026 (Full 24h Cycle)', refSuffix: 'YST' },
    weekly: { label: 'Weekly', dateRange: 'November 3, 2026 – November 10, 2026 (Last 7 Days)', refSuffix: 'WK45' },
    monthly: { label: 'Monthly', dateRange: 'November 1, 2026 – November 30, 2026 (Current Month)', refSuffix: 'NOV26' },
    yearly: { label: 'Yearly', dateRange: 'January 1, 2026 – December 31, 2026 (Annual Cycle)', refSuffix: 'ANN26' },
  };

  // --- TRAFFIC DATA GENERATOR FOR EACH PERIOD ---
  const trafficData = useMemo<TrafficReportRow[]>(() => {
    switch (selectedPeriod) {
      case 'today':
      case 'yesterday': {
        const factor = selectedPeriod === 'today' ? 1.0 : 0.96;
        const hours = [
          { label: '01:00', a: 15, b: 10 },
          { label: '02:00', a: 10, b: 8 },
          { label: '03:00', a: 8, b: 6 },
          { label: '04:00', a: 14, b: 12 },
          { label: '05:00', a: 35, b: 25 },
          { label: '06:00', a: 70, b: 50 },
          { label: '07:00', a: 115, b: 95 },
          { label: '08:00', a: 185, b: 155 },
          { label: '09:00', a: 230, b: 190 },
          { label: '10:00', a: 210, b: 170 },
          { label: '11:00', a: 180, b: 150 },
          { label: '12:00', a: 165, b: 135 },
          { label: '13:00', a: 170, b: 140 },
          { label: '14:00', a: 195, b: 155 },
          { label: '15:00', a: 235, b: 185 },
          { label: '16:00', a: 275, b: 205 }, // Peak
          { label: '17:00', a: 245, b: 185 },
          { label: '18:00', a: 170, b: 130 },
          { label: '19:00', a: 135, b: 105 },
          { label: '20:00', a: 100, b: 80 },
          { label: '21:00', a: 75, b: 55 },
          { label: '22:00', a: 50, b: 40 },
          { label: '23:00', a: 35, b: 25 },
          { label: '24:00', a: 20, b: 15 },
        ];
        return hours.map((h) => {
          const entryA = Math.round(h.a * factor);
          const entryB = Math.round(h.b * factor);
          const totalVeh = entryA + entryB;
          const pcu = Math.round(totalVeh * AVERAGE_PCU_FACTOR);
          const speed = Math.max(14, 30 - 0.016 * totalVeh);
          const densityVehKm = Number((totalVeh / speed).toFixed(1));
          const densityPcuKm = Number((pcu / speed).toFixed(1));
          const vcRatio = Number((pcu / 1000).toFixed(2));
          const los: 'A' | 'B' | 'C' | 'D' = vcRatio < 0.2 ? 'A' : vcRatio < 0.4 ? 'B' : vcRatio < 0.6 ? 'C' : 'D';
          return { intervalLabel: h.label, entryAVeh: entryA, entryBVeh: entryB, totalVeh, pcu, densityVehKm, densityPcuKm, vcRatio, los };
        });
      }
      case 'weekly': {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat (Peak)', 'Sun'];
        const dayVols = [4120, 4280, 4390, 4450, 4750, 5210, 4890];
        return days.map((d, i) => {
          const totalVeh = dayVols[i];
          const entryA = Math.round(totalVeh * 0.54);
          const entryB = totalVeh - entryA;
          const pcu = Math.round(totalVeh * AVERAGE_PCU_FACTOR);
          const densityVehKm = Number((totalVeh / (24 * 23.5)).toFixed(1));
          const densityPcuKm = Number((pcu / (24 * 23.5)).toFixed(1));
          const vcRatio = Number((pcu / (24 * 1000)).toFixed(2));
          const los: 'A' | 'B' | 'C' | 'D' = vcRatio < 0.25 ? 'A' : 'B';
          return { intervalLabel: d, entryAVeh: entryA, entryBVeh: entryB, totalVeh, pcu, densityVehKm, densityPcuKm, vcRatio, los };
        });
      }
      case 'monthly': {
        const weeks = ['Week 1 (Nov 1–7)', 'Week 2 (Nov 8–14)', 'Week 3 (Nov 15–21)', 'Week 4 (Nov 22–30)'];
        const weekVols = [31400, 32600, 31800, 33500];
        return weeks.map((w, i) => {
          const totalVeh = weekVols[i];
          const entryA = Math.round(totalVeh * 0.53);
          const entryB = totalVeh - entryA;
          const pcu = Math.round(totalVeh * AVERAGE_PCU_FACTOR);
          const densityVehKm = Number((totalVeh / (7 * 24 * 23.5)).toFixed(1));
          const densityPcuKm = Number((pcu / (7 * 24 * 23.5)).toFixed(1));
          const vcRatio = Number((pcu / (7 * 24 * 1000)).toFixed(2));
          return { intervalLabel: w, entryAVeh: entryA, entryBVeh: entryB, totalVeh, pcu, densityVehKm, densityPcuKm, vcRatio, los: 'B' };
        });
      }
      case 'yearly': {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May (Festival)', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthVols = [135000, 132000, 138000, 142000, 168000, 139000, 136000, 140000, 144000, 149000, 146000, 158000];
        return months.map((m, i) => {
          const totalVeh = monthVols[i];
          const entryA = Math.round(totalVeh * 0.54);
          const entryB = totalVeh - entryA;
          const pcu = Math.round(totalVeh * AVERAGE_PCU_FACTOR);
          const densityVehKm = Number((totalVeh / (30 * 24 * 23.5)).toFixed(1));
          const densityPcuKm = Number((pcu / (30 * 24 * 23.5)).toFixed(1));
          const vcRatio = Number((pcu / (30 * 24 * 1000)).toFixed(2));
          return { intervalLabel: m, entryAVeh: entryA, entryBVeh: entryB, totalVeh, pcu, densityVehKm, densityPcuKm, vcRatio, los: 'B' };
        });
      }
    }
  }, [selectedPeriod]);

  // Traffic Summary KPIs
  const trafficKpis = useMemo(() => {
    const totalVeh = trafficData.reduce((acc, r) => acc + r.totalVeh, 0);
    const totalPcu = trafficData.reduce((acc, r) => acc + r.pcu, 0);
    const avgDensityVeh = Number((trafficData.reduce((acc, r) => acc + r.densityVehKm, 0) / trafficData.length).toFixed(1));
    const avgDensityPcu = Number((trafficData.reduce((acc, r) => acc + r.densityPcuKm, 0) / trafficData.length).toFixed(1));
    const peakRow = trafficData.reduce((max, r) => (r.totalVeh > max.totalVeh ? r : max), trafficData[0]);
    return { totalVeh, totalPcu, avgDensityVeh, avgDensityPcu, peakRow };
  }, [trafficData]);

  // Modal Split Breakdown (Pie Chart Data)
  const modalSplitData = [
    { name: 'Two-Wheelers (2W)', value: 52, pcu: 0.5, color: '#38bdf8' },
    { name: 'Passenger Cars (4W)', value: 32, pcu: 1.0, color: '#10b981' },
    { name: 'Buses (Public Transit)', value: 9, pcu: 2.2, color: '#f59e0b' },
    { name: 'Trucks / Freight LCV', value: 7, pcu: 2.5, color: '#ec4899' },
  ];

  // --- INCIDENTS DATA GENERATOR FOR EACH PERIOD ---
  const incidentsData = useMemo<IncidentReportRow[]>(() => {
    switch (selectedPeriod) {
      case 'today':
        return [
          {
            id: 'INC-2026-101',
            category: 'ACCIDENT',
            bendId: 'B4',
            bendName: 'Bend 4 - Blind Hairpin 1',
            chainageM: 1360,
            timestamp: '14:32:10 IST',
            severity: 'Critical',
            reasonExplanation: 'High-speed two-wheeler guardrail impact inside blind apex curve.',
            sensorEvidence: 'MPU6050 shock spike 2.85 g (threshold 1.80 g), tilt yaw 88.4°/s, IR beam blocked 52s.',
            hazardImpact: 'Downhill vehicles traveling at 25 km/h blinded by rock topography; queue tail extended 38.5 m into curve.',
            operationalResolution: 'Both road-ends held RED for 68s rescue phase. Patrol dispatched. Clearance verified at 14:41.',
            stoppageDurationSec: 52,
            status: 'Confirmed',
          },
          {
            id: 'WRN-2026-102',
            category: 'BLOCKAGE',
            bendId: 'B6',
            bendName: 'Bend 6 - Steep Switchback',
            chainageM: 2040,
            timestamp: '11:15:40 IST',
            severity: 'Warning',
            reasonExplanation: 'LCV mechanical breakdown on ascending 8% gradient.',
            sensorEvidence: 'Optical IR sensor occluded for 38s (> 30s stoppage threshold). Accelerometer nominal (1.02 g).',
            hazardImpact: 'Single-lane roadway restricted; queue formation risk on steep approach.',
            operationalResolution: 'Warning beacons activated upstream at B5. Local towing assisted. Road clear at 11:28.',
            stoppageDurationSec: 38,
            status: 'Cleared',
          },
          {
            id: 'CRT-2026-103',
            category: 'CRITICAL SITUATION',
            bendId: 'B5',
            bendName: 'Bend 5 - Dense Canopy Curve',
            chainageM: 1700,
            timestamp: '16:18:22 IST',
            severity: 'Critical',
            reasonExplanation: 'Traffic queue tail backed into ±40 m sight-limited curve zone during afternoon surge.',
            sensorEvidence: 'Inflow rate 14 veh/min; queue length reached 44.0 m (8 vehicles) behind apex node.',
            hazardImpact: 'Oncoming drivers stopping sight distance compromised (SSD 30 m required).',
            operationalResolution: 'Entry A cycle metered to 55s; upstream warning beacons flashed amber. Queue dispersed.',
            stoppageDurationSec: 28,
            status: 'Released',
          },
          {
            id: 'WRN-2026-104',
            category: 'WARNING',
            bendId: 'B3',
            bendName: 'Bend 3 - Valley Turn',
            chainageM: 1020,
            timestamp: '09:42:15 IST',
            severity: 'Warning',
            reasonExplanation: 'Stationary tourist minibus halted on narrow mountain shoulder.',
            sensorEvidence: 'IR presence sensor interrupted for 34 seconds. Zero collision impact.',
            hazardImpact: 'Temporary sight-line occlusion for oncoming uphill traffic.',
            operationalResolution: 'Automated horn alert sounded; vehicle resumed motion within 45s.',
            stoppageDurationSec: 34,
            status: 'Cleared',
          },
        ];

      case 'yesterday':
        return [
          {
            id: 'INC-2026-095',
            category: 'ACCIDENT',
            bendId: 'B2',
            bendName: 'Bend 2 - Valley Turn',
            chainageM: 680,
            timestamp: '17:10:05 IST',
            severity: 'Critical',
            reasonExplanation: 'Sideswipe collision between ascending car and descending utility van.',
            sensorEvidence: 'MPU6050 peak 2.15 g, gyro angular tilt 64.2°/s, IR beam occluded 46s.',
            hazardImpact: 'Both directions blocked on 6.2 m wide carriageway.',
            operationalResolution: 'Both entry signals turned RED in 22s. Police unit cleared vehicles in 14 minutes.',
            stoppageDurationSec: 46,
            status: 'Confirmed',
          },
          {
            id: 'WRN-2026-096',
            category: 'BLOCKAGE',
            bendId: 'B7',
            bendName: 'Bend 7 - High Ridge Apex',
            chainageM: 2380,
            timestamp: '13:22:18 IST',
            severity: 'Warning',
            reasonExplanation: 'Tractor trailer stalled with overheating engine on high-elevation bend.',
            sensorEvidence: 'IR continuous occlusion for 42s. Accelerometer stable.',
            hazardImpact: 'Heavy uphill delay; 12 vehicles queued.',
            operationalResolution: 'Adaptive timing gave extended downhill green. Tow completed.',
            stoppageDurationSec: 42,
            status: 'Cleared',
          },
          {
            id: 'CRT-2026-097',
            category: 'CRITICAL SITUATION',
            bendId: 'B6',
            bendName: 'Bend 6 - Steep Switchback',
            chainageM: 2040,
            timestamp: '16:45:00 IST',
            severity: 'Critical',
            reasonExplanation: 'Rainstorm slipperiness triggered multiple skid near-misses.',
            sensorEvidence: 'Road friction dropped to μ = 0.42; IR count slowed to 2 veh/min.',
            hazardImpact: 'Braking distance doubled from 22 m to 44 m.',
            operationalResolution: 'Electronic signboards lowered corridor speed advisory to 18 km/h.',
            stoppageDurationSec: 30,
            status: 'Released',
          },
          {
            id: 'WRN-2026-098',
            category: 'WARNING',
            bendId: 'B4',
            bendName: 'Bend 4 - Blind Hairpin 1',
            chainageM: 1360,
            timestamp: '08:30:12 IST',
            severity: 'Warning',
            reasonExplanation: 'Debris/rockfall on outer curve shoulder after morning drizzle.',
            sensorEvidence: 'Geophone vibration spike followed by slow IR vehicle passage.',
            hazardImpact: 'Vehicles forced to encroach into opposing lane on blind turn.',
            operationalResolution: 'Highway maintenance patrol dispatched. Debris removed.',
            stoppageDurationSec: 25,
            status: 'Cleared',
          },
        ];

      case 'weekly':
      case 'monthly':
      case 'yearly':
        return [
          {
            id: `INC-AGG-01`,
            category: 'ACCIDENT',
            bendId: 'B4',
            bendName: 'Bend 4 - Blind Hairpin 1',
            chainageM: 1360,
            timestamp: 'Multi-Event Aggregate',
            severity: 'Critical',
            reasonExplanation: 'Apex curve collisions and guardrail impacts recorded during peak hours.',
            sensorEvidence: 'Average impact shock 2.45 g, IR occlusion average 49.2s.',
            hazardImpact: 'Top accident hotspot due to tight radius (R = 18 m) and ±40 m sight obstruction.',
            operationalResolution: 'Automated Red-Hold deployed in 100% of cases. Zero fatalities logged.',
            stoppageDurationSec: 49,
            status: 'Confirmed',
          },
          {
            id: `INC-AGG-02`,
            category: 'BLOCKAGE',
            bendId: 'B6',
            bendName: 'Bend 6 - Steep Switchback',
            chainageM: 2040,
            timestamp: 'Multi-Event Aggregate',
            severity: 'Warning',
            reasonExplanation: 'Frequent freight vehicle stalling on 8.5% ascent gradient.',
            sensorEvidence: 'Cumulative IR beam blockage events exceeding 30s threshold.',
            hazardImpact: 'Primary queue generator for uphill traffic.',
            operationalResolution: 'Upstream amber beacons activated; adaptive phase extensions allocated.',
            stoppageDurationSec: 39,
            status: 'Cleared',
          },
          {
            id: `INC-AGG-03`,
            category: 'CRITICAL SITUATION',
            bendId: 'B5',
            bendName: 'Bend 5 - Mid-Hill Curve',
            chainageM: 1700,
            timestamp: 'Multi-Event Aggregate',
            severity: 'Critical',
            reasonExplanation: 'Queue tail backup into blind curve apex during Friday/Saturday tourist peaks.',
            sensorEvidence: 'Queue lengths > 35 m detected by sensor fusion.',
            hazardImpact: 'Severe rear-end collision hazard for unsuspecting downhill drivers.',
            operationalResolution: 'Autonomous Entry A metering triggered before queues exceed 25 m.',
            stoppageDurationSec: 32,
            status: 'Released',
          },
          {
            id: `INC-AGG-04`,
            category: 'WARNING',
            bendId: 'B2',
            bendName: 'Bend 2 - Valley Turn',
            chainageM: 680,
            timestamp: 'Multi-Event Aggregate',
            severity: 'Warning',
            reasonExplanation: 'Slow-moving agricultural and maintenance machinery restricting flow.',
            sensorEvidence: 'Continuous low-speed corridor traversal logged at < 12 km/h.',
            hazardImpact: 'Temporary micro-congestion behind slow vehicles.',
            operationalResolution: 'Corridor signboards cautioned downstream traffic.',
            stoppageDurationSec: 26,
            status: 'Cleared',
          },
        ];
    }
  }, [selectedPeriod]);

  // Incidents Summary KPIs
  const incidentsKpis = useMemo(() => {
    const totalCount = incidentsData.length;
    const accidentsCount = incidentsData.filter((i) => i.category === 'ACCIDENT').length;
    const blockagesCount = incidentsData.filter((i) => i.category === 'BLOCKAGE').length;
    const criticalCount = incidentsData.filter((i) => i.category === 'CRITICAL SITUATION').length;
    const avgDuration = Math.round(
      incidentsData.reduce((acc, i) => acc + i.stoppageDurationSec, 0) / (totalCount || 1)
    );
    return { totalCount, accidentsCount, blockagesCount, criticalCount, avgDuration };
  }, [incidentsData]);

  // Incidents Category Breakdown (Pie Data)
  const incidentCategoryPieData = [
    { name: 'Confirmed Accidents / Collisions', value: incidentsKpis.accidentsCount, color: '#ef4444' },
    { name: 'Vehicle Blockages / Stoppages', value: incidentsKpis.blockagesCount, color: '#f59e0b' },
    { name: 'Critical Sight-Line Situations', value: incidentsKpis.criticalCount, color: '#a855f7' },
    { name: 'Precautionary Warnings', value: Math.max(1, incidentsKpis.totalCount - incidentsKpis.accidentsCount - incidentsKpis.blockagesCount - incidentsKpis.criticalCount), color: '#38bdf8' },
  ];

  // Incidents by Bend Location (Bar Data)
  const incidentsByBendData = [
    { bend: 'B1', count: 1 },
    { bend: 'B2', count: 2 },
    { bend: 'B3', count: 2 },
    { bend: 'B4 (Apex)', count: 6 },
    { bend: 'B5', count: 3 },
    { bend: 'B6 (Switchback)', count: 5 },
    { bend: 'B7', count: 2 },
    { bend: 'B8', count: 1 },
  ];

  // 1. ACTION: Download Report Alone in Formal PDF / Print Format
  const handleDownloadReportPDF = () => {
    window.print();
    addToast('Print / PDF Export Initiated', 'Formal executive audit report prepared for print or save-as-PDF.', 'info');
  };

  // 2. ACTION: Download Data Alone as an Excel File (.csv with UTF-8 BOM for Microsoft Excel)
  const handleDownloadExcelData = () => {
    const periodLabel = periodMeta[selectedPeriod].refSuffix;
    const timestampStr = new Date().toISOString().split('T')[0];

    if (activeReportTab === 'traffic') {
      const headers = [
        'Time_Interval',
        'Entry_A_Volume_Veh',
        'Entry_B_Volume_Veh',
        'Total_Corridor_Volume_Veh',
        'Flow_Rate_PCU',
        'Density_Veh_Per_KM',
        'Density_PCU_Per_KM',
        'VC_Capacity_Ratio',
        'Level_Of_Service_LOS',
      ];
      const rows = trafficData.map((r) => [
        r.intervalLabel,
        r.entryAVeh,
        r.entryBVeh,
        r.totalVeh,
        r.pcu,
        r.densityVehKm,
        r.densityPcuKm,
        r.vcRatio,
        r.los,
      ]);
      downloadCSV(`SafeBend_Traffic_Data_${periodLabel}_${timestampStr}`, rows, headers);
      addToast(
        'Excel Data Exported',
        `Traffic dataset for ${periodMeta[selectedPeriod].label} downloaded as Excel spreadsheet.`,
        'success'
      );
    } else {
      const headers = [
        'Incident_ID',
        'Category',
        'Bend_ID',
        'Bend_Location_Name',
        'Chainage_Meters',
        'Timestamp',
        'Severity',
        'Stoppage_Duration_Seconds',
        'Reason_Explanation',
        'Sensor_Evidence',
        'Hazard_Impact',
        'Operational_Resolution',
        'Status',
      ];
      const rows = incidentsData.map((i) => [
        i.id,
        i.category,
        i.bendId,
        i.bendName,
        i.chainageM,
        i.timestamp,
        i.severity,
        i.stoppageDurationSec,
        i.reasonExplanation,
        i.sensorEvidence,
        i.hazardImpact,
        i.operationalResolution,
        i.status,
      ]);
      downloadCSV(`SafeBend_Incidents_Data_${periodLabel}_${timestampStr}`, rows, headers);
      addToast(
        'Excel Data Exported',
        `Incident log for ${periodMeta[selectedPeriod].label} downloaded as Excel spreadsheet.`,
        'success'
      );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. TOP CONTROLS & DOWNLOAD BAR (Hidden when printing formal report) */}
      <div className="no-print p-4 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Two Report Tabs */}
          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
            <button
              onClick={() => setActiveReportTab('traffic')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                activeReportTab === 'traffic'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Car className="w-4 h-4" />
              <span>1. Traffic Report</span>
            </button>
            <button
              onClick={() => setActiveReportTab('incidents')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                activeReportTab === 'incidents'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>2. Incidents Report</span>
            </button>
          </div>

          {/* Time Period Filter Options */}
          <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-100 p-1.5 rounded-xl border border-slate-200 text-xs font-mono">
            {(['today', 'yesterday', 'weekly', 'monthly', 'yearly'] as ReportPeriod[]).map((period) => (
              <button
                key={period}
                onClick={() => setSelectedPeriod(period)}
                className={`px-3 py-1.5 rounded-lg font-bold capitalize transition cursor-pointer ${
                  selectedPeriod === period
                    ? 'bg-white text-violet-700 shadow-xs border border-violet-100'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {period}
              </button>
            ))}
          </div>

          {/* Download Action Options */}
          <div className="flex items-center gap-2.5">
            {/* Option A: Download Report (PDF / Printable Formal Document) */}
            <button
              onClick={handleDownloadReportPDF}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-mono font-bold transition border border-slate-200 shadow-xs cursor-pointer"
              title="Print or Save Formal Report as PDF"
            >
              <Printer className="w-4 h-4 text-violet-600" />
              <span>Download Report</span>
            </button>

            {/* Option B: Download Data (Excel File / CSV with exact period data) */}
            <button
              onClick={handleDownloadExcelData}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-mono font-bold transition shadow-xs cursor-pointer"
              title="Download raw data spreadsheet for selected period"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Download Data (Excel)</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. FORMAL REPORT CONTAINER (PRINTABLE & EXPORTABLE IN HIGH-RES FORMAL FORMAT) */}
      <div id="formal-report-document" className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 space-y-6 shadow-sm text-slate-800">
        {/* FORMAL GOVERNMENTAL REPORT HEADER */}
        <div className="border-b-2 border-slate-200 pb-5 space-y-3 font-mono">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <span className="text-[11px] text-violet-700 tracking-widest font-black uppercase block">
                GOVERNMENT OF TAMIL NADU • STATE HIGHWAYS & TRANSPORT ENFORCEMENT
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase mt-1">
                SafeBend Intelligent Hill-Road Corridor Safety System
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Alagar Koil Hill Road Pass (SH-72, Madurai) • 3.0 km Two-Lane Undivided Alignment (Hairpins B1–B8)
              </p>
            </div>

            <div className="text-right sm:text-right text-[11px] text-slate-500 space-y-0.5">
              <div>
                Ref Code: <strong className="text-slate-900 font-mono">SB-AK-RPT-2026-{periodMeta[selectedPeriod].refSuffix}</strong>
              </div>
              <div>
                Report Type: <strong className="text-violet-700 uppercase">{activeReportTab} Audit</strong>
              </div>
              <div>
                Security: <span className="text-amber-700 font-bold">OFFICIAL / RESTRICTED</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
            <div>
              Selected Period: <strong className="text-slate-900">{periodMeta[selectedPeriod].label}</strong> ({periodMeta[selectedPeriod].dateRange})
            </div>
            <div>
              Generated On: <strong className="text-slate-700">{new Date().toLocaleString()}</strong>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* REPORT OPTION 1: TRAFFIC REPORT */}
        {/* ========================================================================= */}
        {activeReportTab === 'traffic' && (
          <div className="space-y-6">
            {/* Traffic Executive KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 font-mono">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Vehicle Volume</span>
                <span className="text-2xl font-black font-mono-num text-slate-900 mt-1 block">
                  {trafficKpis.totalVeh.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500">Recorded for {periodMeta[selectedPeriod].label}</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Passenger Car Units</span>
                <span className="text-2xl font-black font-mono-num text-violet-700 mt-1 block">
                  {trafficKpis.totalPcu.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-500">PCU Factor: {AVERAGE_PCU_FACTOR} (Hill mix)</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Mean Density</span>
                <span className="text-2xl font-black font-mono-num text-slate-900 mt-1 block">
                  {trafficKpis.avgDensityVeh} <span className="text-xs font-normal text-slate-500">veh/km</span>
                </span>
                <span className="text-[10px] text-blue-700 font-bold">{trafficKpis.avgDensityPcu} PCU/km</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Peak Demand Interval</span>
                <span className="text-2xl font-black font-mono-num text-amber-600 mt-1 block">
                  {trafficKpis.peakRow.totalVeh} <span className="text-xs font-normal text-slate-500">veh</span>
                </span>
                <span className="text-[10px] text-slate-600">
                  {trafficKpis.peakRow.intervalLabel} (v/c = {trafficKpis.peakRow.vcRatio})
                </span>
              </div>
            </div>

            {/* Traffic Graphs (Line & Bar Side by Side) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Graph 1: Volume & PCU Flow Curve across selected period */}
              <div className="lg:col-span-8 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                    Volume & PCU Distribution ({periodMeta[selectedPeriod].label})
                  </span>
                  <span className="text-xs font-mono text-violet-700 font-bold">Flow Trend</span>
                </div>

                <div className="h-68 w-full pt-1">
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={trafficData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                      <defs>
                        <linearGradient id="trafficVolGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="intervalLabel" stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
                      <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} unit=" veh" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '10px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                          color: '#0f172a',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                      <Area
                        type="monotone"
                        dataKey="totalVeh"
                        name="Vehicle Volume (veh)"
                        stroke="#7c3aed"
                        strokeWidth={2.5}
                        fill="url(#trafficVolGrad)"
                      />
                      <Line
                        type="monotone"
                        dataKey="pcu"
                        name="Passenger Car Units (PCU)"
                        stroke="#059669"
                        strokeWidth={2}
                        dot={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Graph 2: Modal Split Pie Chart */}
              <div className="lg:col-span-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                    Modal Split (% Share)
                  </span>
                  <span className="text-xs font-mono text-slate-500">Classified</span>
                </div>

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={modalSplitData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        innerRadius={42}
                        paddingAngle={3}
                      >
                        {modalSplitData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '10px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                          color: '#0f172a',
                        }}
                        formatter={(val: any) => [`${val}%`, 'Share']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-1 text-[10px] font-mono">
                  {modalSplitData.map((m) => (
                    <div key={m.name} className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: m.color }} />
                        {m.name}
                      </span>
                      <strong className="text-slate-900">{m.value}% (PCU {m.pcu})</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Traffic Data Table */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                  Detailed Traffic, Volume, PCU & Density Table ({periodMeta[selectedPeriod].label})
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  Corridor Capacity: 1,000 PCU/h (Two-Lane Undivided)
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs font-mono bg-white">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase bg-slate-50">
                      <th className="py-2.5 px-3">Interval</th>
                      <th className="py-2.5 px-3 text-emerald-700">Entry A (veh)</th>
                      <th className="py-2.5 px-3 text-amber-700">Entry B (veh)</th>
                      <th className="py-2.5 px-3 text-slate-900 font-bold">Total Volume (veh)</th>
                      <th className="py-2.5 px-3 text-violet-700 font-bold">Flow (PCU)</th>
                      <th className="py-2.5 px-3 text-slate-600">Density (veh/km)</th>
                      <th className="py-2.5 px-3 text-blue-700">Density (PCU/km)</th>
                      <th className="py-2.5 px-3">v/c</th>
                      <th className="py-2.5 px-3 text-center">LOS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trafficData.map((row) => (
                      <tr key={row.intervalLabel} className="hover:bg-slate-50">
                        <td className="py-2 px-3 text-slate-900 font-bold">{row.intervalLabel}</td>
                        <td className="py-2 px-3 text-emerald-700 font-medium">{row.entryAVeh}</td>
                        <td className="py-2 px-3 text-amber-700 font-medium">{row.entryBVeh}</td>
                        <td className="py-2 px-3 text-slate-900 font-black">{row.totalVeh}</td>
                        <td className="py-2 px-3 text-violet-700 font-bold">{row.pcu}</td>
                        <td className="py-2 px-3 text-slate-600">{row.densityVehKm}</td>
                        <td className="py-2 px-3 text-blue-700">{row.densityPcuKm}</td>
                        <td className="py-2 px-3 text-slate-600">{row.vcRatio.toFixed(2)}</td>
                        <td className="py-2 px-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] border ${
                              row.los === 'A'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : row.los === 'B'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            LOS {row.los}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* REPORT OPTION 2: INCIDENTS REPORT */}
        {/* ========================================================================= */}
        {activeReportTab === 'incidents' && (
          <div className="space-y-6">
            {/* Incidents Executive KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 font-mono">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Total Incidents</span>
                <span className="text-2xl font-black font-mono-num text-slate-900 mt-1 block">
                  {incidentsKpis.totalCount}
                </span>
                <span className="text-[10px] text-slate-500">Logged for {periodMeta[selectedPeriod].label}</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Confirmed Accidents</span>
                <span className="text-2xl font-black font-mono-num text-rose-600 mt-1 block">
                  {incidentsKpis.accidentsCount}
                </span>
                <span className="text-[10px] text-slate-500">Immediate Red-Hold Deployed</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Blockages & Stoppages</span>
                <span className="text-2xl font-black font-mono-num text-amber-600 mt-1 block">
                  {incidentsKpis.blockagesCount}
                </span>
                <span className="text-[10px] text-slate-500">IR Occlusion &gt; 30s Threshold</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Mean Clearance Latency</span>
                <span className="text-2xl font-black font-mono-num text-violet-700 mt-1 block">
                  {incidentsKpis.avgDuration} s
                </span>
                <span className="text-[10px] text-slate-500">Response & Clearance Time</span>
              </div>
            </div>

            {/* Incidents Graphs (Donut & Bar Side by Side) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Graph 1: Category Breakdown Donut */}
              <div className="lg:col-span-5 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                    Incident Classification Breakdown
                  </span>
                  <span className="text-xs font-mono text-slate-500">Categorized</span>
                </div>

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={incidentCategoryPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        innerRadius={42}
                        paddingAngle={3}
                      >
                        {incidentCategoryPieData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '10px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                          color: '#0f172a',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-1 text-[10px] font-mono">
                  {incidentCategoryPieData.map((c) => (
                    <div key={c.name} className="flex items-center justify-between text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                        {c.name}
                      </span>
                      <strong className="text-slate-900">{c.value} events</strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Graph 2: Incidents by Bend Location Bar Chart */}
              <div className="lg:col-span-7 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                    Hazard Frequency by Bend Location (B1 to B8)
                  </span>
                  <span className="text-xs font-mono text-rose-600 font-bold">Hotspot: Hairpin B4</span>
                </div>

                <div className="h-64 w-full pt-1">
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={incidentsByBendData} margin={{ top: 10, right: 15, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="bend" stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
                      <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#e2e8f0',
                          borderRadius: '10px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                          fontSize: '11px',
                          fontFamily: 'monospace',
                          color: '#0f172a',
                        }}
                      />
                      <Bar dataKey="count" name="Incidents Logged" fill="#e11d48" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Detailed Incident Explanations (Cards with Full Narrative) */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                  Incident Log & Detailed Technical Explanation ({periodMeta[selectedPeriod].label})
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  Total: {incidentsData.length} Documented Events
                </span>
              </div>

              <div className="space-y-3">
                {incidentsData.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 font-mono text-xs shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-200 gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 font-mono-num">{item.id}</span>
                        <span
                          className={`text-[9px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${
                            item.category === 'ACCIDENT'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : item.category === 'CRITICAL SITUATION'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {item.category}
                        </span>
                        <span className="text-slate-800 font-bold">
                          {item.bendName} ({item.chainageM} m)
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500">
                        Timestamp: <strong className="text-slate-900">{item.timestamp}</strong>
                      </div>
                    </div>

                    {/* Proper Explanations Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-600">
                      <div>
                        <span className="text-slate-500 text-[10px] uppercase font-bold block">
                          Reason for Incident:
                        </span>
                        <p className="mt-0.5 text-slate-900 font-sans">{item.reasonExplanation}</p>
                      </div>

                      <div>
                        <span className="text-slate-500 text-[10px] uppercase font-bold block">
                          Sensor Evidence & Telemetry Readings:
                        </span>
                        <p className="mt-0.5 text-violet-700 font-bold">{item.sensorEvidence}</p>
                      </div>

                      <div>
                        <span className="text-slate-500 text-[10px] uppercase font-bold block">
                          Hazard Impact on Hill Flow:
                        </span>
                        <p className="mt-0.5 text-amber-800 font-sans">{item.hazardImpact}</p>
                      </div>

                      <div>
                        <span className="text-slate-500 text-[10px] uppercase font-bold block">
                          Operational Resolution & Dispatch:
                        </span>
                        <p className="mt-0.5 text-emerald-700 font-semibold">{item.operationalResolution}</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500">
                      <span>Stoppage Duration: <strong className="text-slate-900">{item.stoppageDurationSec} seconds</strong></span>
                      <span className="text-emerald-700 font-bold uppercase">Status: {item.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* FORMAL REPORT FOOTER (SIGN-OFF & AUDIT CLAUSE) */}
        <div className="pt-5 border-t-2 border-slate-200 flex flex-col sm:flex-row items-center justify-between text-[11px] font-mono text-slate-500 gap-2">
          <span>
            SafeBend Central Traffic Controller • Autonomous ML Highway Supervisory System
          </span>
          <span className="text-slate-800 font-bold">
            Certified Telemetry Output • Alagar Koil Corridor
          </span>
        </div>
      </div>
    </div>
  );
};
