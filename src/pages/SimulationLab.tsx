import React, { useState, useRef } from 'react';
import * as XLSX from 'xlsx';
import { FileDown, FileArchive, ImageDown } from 'lucide-react';
import {
  generateSimulationPdfReport,
  downloadAllSimulationFiguresZip,
  downloadSingleSimulationFigure,
  type SimulationFigureKey,
} from '../utils/simulationPdfReport';
import {
  FlaskConical,
  Play,
  RotateCcw,
  Sparkles,
  Layers,
  ArrowRight,
  Download,
  Upload,
  FileSpreadsheet,
  Edit3,
  Plus,
  Trash2,
  BarChart3,
  Cpu,
  ShieldAlert,
  Sliders,
  Compass,
  Zap,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  Cell,
} from 'recharts';
import {
  DEFAULT_PARAMETERS,
  DEFAULT_PCU,
  DEFAULT_TRAFFIC_DATA,
  DEFAULT_SIGNAL_SCENARIOS,
  TrafficRow,
  SignalScenario,
  SimulationParameters,
  FullSimulationOutput,
  executeFullSimulation,
} from '../utils/safebendSimulationEngine';

type SimulationStep = 'data_entry' | 'ready_to_simulate' | 'results';

export const SimulationLab: React.FC = () => {
  // 3-Stage Workflow: 1. data_entry -> 2. ready_to_simulate -> 3. results
  const [currentStep, setCurrentStep] = useState<SimulationStep>('data_entry');

  // Input Configuration State
  const [trafficData, setTrafficData] = useState<TrafficRow[]>(DEFAULT_TRAFFIC_DATA);
  const [pcuFactors, setPcuFactors] = useState<Record<string, number>>({ ...DEFAULT_PCU });
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isZippingFigures, setIsZippingFigures] = useState(false);
  const [params, setParams] = useState<SimulationParameters>({ ...DEFAULT_PARAMETERS });
  const [signalScenarios, setSignalScenarios] = useState<SignalScenario[]>([...DEFAULT_SIGNAL_SCENARIOS]);

  // Tab State
  const [activeInputTab, setActiveInputTab] = useState<'traffic' | 'pcu' | 'incident' | 'signal'>('traffic');
  const [activeOutputTab, setActiveOutputTab] = useState<'comparison' | 'partA' | 'partB' | 'partC' | 'partD'>('comparison');

  // Computation State
  const [isComputing, setIsComputing] = useState<boolean>(false);

  // Excel Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMessage, setImportMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Results & Comparison State
  const [previousOutput, setPreviousOutput] = useState<FullSimulationOutput | null>(null);
  const [presentOutput, setPresentOutput] = useState<FullSimulationOutput | null>(null);

  // Download Sample Excel Template
  const handleDownloadTemplate = () => {
    const templateData = [
      ['Hour Window', '2-Wheeler (2W)', 'Car', 'Auto', 'Bus / LCV', 'Truck', 'Other'],
      ['06:00-07:00', 53, 34, 14, 7, 6, 6],
      ['07:00-08:00', 91, 58, 22, 19, 12, 8],
      ['08:00-09:00', 160, 86, 31, 29, 20, 14],
      ['09:00-10:00', 187, 114, 33, 42, 24, 20],
      ['10:00-11:00', 171, 110, 34, 30, 22, 13],
      ['11:00-12:00', 149, 90, 28, 26, 18, 19],
      ['12:00-13:00', 147, 69, 31, 35, 13, 5],
      ['13:00-14:00', 141, 88, 24, 31, 10, 16],
      ['14:00-15:00', 149, 107, 26, 35, 18, 15],
      ['15:00-16:00', 197, 115, 33, 44, 16, 15],
      ['16:00-17:00', 218, 144, 37, 42, 25, 14],
      ['17:00-18:00', 206, 122, 32, 39, 19, 12],
      ['18:00-19:00', 130, 105, 21, 24, 9, 11],
      ['19:00-20:00', 82, 52, 20, 11, 11, 4],
    ];
    const ws = XLSX.utils.aoa_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Traffic Survey');
    XLSX.writeFile(wb, 'safebend_traffic_survey_template.xlsx');
  };

  // Import Data from Excel (.xlsx, .xls, .csv)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const workbook = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

        if (!rows || rows.length < 2) {
          setImportMessage({ text: 'The uploaded file is empty or missing data rows.', type: 'error' });
          return;
        }

        const headers = rows[0].map((h: any) => String(h || '').trim().toLowerCase());
        const findCol = (keys: string[]): number => {
          return headers.findIndex((h: string) => keys.some((k) => h.includes(k)));
        };

        const hourCol = findCol(['hour', 'time', 'window', 'interval']);
        const twCol = findCol(['2w', 'two', 'bike', 'motorcycle']);
        const carCol = findCol(['car', 'sedan', '4w', 'taxi']);
        const autoCol = findCol(['auto', '3w', 'rickshaw']);
        const busCol = findCol(['bus', 'lcv', 'heavy bus', 'minibus']);
        const truckCol = findCol(['truck', 'hcv', 'heavy']);
        const otherCol = findCol(['other', 'misc', 'van']);

        const parsedTraffic: TrafficRow[] = [];

        for (let r = 1; r < rows.length; r++) {
          const row = rows[r];
          if (!row || row.length === 0) continue;

          const hourVal =
            hourCol !== -1 && row[hourCol] !== undefined
              ? String(row[hourCol]).trim()
              : `${String(r + 5).padStart(2, '0')}:00-${String(r + 6).padStart(2, '0')}:00`;

          if (!hourVal) continue;

          const counts: Record<string, number> = {
            '2W': twCol !== -1 ? Math.max(0, parseInt(row[twCol]) || 0) : Math.max(0, parseInt(row[1]) || 0),
            'Car': carCol !== -1 ? Math.max(0, parseInt(row[carCol]) || 0) : Math.max(0, parseInt(row[2]) || 0),
            'Auto': autoCol !== -1 ? Math.max(0, parseInt(row[autoCol]) || 0) : Math.max(0, parseInt(row[3]) || 0),
            'Bus/LCV': busCol !== -1 ? Math.max(0, parseInt(row[busCol]) || 0) : Math.max(0, parseInt(row[4]) || 0),
            'Truck': truckCol !== -1 ? Math.max(0, parseInt(row[truckCol]) || 0) : Math.max(0, parseInt(row[5]) || 0),
            'Other': otherCol !== -1 ? Math.max(0, parseInt(row[otherCol]) || 0) : Math.max(0, parseInt(row[6]) || 0),
          };

          parsedTraffic.push({ hour: hourVal, counts });
        }

        if (parsedTraffic.length > 0) {
          setTrafficData(parsedTraffic);
          const totalVeh = parsedTraffic.reduce(
            (sum, r) => sum + Object.values(r.counts).reduce((a, b) => a + b, 0),
            0
          );
          setImportMessage({
            text: `Successfully imported ${parsedTraffic.length} survey hours (${totalVeh.toLocaleString()} total vehicles) from ${file.name}`,
            type: 'success',
          });
        } else {
          setImportMessage({ text: 'Could not extract valid traffic rows from the file.', type: 'error' });
        }
      } catch (err: any) {
        setImportMessage({ text: `Failed to parse file: ${err?.message || 'Invalid format'}`, type: 'error' });
      }
    };
    reader.readAsArrayBuffer(file);
    if (e.target) e.target.value = '';
  };

  // Quick Baseline & Reset Handlers
  const handleLoadBaseline = () => {
    setTrafficData(JSON.parse(JSON.stringify(DEFAULT_TRAFFIC_DATA)));
    setPcuFactors({ ...DEFAULT_PCU });
    setParams({ ...DEFAULT_PARAMETERS });
    setSignalScenarios(JSON.parse(JSON.stringify(DEFAULT_SIGNAL_SCENARIOS)));
  };

  const handleClearInputs = () => {
    setTrafficData([
      { hour: '08:00-09:00', counts: { '2W': 0, 'Car': 0, 'Auto': 0, 'Bus/LCV': 0, 'Truck': 0, 'Other': 0 } },
    ]);
    setPcuFactors({
      '2W': 0.5,
      'Car': 1.0,
      'Auto': 1.0,
      'Bus/LCV': 3.0,
      'Truck': 3.0,
      'Other': 1.0,
    });
    setParams({
      ...DEFAULT_PARAMETERS,
      incident_runs: 100,
    });
  };

  // Step 1 -> Step 2: Confirm Entered Data
  const handleConfirmData = () => {
    setCurrentStep('ready_to_simulate');
  };

  // Step 2 -> Step 3: Run Simulation
  const handleRunSimulation = () => {
    setIsComputing(true);
    setTimeout(() => {
      // If a present output exists, store it as previous for delta comparison
      if (presentOutput) {
        setPreviousOutput(presentOutput);
      } else {
        // First run: execute baseline as previousOutput
        const baseline = executeFullSimulation(
          DEFAULT_TRAFFIC_DATA,
          DEFAULT_PCU,
          DEFAULT_SIGNAL_SCENARIOS,
          DEFAULT_PARAMETERS
        );
        setPreviousOutput(baseline);
      }

      const updated = executeFullSimulation(trafficData, pcuFactors, signalScenarios, params);
      setPresentOutput(updated);
      setIsComputing(false);
      setCurrentStep('results');
    }, 450);
  };

  // Traffic Row Editor Helpers
  const handleAddTrafficRow = () => {
    const nextHourIndex = trafficData.length + 6;
    const startH = String(nextHourIndex).padStart(2, '0');
    const endH = String(nextHourIndex + 1).padStart(2, '0');
    setTrafficData([
      ...trafficData,
      {
        hour: `${startH}:00-${endH}:00`,
        counts: { '2W': 80, 'Car': 45, 'Auto': 18, 'Bus/LCV': 14, 'Truck': 8, 'Other': 4 },
      },
    ]);
  };

  const handleRemoveTrafficRow = (index: number) => {
    if (trafficData.length <= 1) return;
    setTrafficData(trafficData.filter((_, i) => i !== index));
  };

  const handleTrafficCountChange = (index: number, vehicleType: string, val: number) => {
    const copy = [...trafficData];
    copy[index].counts = {
      ...copy[index].counts,
      [vehicleType]: Math.max(0, val || 0),
    };
    setTrafficData(copy);
  };

  // Total summary calculations for verification
  const totalEnteredVehicles = trafficData.reduce(
    (sum, r) => sum + Object.values(r.counts).reduce((a, b) => a + b, 0),
    0
  );

  // Export Results as CSV
  const handleExportCSV = () => {
    if (!presentOutput) return;
    let csv = 'SafeBend Simulation Lab Export\n';
    csv += `Run ID,${presentOutput.id},Timestamp,${presentOutput.timestamp}\n\n`;

    csv += 'PART A: TRAFFIC FLOW & LEVEL OF SERVICE\n';
    csv += 'Hour,Total Vehicles,PCU Flow (PCU/h),Speed (km/h),Density (veh/km),Density (PCU/km),v/c Ratio,LOS\n';
    presentOutput.partA.forEach((r) => {
      csv += `${r.hour},${r.totalVeh},${r.pcu},${r.speedKmh},${r.densityVehKm},${r.densityPcuKm},${r.vcRatio},${r.los}\n`;
    });

    csv += '\nPART B: MONTE CARLO INCIDENT MODEL (300 RUNS)\n';
    csv += `Metric,Existing Corridor,SafeBend System,Reduction %\n`;
    csv += `Max In-Corridor Queue (m),${presentOutput.partB.maxQueueM.existing},${presentOutput.partB.maxQueueM.safeBend},${presentOutput.partB.maxQueueM.reductionPct}%\n`;
    csv += `Hidden Approach Events,${presentOutput.partB.hiddenEvents.existing},${presentOutput.partB.hiddenEvents.safeBend},${presentOutput.partB.hiddenEvents.reductionPct}%\n`;
    csv += `Blocked Approach Delay (s),${presentOutput.partB.delayBlockedS.existing},${presentOutput.partB.delayBlockedS.safeBend},${Math.round(((presentOutput.partB.delayBlockedS.safeBend - presentOutput.partB.delayBlockedS.existing) / (presentOutput.partB.delayBlockedS.existing || 1)) * 100)}%\n`;

    csv += '\nPART C: SIGNAL CONTROL PERFORMANCE\n';
    csv += 'Scenario,Arrival A (veh/min),Arrival B (veh/min),Fixed Delay (s/veh),Adaptive Delay (s/veh),Delay Reduction %\n';
    presentOutput.partC.scenarios.forEach((s) => {
      csv += `${s.scenario},${s.rateA},${s.rateB},${s.fixedDelayS},${s.adaptiveDelayS},${s.reductionPct}%\n`;
    });

    csv += '\nPART D: SENSOR CLASSIFIER ACCURACY\n';
    csv += `Overall Accuracy,${(presentOutput.partD.overallAccuracy * 100).toFixed(1)}%,Macro F1,${presentOutput.partD.macroF1}\n`;
    csv += 'Class,Precision,Recall,F1-Score,Support\n';
    presentOutput.partD.classMetrics.forEach((c) => {
      csv += `${c.className},${c.precision},${c.recall},${c.f1},${c.support}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safebend_simulation_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export Results as JSON
  const handleExportJSON = () => {
    if (!presentOutput) return;
    const blob = new Blob([JSON.stringify(presentOutput, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `safebend_simulation_${presentOutput.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Generate & Download Formatted Simulation Engineering PDF Report
  const handleDownloadPdfReport = () => {
    if (!presentOutput || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      generateSimulationPdfReport({
        output: presentOutput,
        previousOutput,
        trafficData,
        pcuFactors,
      });
      setImportMessage({
        text: `PDF Report downloaded: SafeBend_Simulation_Report_${presentOutput.id}.pdf`,
        type: 'success',
      });
    } catch (err: any) {
      setImportMessage({
        text: `Failed to generate PDF report: ${err?.message || 'Unknown error'}`,
        type: 'error',
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Package & Download All High-Resolution Simulation Figures as a ZIP Archive
  const handleDownloadAllFiguresZip = async () => {
    if (!presentOutput || isZippingFigures) return;
    setIsZippingFigures(true);
    try {
      const { filename, count } = await downloadAllSimulationFiguresZip({
        output: presentOutput,
        trafficData,
      });
      setImportMessage({
        text: `Downloaded ${count} simulation figures in archive: ${filename}`,
        type: 'success',
      });
    } catch (err: any) {
      setImportMessage({
        text: `Failed to export figures ZIP: ${err?.message || 'Unknown error'}`,
        type: 'error',
      });
    } finally {
      setIsZippingFigures(false);
    }
  };

  // Download an Individual High-Resolution Figure PNG
  const handleDownloadSingleFigure = (figureKey: SimulationFigureKey) => {
    if (!presentOutput) return;
    const downloaded = downloadSingleSimulationFigure(figureKey, presentOutput, trafficData);
    if (downloaded) {
      setImportMessage({
        text: `Downloaded figure: ${downloaded.filename}`,
        type: 'success',
      });
    }
  };

  const renderFigureDownloadButton = (figureKey: SimulationFigureKey, label = 'PNG') => (
    <button
      type="button"
      onClick={() => handleDownloadSingleFigure(figureKey)}
      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-600 hover:text-teal-700 text-[10px] font-mono font-semibold transition cursor-pointer shrink-0"
      title="Download high-resolution publication figure as PNG"
    >
      <ImageDown className="w-3 h-3" />
      <span>{label}</span>
    </button>
  );

  // Prepare Flattened Chart Data for Part A (Guarantees Recharts renders 100% reliably)
  const partAVolumeChartData = presentOutput?.partA.map((r) => ({
    hour: r.hour,
    twoWheeler: r.classCounts['2W'] || 0,
    car: r.classCounts['Car'] || 0,
    auto: r.classCounts['Auto'] || 0,
    busLcv: r.classCounts['Bus/LCV'] || 0,
    truck: r.classCounts['Truck'] || 0,
    other: r.classCounts['Other'] || 0,
    totalVeh: r.totalVeh,
    pcu: r.pcu,
  })) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. TOP HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-violet-50 border border-violet-200 text-violet-600">
            <FlaskConical className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-mono-num">
              Simulation Lab
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 font-mono">
              {currentStep === 'data_entry' && 'Step 1: Enter Simulation Data Options'}
              {currentStep === 'ready_to_simulate' && 'Step 2: Ready to Simulate'}
              {currentStep === 'results' && 'Step 3: Simulation Results & Comparison'}
            </p>
          </div>
        </div>

        {/* Action Controls for Results View */}
        {currentStep === 'results' && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setCurrentStep('data_entry')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-mono transition cursor-pointer"
              title="Return to data entry"
            >
              <Edit3 className="w-3.5 h-3.5 text-violet-600" />
              <span>Enter New / Edit Data</span>
            </button>
            <button
              onClick={handleDownloadPdfReport}
              disabled={isGeneratingPdf}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-white text-xs font-mono font-bold shadow-sm transition cursor-pointer"
              title="Download structured Simulation PDF Report with tables, figures, and insights"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{isGeneratingPdf ? 'Generating PDF...' : 'Download PDF Report'}</span>
            </button>
            <button
              onClick={handleDownloadAllFiguresZip}
              disabled={isZippingFigures}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-700 hover:to-cyan-700 disabled:opacity-60 text-white text-xs font-mono font-bold shadow-sm transition cursor-pointer"
              title="Download all 6 simulation figures and captions manifest as a .zip file"
            >
              <FileArchive className="w-3.5 h-3.5" />
              <span>{isZippingFigures ? 'Zipping Figures...' : 'All Figures (.zip)'}</span>
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-mono font-semibold transition cursor-pointer"
              title="Download CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel/CSV</span>
            </button>
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-mono font-semibold transition cursor-pointer"
              title="Download JSON Report"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>
          </div>
        )}
      </div>

      {/* =========================================================================
          STAGE 1: ENTER DATA OPTIONS ALONE (BEFORE SIMULATION NOTHING ELSE IS SHOWN)
          ========================================================================= */}
      {currentStep === 'data_entry' && (
        <div className="space-y-6">
          {/* Quick Preset Toolbar */}
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-sm font-bold text-slate-900 font-mono flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-violet-600 animate-pulse" />
                Enter Simulation Input Data
              </span>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Configure hourly vehicle counts, PCU equivalence, incident model, and signal timings.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Hidden Excel / CSV File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={handleFileUpload}
              />

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold font-mono transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Import 24-hr survey or hourly counts from Excel (.xlsx/.xls) or CSV"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import from Excel</span>
              </button>

              <button
                onClick={handleDownloadTemplate}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-mono transition flex items-center gap-1.5 cursor-pointer"
                title="Download formatted sample Excel template (.xlsx)"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel Template</span>
              </button>

              <button
                onClick={handleLoadBaseline}
                className="px-3 py-1.5 rounded-lg bg-violet-50 hover:bg-violet-100 border border-violet-200 text-violet-700 text-xs font-bold font-mono transition flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Load Default Survey Data</span>
              </button>

              <button
                onClick={handleClearInputs}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 text-xs font-mono transition cursor-pointer"
              >
                Clear to Blank
              </button>
            </div>
          </div>

          {/* Import Notification Banner */}
          {importMessage && (
            <div
              className={`p-3 rounded-xl border flex items-center justify-between text-xs font-mono animate-in fade-in ${
                importMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {importMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                )}
                <span>{importMessage.text}</span>
              </div>
              <button
                onClick={() => setImportMessage(null)}
                className="text-slate-500 hover:text-slate-900 text-xs px-2 py-0.5 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* TABBED DATA ENTRY OPTIONS */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            {/* Input Navigation Tabs */}
            <div className="flex items-center border-b border-slate-200 bg-slate-50 px-4 overflow-x-auto">
              <button
                onClick={() => setActiveInputTab('traffic')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeInputTab === 'traffic'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>1. Classified Traffic Counts ({trafficData.length} hrs)</span>
              </button>
              <button
                onClick={() => setActiveInputTab('pcu')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeInputTab === 'pcu'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>2. PCU Factors</span>
              </button>
              <button
                onClick={() => setActiveInputTab('incident')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeInputTab === 'incident'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>3. Incident & Corridor Model</span>
              </button>
              <button
                onClick={() => setActiveInputTab('signal')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeInputTab === 'signal'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>4. Signal Scenarios</span>
              </button>
            </div>

            {/* TAB 1: TRAFFIC COUNTS TABLE */}
            {activeInputTab === 'traffic' && (
              <div className="p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 font-mono">
                      Hourly Classified Traffic Volume Entry
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      Enter counts per vehicle category. Total recorded: {totalEnteredVehicles} vehicles.
                    </p>
                  </div>
                  <button
                    onClick={handleAddTrafficRow}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-700 text-xs font-mono font-semibold hover:bg-violet-100 transition cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Hour Row</span>
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs font-mono text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Hour Window</th>
                        <th className="py-2.5 px-3">2-Wheeler (2W)</th>
                        <th className="py-2.5 px-3">Car</th>
                        <th className="py-2.5 px-3">Auto</th>
                        <th className="py-2.5 px-3">Bus / LCV</th>
                        <th className="py-2.5 px-3">Truck</th>
                        <th className="py-2.5 px-3">Other</th>
                        <th className="py-2.5 px-3 text-right">Delete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trafficData.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                            <input
                              type="text"
                              value={row.hour}
                              onChange={(e) => {
                                const copy = [...trafficData];
                                copy[idx].hour = e.target.value;
                                setTrafficData(copy);
                              }}
                              className="w-28 px-2 py-1 rounded bg-slate-50 border border-slate-200 text-slate-900 font-mono text-xs focus:outline-none focus:border-violet-500"
                            />
                          </td>
                          {(['2W', 'Car', 'Auto', 'Bus/LCV', 'Truck', 'Other'] as const).map((type) => (
                            <td key={type} className="py-2 px-3">
                              <input
                                type="number"
                                min={0}
                                value={row.counts[type] || 0}
                                onChange={(e) =>
                                  handleTrafficCountChange(idx, type, parseInt(e.target.value) || 0)
                                }
                                className="w-20 px-2 py-1 rounded bg-slate-50 border border-slate-200 text-slate-900 font-mono text-xs focus:outline-none focus:border-violet-500 text-right"
                              />
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right">
                            <button
                              onClick={() => handleRemoveTrafficRow(idx)}
                              disabled={trafficData.length <= 1}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 transition cursor-pointer"
                              title="Delete row"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: PCU CONVERSION FACTORS */}
            {activeInputTab === 'pcu' && (
              <div className="p-4 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-mono">
                    Passenger Car Unit (PCU) Conversion Factors
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    IRC:SP:48 hill road guidelines. Adjust conversion weights per vehicle class.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {Object.entries(pcuFactors).map(([cat, val]) => (
                    <div
                      key={cat}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                    >
                      <label className="text-[11px] font-bold text-slate-700 block font-mono">
                        {cat}
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={0.1}
                        max={10.0}
                        value={val}
                        onChange={(e) =>
                          setPcuFactors({
                            ...pcuFactors,
                            [cat]: parseFloat(e.target.value) || 1.0,
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono font-bold text-sm focus:outline-none focus:border-violet-500"
                      />
                      <span className="text-[10px] text-slate-500 font-mono block">
                        Default: {DEFAULT_PCU[cat] || 1.0} PCU
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: INCIDENT & CORRIDOR PARAMETERS */}
            {activeInputTab === 'incident' && (
              <div className="p-4 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-mono">
                    Corridor & Monte Carlo Incident Model Parameters
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Configures blockage iterations, detection times, and sight-limited curve geometry.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Monte Carlo Iterations
                    </label>
                    <input
                      type="number"
                      step={50}
                      min={50}
                      max={1000}
                      value={params.incident_runs}
                      onChange={(e) =>
                        setParams({ ...params, incident_runs: parseInt(e.target.value) || 300 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">Default: 300 runs</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Corridor Capacity (PCU/h)
                    </label>
                    <input
                      type="number"
                      value={params.capacity_pcu}
                      onChange={(e) =>
                        setParams({ ...params, capacity_pcu: parseFloat(e.target.value) || 1000 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">IRC Capacity: 1000 PCU/h</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Sensor Detection Latency (s)
                    </label>
                    <input
                      type="number"
                      value={params.detect_s}
                      onChange={(e) =>
                        setParams({ ...params, detect_s: parseFloat(e.target.value) || 25 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">SafeBend: 25s</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Human Confirm Latency (s)
                    </label>
                    <input
                      type="number"
                      value={params.confirm_s}
                      onChange={(e) =>
                        setParams({ ...params, confirm_s: parseFloat(e.target.value) || 60 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">Manual: 60s</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Corridor Length (m)
                    </label>
                    <input
                      type="number"
                      value={params.corridor_m}
                      onChange={(e) =>
                        setParams({ ...params, corridor_m: parseFloat(e.target.value) || 3000 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">3.0 km Corridor</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Number of Hairpin Bends
                    </label>
                    <input
                      type="number"
                      value={params.n_bends}
                      onChange={(e) =>
                        setParams({ ...params, n_bends: parseInt(e.target.value) || 8 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">B1 to B8</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Min Blockage Duration (min)
                    </label>
                    <input
                      type="number"
                      value={params.blockage_min_min}
                      onChange={(e) =>
                        setParams({ ...params, blockage_min_min: parseFloat(e.target.value) || 10 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">Lower bound</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Max Blockage Duration (min)
                    </label>
                    <input
                      type="number"
                      value={params.blockage_max_min}
                      onChange={(e) =>
                        setParams({ ...params, blockage_max_min: parseFloat(e.target.value) || 40 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">Upper bound</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: SIGNAL SCENARIOS */}
            {activeInputTab === 'signal' && (
              <div className="p-4 sm:p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-mono">
                    Adaptive vs Fixed-Time Signal Scenarios
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Second-by-second signal queue simulation across directional flow scenarios.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {signalScenarios.map((sc, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 font-mono text-xs">{sc.scenario}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-bold border border-violet-200 font-mono">
                          {sc.rate_a + sc.rate_b} veh/min
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                        <div>
                          <label className="text-[10px] text-slate-500 block">Entry A (veh/min)</label>
                          <input
                            type="number"
                            min={1}
                            value={sc.rate_a}
                            onChange={(e) => {
                              const copy = [...signalScenarios];
                              copy[i].rate_a = parseFloat(e.target.value) || 1;
                              setSignalScenarios(copy);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 mt-1 focus:outline-none focus:border-violet-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-500 block">Entry B (veh/min)</label>
                          <input
                            type="number"
                            min={1}
                            value={sc.rate_b}
                            onChange={(e) => {
                              const copy = [...signalScenarios];
                              copy[i].rate_b = parseFloat(e.target.value) || 1;
                              setSignalScenarios(copy);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-900 mt-1 focus:outline-none focus:border-violet-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Fixed Green Time (s)
                    </label>
                    <input
                      type="number"
                      value={params.fixed_green_s}
                      onChange={(e) =>
                        setParams({ ...params, fixed_green_s: parseInt(e.target.value) || 45 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm mt-1 focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">Benchmark: 45s</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Adaptive Min Green (s)
                    </label>
                    <input
                      type="number"
                      value={params.adaptive_min_green_s}
                      onChange={(e) =>
                        setParams({ ...params, adaptive_min_green_s: parseInt(e.target.value) || 10 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm mt-1 focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">Floor: 10s</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <label className="text-[11px] text-slate-700 font-mono font-bold block">
                      Adaptive Max Green (s)
                    </label>
                    <input
                      type="number"
                      value={params.adaptive_max_green_s}
                      onChange={(e) =>
                        setParams({ ...params, adaptive_max_green_s: parseInt(e.target.value) || 60 })
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-white border border-slate-200 text-slate-900 font-mono text-sm mt-1 focus:outline-none focus:border-violet-500"
                    />
                    <span className="text-[10px] text-slate-500 font-mono">Ceiling: 60s</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* CONFIRM ENTERED DATA & PROCEED BUTTON */}
          <div className="flex justify-end pt-2">
            <button
              onClick={handleConfirmData}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-mono font-bold text-xs uppercase tracking-wider transition shadow-md shadow-violet-200 flex items-center gap-2 cursor-pointer"
            >
              <span>Confirm Entered Data & Proceed</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          STAGE 2: AFTER ENTERING DATA -> SIMULATE OPTION COMES
          ========================================================================= */}
      {currentStep === 'ready_to_simulate' && (
        <div className="space-y-6">
          {/* Data Summary Verification Card */}
          <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold text-slate-900 font-mono">
                  Data Successfully Entered & Verified
                </h2>
              </div>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono font-bold">
                Ready to Simulate
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Hours Configured</span>
                <span className="text-lg font-black text-slate-900">{trafficData.length} Hours</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Total Vehicles</span>
                <span className="text-lg font-black text-violet-700">{totalEnteredVehicles} veh</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Monte Carlo Runs</span>
                <span className="text-lg font-black text-emerald-700">{params.incident_runs} Iterations</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[10px] uppercase font-semibold">Signal Scenarios</span>
                <span className="text-lg font-black text-amber-700">{signalScenarios.length} Scenarios</span>
              </div>
            </div>

            <p className="text-xs text-slate-500 font-mono">
              All input parameters have been locked. Click &apos;Simulate&apos; to execute the deterministic model,
              run the Monte Carlo incident iterations, evaluate signal queues, and produce all comparison graphs.
            </p>
          </div>

          {/* SIMULATE ACTION PANEL */}
          <div className="p-8 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl text-white">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <Zap className="w-5 h-5 text-amber-300 animate-pulse" />
                <h3 className="text-lg font-extrabold text-white font-mono tracking-wide">
                  Simulate Model
                </h3>
              </div>
              <p className="text-xs text-violet-100 font-mono max-w-xl">
                Executes Part A (Traffic Flow & LOS), Part B (300 Monte Carlo Incident Runs), Part C (Signal Queues & Demand Sweep), and Part D (Sensor Classification).
              </p>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={() => setCurrentStep('data_entry')}
                className="w-1/2 sm:w-auto px-4 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white font-mono text-xs transition cursor-pointer"
              >
                Edit Data
              </button>
              <button
                onClick={handleRunSimulation}
                disabled={isComputing}
                className="w-1/2 sm:w-auto px-8 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-violet-800 font-mono font-black text-sm tracking-wider uppercase transition shadow-lg flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                {isComputing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-violet-700 border-t-transparent rounded-full animate-spin" />
                    <span>Simulating...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-violet-700" />
                    <span>Simulate</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          STAGE 3: RESULTS & COMPARISON (ONLY SHOWN AFTER SIMULATION)
          ========================================================================= */}
      {currentStep === 'results' && presentOutput && (
        <div className="space-y-6">
          {/* COMPARISON BAR: PREVIOUS / BASELINE VS PRESENT UPDATED DATA */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className="text-sm font-bold text-slate-900 font-mono uppercase tracking-wide">
                  Simulation Comparison: Previous Baseline vs Present Updated Data
                </h2>
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                Run ID: <span className="text-violet-700 font-bold">{presentOutput.id}</span> • Executed{' '}
                {presentOutput.timestamp}
              </div>
            </div>

            {/* 4 KEY COMPARISON DELTA KPI CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Metric 1: Max Corridor Queue */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-500 font-semibold block">
                  Max In-Corridor Queue (m)
                </span>
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-black font-mono-num text-slate-900">
                      {presentOutput.partB.maxQueueM.safeBend} m
                    </span>
                    <span className="text-xs text-slate-500 font-mono block">
                      Existing: {presentOutput.partB.maxQueueM.existing} m
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {presentOutput.partB.maxQueueM.reductionPct}%
                  </span>
                </div>
                {previousOutput && (
                  <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-200 flex justify-between">
                    <span>Baseline: {previousOutput.partB.maxQueueM.safeBend} m</span>
                    <span
                      className={
                        presentOutput.partB.maxQueueM.safeBend <=
                        previousOutput.partB.maxQueueM.safeBend
                          ? 'text-emerald-700 font-bold'
                          : 'text-amber-700 font-bold'
                      }
                    >
                      {presentOutput.partB.maxQueueM.safeBend <=
                      previousOutput.partB.maxQueueM.safeBend
                        ? 'Optimized'
                        : 'Shifted'}
                    </span>
                  </div>
                )}
              </div>

              {/* Metric 2: Hidden-Obstacle Approach Events */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-500 font-semibold block">
                  Apex Hidden Events (Per Incident)
                </span>
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-black font-mono-num text-slate-900">
                      {presentOutput.partB.hiddenEvents.safeBend}
                    </span>
                    <span className="text-xs text-slate-500 font-mono block">
                      Existing: {presentOutput.partB.hiddenEvents.existing}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {presentOutput.partB.hiddenEvents.reductionPct}%
                  </span>
                </div>
                {previousOutput && (
                  <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-200 flex justify-between">
                    <span>Baseline: {previousOutput.partB.hiddenEvents.safeBend}</span>
                    <span className="text-blue-700 font-bold">Safety Zone Confirmed</span>
                  </div>
                )}
              </div>

              {/* Metric 3: Peak Flow & LOS */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-500 font-semibold block">
                  Peak Flow / Level of Service
                </span>
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-black font-mono-num text-slate-900">
                      {presentOutput.peakHour.pcu} PCU/h
                    </span>
                    <span className="text-xs text-slate-500 font-mono block">
                      LOS {presentOutput.peakHour.los} • {presentOutput.peakHour.speedKmh} km/h
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-blue-50 text-blue-700 border border-blue-200">
                    v/c {presentOutput.peakHour.vcRatio}
                  </span>
                </div>
                {previousOutput && (
                  <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-200 flex justify-between">
                    <span>Baseline Peak: {previousOutput.peakHour.pcu} PCU</span>
                    <span className="text-slate-700 font-mono">
                      {(
                        ((presentOutput.peakHour.pcu - previousOutput.peakHour.pcu) /
                          (previousOutput.peakHour.pcu || 1)) *
                        100
                      ).toFixed(1)}
                      %
                    </span>
                  </div>
                )}
              </div>

              {/* Metric 4: Adaptive Delay Reduction */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[10px] font-mono uppercase text-slate-500 font-semibold block">
                  Signal Delay Reduction (Balanced)
                </span>
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-black font-mono-num text-slate-900">
                      {presentOutput.partC.scenarios[0]?.adaptiveDelayS || 0}s
                    </span>
                    <span className="text-xs text-slate-500 font-mono block">
                      Fixed: {presentOutput.partC.scenarios[0]?.fixedDelayS || 0}s
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {presentOutput.partC.scenarios[0]?.reductionPct || 0}%
                  </span>
                </div>
                {previousOutput && (
                  <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-200 flex justify-between">
                    <span>
                      Peak Save: {presentOutput.partC.scenarios[2]?.reductionPct || 0}%
                    </span>
                    <span className="text-emerald-700 font-bold">SafeBend</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* KEY FINDINGS & ANALYTICAL DIRECTIVES */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
            <span className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-600" />
              Key Simulation Model Findings & Inferences
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono text-slate-700">
              {presentOutput.findings.map((f, i) => (
                <div key={i} className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-600 mt-1.5 flex-shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* OUTPUT SECTION TABS */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="flex items-center border-b border-slate-200 bg-slate-50 px-4 overflow-x-auto">
              <button
                onClick={() => setActiveOutputTab('comparison')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeOutputTab === 'comparison'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Compass className="w-4 h-4" />
                <span>Overview Comparison</span>
              </button>
              <button
                onClick={() => setActiveOutputTab('partA')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeOutputTab === 'partA'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Part A: Traffic Flow & LOS</span>
              </button>
              <button
                onClick={() => setActiveOutputTab('partB')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeOutputTab === 'partB'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Part B: Incident Monte Carlo</span>
              </button>
              <button
                onClick={() => setActiveOutputTab('partC')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeOutputTab === 'partC'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>Part C: Adaptive Signal Control</span>
              </button>
              <button
                onClick={() => setActiveOutputTab('partD')}
                className={`py-3 px-4 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap cursor-pointer ${
                  activeOutputTab === 'partD'
                    ? 'border-violet-600 text-violet-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Cpu className="w-4 h-4" />
                <span>Part D: Sensor AI Diagnostics</span>
              </button>
            </div>

            {/* OVERVIEW COMPARISON TAB */}
            {activeOutputTab === 'comparison' && (
              <div className="p-5 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Graph 1: Queue Length Comparison */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                        Corridor Incident Maximum In-Corridor Queue (m)
                      </h4>
                      {renderFigureDownloadButton('figure3_incident')}
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={[
                            {
                              name: 'Existing Corridor',
                              queue: presentOutput.partB.maxQueueM.existing,
                            },
                            {
                              name: 'SafeBend System',
                              queue: presentOutput.partB.maxQueueM.safeBend,
                            },
                          ]}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11, fill: '#64748b' }} />
                          <YAxis stroke="#94a3b8" tick={{ fontSize: 11, fill: '#64748b' }} unit="m" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '12px', color: '#0f172a' }}
                          />
                          <Bar dataKey="queue" radius={[6, 6, 0, 0]}>
                            <Cell fill="#e11d48" />
                            <Cell fill="#059669" />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[11px] text-slate-600 font-mono">
                      SafeBend reduces the maximum queue along the corridor by{' '}
                      <strong className="text-emerald-700 font-bold">
                        {presentOutput.partB.maxQueueM.reductionPct}%
                      </strong>
                      , halting trailing vehicles at the safe entry portal instead of inside blind hairpin turns.
                    </p>
                  </div>

                  {/* Graph 2: Signal Delay Comparison */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                        Average Signal Delay: Fixed-Time vs Adaptive (s/veh)
                      </h4>
                      {renderFigureDownloadButton('figure5_signal_delay')}
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={presentOutput.partC.scenarios}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis dataKey="scenario" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#64748b' }} />
                          <YAxis stroke="#94a3b8" tick={{ fontSize: 11, fill: '#64748b' }} unit="s" />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '12px', color: '#0f172a' }}
                          />
                          <Legend />
                          <Bar dataKey="fixedDelayS" name="Fixed-Time (45s)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="adaptiveDelayS" name="SafeBend Adaptive" fill="#059669" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="text-[11px] text-slate-600 font-mono">
                      Adaptive green-time optimization dynamically allocates green time to heavy directions,
                      reducing unnecessary delays.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* PART A: TRAFFIC FLOW & LOS TAB */}
            {activeOutputTab === 'partA' && (
              <div className="p-5 space-y-6">
                {/* Graph 3: Classified Volume Stacked Bar Chart */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                      Hourly Classified Traffic Volume Composition
                    </h4>
                    {renderFigureDownloadButton('figure1_volume')}
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={partAVolumeChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#64748b' }} />
                        <YAxis stroke="#94a3b8" tick={{ fontSize: 11, fill: '#64748b' }} unit="veh" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '11px', color: '#0f172a' }}
                        />
                        <Legend />
                        <Bar dataKey="twoWheeler" name="2-Wheeler (2W)" stackId="a" fill="#0284c7" />
                        <Bar dataKey="car" name="Car" stackId="a" fill="#059669" />
                        <Bar dataKey="auto" name="Auto" stackId="a" fill="#d97706" />
                        <Bar dataKey="busLcv" name="Bus / LCV" stackId="a" fill="#db2777" />
                        <Bar dataKey="truck" name="Truck" stackId="a" fill="#7c3aed" />
                        <Bar dataKey="other" name="Other" stackId="a" fill="#64748b" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Graph 4: Speed-Flow & LOS Line Chart */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                      Speed-Flow Relationship & LOS Curve
                    </h4>
                    {renderFigureDownloadButton('figure2_speed_los')}
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={presentOutput.partA}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#64748b' }} />
                        <YAxis yAxisId="left" stroke="#0284c7" tick={{ fontSize: 11, fill: '#0284c7' }} unit="km/h" domain={[10, 35]} />
                        <YAxis yAxisId="right" orientation="right" stroke="#d97706" tick={{ fontSize: 11, fill: '#d97706' }} domain={[0, 1.0]} />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '11px', color: '#0f172a' }}
                        />
                        <Legend />
                        <Line yAxisId="left" type="monotone" dataKey="speedKmh" name="Speed (km/h)" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 3 }} />
                        <Line yAxisId="right" type="monotone" dataKey="vcRatio" name="v/c Ratio" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Survey Summary Table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs font-mono text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Hour Window</th>
                        <th className="py-2.5 px-3">Total Vehicles</th>
                        <th className="py-2.5 px-3">PCU Flow</th>
                        <th className="py-2.5 px-3">Speed (km/h)</th>
                        <th className="py-2.5 px-3">Density (veh/km)</th>
                        <th className="py-2.5 px-3">v/c Ratio</th>
                        <th className="py-2.5 px-3 text-right">LOS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {presentOutput.partA.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2 px-3 text-violet-700 font-semibold">{r.hour}</td>
                          <td className="py-2 px-3 text-slate-900 font-bold">{r.totalVeh}</td>
                          <td className="py-2 px-3 text-slate-700">{r.pcu} PCU/h</td>
                          <td className="py-2 px-3 text-slate-600">{r.speedKmh}</td>
                          <td className="py-2 px-3 text-slate-500">{r.densityVehKm}</td>
                          <td className="py-2 px-3 text-slate-600">{r.vcRatio}</td>
                          <td className="py-2 px-3 text-right">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                r.los === 'A' || r.los === 'B'
                                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                  : r.los === 'C'
                                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              }`}
                            >
                              LOS {r.los}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PART B: INCIDENT MONTE CARLO TAB */}
            {activeOutputTab === 'partB' && (
              <div className="p-5 space-y-6">
                {/* Graph 5: Queue Timeline Area Chart */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                      Incident Queue Build-Up and Clearance Timeline (60-Minute Window)
                    </h4>
                    {renderFigureDownloadButton('figure4_queue_timeline')}
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={presentOutput.partB.timeline}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="timeMin" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#64748b' }} unit=" min" />
                        <YAxis stroke="#94a3b8" tick={{ fontSize: 11, fill: '#64748b' }} unit="m" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '11px', color: '#0f172a' }}
                        />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="existingQueueM"
                          name="Existing Corridor (No Metering)"
                          stroke="#e11d48"
                          fill="#e11d48"
                          fillOpacity={0.15}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="safeBendQueueM"
                          name="SafeBend Active Control"
                          stroke="#059669"
                          fill="#059669"
                          fillOpacity={0.2}
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Comparative Metrics Table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs font-mono text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Monte Carlo Performance Indicator</th>
                        <th className="py-2.5 px-3">Existing Corridor</th>
                        <th className="py-2.5 px-3">SafeBend Control</th>
                        <th className="py-2.5 px-3 text-right">Delta / Improvement</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          Maximum in-corridor queue (m)
                        </td>
                        <td className="py-2.5 px-3 text-rose-600 font-bold">
                          {presentOutput.partB.maxQueueM.existing} m
                        </td>
                        <td className="py-2.5 px-3 text-emerald-700 font-bold">
                          {presentOutput.partB.maxQueueM.safeBend} m
                        </td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">
                          {presentOutput.partB.maxQueueM.reductionPct}%
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          Hidden-obstacle approach events inside apex zones
                        </td>
                        <td className="py-2.5 px-3 text-rose-600 font-bold">
                          {presentOutput.partB.hiddenEvents.existing}
                        </td>
                        <td className="py-2.5 px-3 text-blue-700 font-bold">
                          {presentOutput.partB.hiddenEvents.safeBend}
                        </td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">
                          {presentOutput.partB.hiddenEvents.reductionPct}%
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          Mean delay for blocked-approach vehicles (s)
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {presentOutput.partB.delayBlockedS.existing}s
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 font-medium">
                          {presentOutput.partB.delayBlockedS.safeBend}s
                        </td>
                        <td className="py-2.5 px-3 text-right text-amber-700 font-bold">
                          +{Math.round(((presentOutput.partB.delayBlockedS.safeBend - presentOutput.partB.delayBlockedS.existing) / (presentOutput.partB.delayBlockedS.existing || 1)) * 100)}% (Held safely at portal)
                        </td>
                      </tr>
                      <tr className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          Sensor detection confirmation time
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">Manual / variable (&gt;15 min)</td>
                        <td className="py-2.5 px-3 text-violet-700 font-bold">
                          {presentOutput.params.detect_s}s automated
                        </td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 font-bold">
                          Instant Safe Hold
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PART C: ADAPTIVE SIGNAL CONTROL TAB */}
            {activeOutputTab === 'partC' && (
              <div className="p-5 space-y-6">
                {/* Graph 6: Demand Sweep Line Chart */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                      Signal Demand Sweep: Fixed-Time vs SafeBend Adaptive (1 to 7 veh/min)
                    </h4>
                    {renderFigureDownloadButton('figure5_signal_delay')}
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={presentOutput.partC.sweep}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="ratePerDirection" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#64748b' }} unit=" vpm" />
                        <YAxis stroke="#94a3b8" tick={{ fontSize: 11, fill: '#64748b' }} unit="s" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '11px', color: '#0f172a' }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="fixedDelayS"
                          name="Fixed-Time (45s) Delay"
                          stroke="#d97706"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="adaptiveDelayS"
                          name="SafeBend Adaptive Delay"
                          stroke="#059669"
                          strokeWidth={2.5}
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Scenarios Comparison Table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs font-mono text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Flow Scenario</th>
                        <th className="py-2.5 px-3">Entry A Arrival</th>
                        <th className="py-2.5 px-3">Entry B Arrival</th>
                        <th className="py-2.5 px-3">Fixed Delay (s)</th>
                        <th className="py-2.5 px-3">Adaptive Delay (s)</th>
                        <th className="py-2.5 px-3 text-right">Delay Reduction</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {presentOutput.partC.scenarios.map((sc, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{sc.scenario}</td>
                          <td className="py-2.5 px-3 text-slate-600">{sc.rateA} veh/min</td>
                          <td className="py-2.5 px-3 text-slate-600">{sc.rateB} veh/min</td>
                          <td className="py-2.5 px-3 text-amber-700 font-bold">{sc.fixedDelayS}s</td>
                          <td className="py-2.5 px-3 text-emerald-700 font-bold">{sc.adaptiveDelayS}s</td>
                          <td className="py-2.5 px-3 text-right text-emerald-700 font-extrabold">
                            {sc.reductionPct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* PART D: SENSOR AI DIAGNOSTICS TAB */}
            {activeOutputTab === 'partD' && (
              <div className="p-5 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Graph 7: Feature Importance Horizontal Bar Chart */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                        Sensor Telemetry Feature Importance (Random Forest Gini)
                      </h4>
                      {renderFigureDownloadButton('figure6_sensor_ml')}
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          layout="vertical"
                          data={presentOutput.partD.featureImportance}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                          <XAxis type="number" stroke="#94a3b8" tick={{ fontSize: 10, fill: '#64748b' }} domain={[0, 0.35]} />
                          <YAxis
                            type="category"
                            dataKey="feature"
                            stroke="#94a3b8"
                            tick={{ fontSize: 10, fill: '#64748b' }}
                            width={130}
                          />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontSize: '11px', color: '#0f172a' }}
                          />
                          <Bar dataKey="importance" fill="#0284c7" radius={[0, 4, 4, 0]}>
                            {presentOutput.partD.featureImportance.map((_, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={index === 0 ? '#7c3aed' : index === 1 ? '#0284c7' : '#059669'}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Graph 8 / Table: Confusion Matrix Visualization */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 font-mono uppercase tracking-wider">
                        Confusion Matrix ({presentOutput.partD.totalWindows.toLocaleString()} Windows)
                      </h4>
                      <div className="flex items-center gap-2">
                        {renderFigureDownloadButton('figure6_sensor_ml')}
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-mono">
                          Accuracy: {(presentOutput.partD.overallAccuracy * 100).toFixed(1)}%
                        </span>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs font-mono text-center">
                        <thead>
                          <tr className="text-slate-500 text-[10px]">
                            <th className="text-left py-1 text-slate-500">Predicted →</th>
                            {presentOutput.partD.confusionMatrix.classes.map((cls, i) => (
                              <th key={i} className="py-1 px-2 font-bold text-slate-700">
                                {cls.split(' ')[0]}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {presentOutput.partD.confusionMatrix.matrix.map((row, rIdx) => (
                            <tr key={rIdx}>
                              <td className="py-2 text-left font-bold text-slate-700">
                                {presentOutput.partD.confusionMatrix.classes[rIdx]}
                              </td>
                              {row.map((val, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-2 px-2 font-mono font-bold rounded ${
                                    rIdx === cIdx
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : val > 0
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  {val}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Classifier Metrics Table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs font-mono text-left">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Corridor Event Class</th>
                        <th className="py-2.5 px-3">Precision</th>
                        <th className="py-2.5 px-3">Recall</th>
                        <th className="py-2.5 px-3">F1-Score</th>
                        <th className="py-2.5 px-3 text-right">Support</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {presentOutput.partD.classMetrics.map((cm, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{cm.className}</td>
                          <td className="py-2.5 px-3 text-slate-700">{(cm.precision * 100).toFixed(1)}%</td>
                          <td className="py-2.5 px-3 text-slate-700">{(cm.recall * 100).toFixed(1)}%</td>
                          <td className="py-2.5 px-3 text-violet-700 font-bold">{cm.f1.toFixed(2)}</td>
                          <td className="py-2.5 px-3 text-right text-slate-500">{cm.support}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
