import React, { useState, useEffect } from 'react';
import {
  CloudRain,
  Wind,
  Eye,
  Thermometer,
  CloudFog,
  ShieldAlert,
  RefreshCw,
  Droplets,
  AlertTriangle,
  Calendar,
  Sparkles,
  Sun,
  CloudSun,
  Search,
  CheckCircle2,
  X,
  Compass,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  WeatherService,
  OpenMeteoCurrentWeather,
  DateWeatherReport,
  CORRIDOR_COORDS,
} from '../services/weatherService';
import { SourceBadge } from '../components/common/SourceBadge';

export const Weather: React.FC = () => {
  const weatherService = WeatherService.getInstance();

  const [current, setCurrent] = useState<OpenMeteoCurrentWeather | null>(null);
  const [todayRainData, setTodayRainData] = useState<{ hour: string; rainProbabilityPct: number; rainMm: number }[]>([]);
  const [loadingCurrent, setLoadingCurrent] = useState<boolean>(true);

  // Future Weather Prediction by Date State
  // "before that nothing should be visible except the enter option"
  const [targetDate, setTargetDate] = useState<string>('');
  const [predictedReport, setPredictedReport] = useState<DateWeatherReport | null>(null);
  const [loadingPrediction, setLoadingPrediction] = useState<boolean>(false);
  const [predictionError, setPredictionError] = useState<string | null>(null);

  // Load Current Weather
  const loadCurrentWeather = async (force = false) => {
    setLoadingCurrent(true);
    try {
      const data = await weatherService.fetchCurrentWeather(force);
      setCurrent(data);
      setTodayRainData(weatherService.getTodayRainProbability());
    } finally {
      setLoadingCurrent(false);
    }
  };

  useEffect(() => {
    loadCurrentWeather();
  }, []);

  // Handle Future Date Prediction
  const handlePredictWeather = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetDate) return;

    setLoadingPrediction(true);
    setPredictionError(null);

    try {
      const report = await weatherService.fetchForecastForDate(targetDate);
      setPredictedReport(report);
    } catch (err: any) {
      setPredictionError(err?.message || 'Failed to fetch weather report for date.');
    } finally {
      setLoadingPrediction(false);
    }
  };

  const handleResetPrediction = () => {
    setPredictedReport(null);
    setTargetDate('');
    setPredictionError(null);
  };

  if (!current) {
    return (
      <div className="p-12 text-center font-mono text-violet-600 bg-white rounded-2xl border border-slate-200 shadow-sm">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-3 text-violet-500" />
        <span className="text-sm font-semibold">Fetching atmospheric telemetry for Alagar Koil hill road...</span>
      </div>
    );
  }

  // Risk Badge helper with bright colors
  const getRiskBadge = (risk: 'Low' | 'Elevated' | 'High') => {
    switch (risk) {
      case 'High':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Elevated':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-200 gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="p-2 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-150 shadow-sm">
              <CloudRain className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-mono-num">
              Corridor Weather & Surface Safety
            </h1>
            <SourceBadge source={current.source === 'Live weather API' ? 'Live sensor' : 'Simulated'} />
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-bold uppercase border ${getRiskBadge(
                current.riskLevel
              )}`}
            >
              Road Risk: {current.riskLevel}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            {CORRIDOR_COORDS.name} ({CORRIDOR_COORDS.latitude}° N, {CORRIDOR_COORDS.longitude}° E) • Atmospheric telemetry & rain probability
          </p>
        </div>

        <button
          onClick={() => loadCurrentWeather(true)}
          disabled={loadingCurrent}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-sm text-xs font-mono font-semibold text-slate-700 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-violet-600 ${loadingCurrent ? 'animate-spin' : ''}`} />
          <span>{loadingCurrent ? 'Refreshing...' : 'Refresh Current Live'}</span>
        </button>
      </div>

      {/* 1. TOP SECTION: CURRENT WEATHER UPDATES */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
          <div className="flex items-center gap-2">
            <Sun className="w-4 h-4 text-amber-500" />
            <h2 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
              Current Weather Updates (Alagar Koil Corridor)
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Updated: {new Date(current.fetchedAt).toLocaleTimeString()}
          </span>
        </div>

        {/* Current Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 font-mono">
          {/* Temperature */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-semibold">
              <Thermometer className="w-3.5 h-3.5 text-amber-500" />
              <span>Temperature</span>
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono-num mt-1">
              {current.temperatureC}°C
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">Air Temp (2m level)</span>
          </div>

          {/* Rain / Precipitation */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-semibold">
              <CloudRain className="w-3.5 h-3.5 text-cyan-600" />
              <span>Precipitation</span>
            </div>
            <div className="text-2xl font-black text-cyan-700 font-mono-num mt-1">
              {current.rainfallMmHour} <span className="text-xs font-normal text-slate-500">mm/h</span>
            </div>
            <span className="text-[10px] text-cyan-700 font-bold mt-0.5 block">
              Rain Chance: {current.precipitationProbabilityPct}%
            </span>
          </div>

          {/* Humidity */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-semibold">
              <Droplets className="w-3.5 h-3.5 text-blue-500" />
              <span>Humidity</span>
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono-num mt-1">
              {current.relativeHumidityPct}%
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">Relative Humidity</span>
          </div>

          {/* Wind Speed */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-semibold">
              <Wind className="w-3.5 h-3.5 text-teal-600" />
              <span>Wind Speed</span>
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono-num mt-1">
              {current.windSpeedKmh} <span className="text-xs font-normal text-slate-500">km/h</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">Hill Crest Draft</span>
          </div>

          {/* Visibility */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-semibold">
              <Eye className="w-3.5 h-3.5 text-purple-600" />
              <span>Visibility</span>
            </div>
            <div className="text-2xl font-black text-slate-900 font-mono-num mt-1">
              {(current.visibilityMeters / 1000).toFixed(1)} <span className="text-xs font-normal text-slate-500">km</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">Fog: {current.fogIndex}</span>
          </div>

          {/* Road Surface & Safe Speed */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-semibold">
              <ShieldAlert className="w-3.5 h-3.5 text-emerald-600" />
              <span>Road Surface</span>
            </div>
            <div className="text-xl font-black text-emerald-700 font-mono-num mt-1">
              {current.roadSurfaceCondition}
            </div>
            <span className="text-[10px] text-blue-700 font-bold mt-0.5 block">
              Speed: {current.recommendedSpeedKmh} km/h
            </span>
          </div>
        </div>

        {/* Atmospheric Explanation Rule */}
        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs font-mono text-slate-700 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-900">Corridor Road Traction Assessment:</strong> {current.riskRuleExplanation}
          </div>
        </div>
      </div>

      {/* 2. SECTION 2: GRAPH SHOWING THE RAIN PROBABILITY */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-100 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-cyan-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                Today's Rain Probability (Hour-by-Hour)
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Precipitation likelihood along the 3.0 km hill corridor across the 24-hour cycle
            </p>
          </div>
          <div className="text-xs font-mono text-cyan-700 font-bold flex items-center gap-1.5 bg-cyan-50 px-2.5 py-1 rounded-full border border-cyan-200">
            <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
            Peak Rain Window: 14:00 – 18:00 (70% Max Probability)
          </div>
        </div>

        {/* Rain Probability Chart */}
        <div className="h-68 w-full pt-1">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={todayRainData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <defs>
                <linearGradient id="rainProbGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0284c7" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 11, fontFamily: 'monospace' }} />
              <YAxis
                stroke="#94a3b8"
                tick={{ fontSize: 11, fontFamily: 'monospace' }}
                unit="%"
                domain={[0, 100]}
              />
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
                formatter={(val: any) => [`${val}%`, 'Rain Probability']}
              />
              <Area
                type="monotone"
                dataKey="rainProbabilityPct"
                name="Rain Probability (%)"
                stroke="#0284c7"
                strokeWidth={2.8}
                fillOpacity={1}
                fill="url(#rainProbGrad)"
                dot={{ r: 4, fill: '#0284c7' }}
                activeDot={{ r: 6 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
          <span>Orographic Lift Effect: Alagar Hills trigger localized afternoon showers</span>
          <span className="text-violet-700 font-bold">SafeBend Sensor Fusion Active</span>
        </div>
      </div>

      {/* 3. SECTION 3: FUTURE WEATHER PREDICT BY DATE (OPENWEATHER / OPEN-METEO API) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-600" />
              <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                Future Weather Prediction (Alagar Koil Hill Corridor)
              </h3>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Enter any target date to predict weather conditions and rain probability using OpenWeather / Open-Meteo API
            </p>
          </div>
          <span className="text-xs font-mono text-purple-700 font-bold px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200">
            Open-Meteo & OpenWeather Engine
          </span>
        </div>

        {/* Enter Option Form */}
        <form onSubmit={handlePredictWeather} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1 relative">
            <input
              type="date"
              required
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-xs focus:outline-none focus:border-violet-500 shadow-inner"
            />
          </div>

          <button
            type="submit"
            disabled={loadingPrediction || !targetDate}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 active:scale-98 text-white text-xs font-bold font-mono transition shadow-md shadow-violet-200 disabled:opacity-50 cursor-pointer"
          >
            {loadingPrediction ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Querying Weather API...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>Predict Weather for Date</span>
              </>
            )}
          </button>

          {predictedReport && (
            <button
              type="button"
              onClick={handleResetPrediction}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono transition cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Clear Date</span>
            </button>
          )}
        </form>

        {predictionError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-mono">
            {predictionError}
          </div>
        )}

        {/* ONLY VISIBLE AFTER USER ENTERS A DATE: Full Report & Date Rain Probability Graph */}
        {predictedReport && (
          <div className="space-y-4 pt-3 border-t border-slate-100 animate-in fade-in duration-300">
            {/* Weather Report for chosen date */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 font-mono">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <div>
                  <span className="text-[10px] text-purple-700 uppercase font-bold block">
                    Predicted Weather Report for:
                  </span>
                  <h4 className="text-base font-bold text-slate-900 mt-0.5">
                    {predictedReport.dateFormatted}
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${getRiskBadge(
                      predictedReport.pavementRisk
                    )}`}
                  >
                    Road Risk: {predictedReport.pavementRisk}
                  </span>
                  <SourceBadge source={predictedReport.source === 'Live OpenWeather/Meteo API' ? 'Live sensor' : 'Simulated'} size="xs" />
                </div>
              </div>

              {/* Forecast Details Grid for the Date */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[10px] block">Temperature Range</span>
                  <strong className="text-slate-900 text-base mt-1 block">
                    {predictedReport.tempMinC}°C – {predictedReport.tempMaxC}°C
                  </strong>
                </div>

                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[10px] block">Max Rain Probability</span>
                  <strong className="text-cyan-700 text-base mt-1 block">
                    {predictedReport.rainProbabilityMaxPct}%
                  </strong>
                </div>

                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[10px] block">Expected Rainfall</span>
                  <strong className="text-slate-900 text-base mt-1 block">
                    {predictedReport.rainfallMm} mm
                  </strong>
                </div>

                <div className="p-3 rounded-lg bg-white border border-slate-200 shadow-xs">
                  <span className="text-slate-500 text-[10px] block">Speed Advisory</span>
                  <strong className="text-emerald-700 text-base mt-1 block">
                    {predictedReport.recommendedSpeedKmh} km/h max
                  </strong>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
                <span>Expected Condition: <strong className="text-slate-900">{predictedReport.condition}</strong></span>
                <span className="text-slate-500">Wind: {predictedReport.windSpeedMaxKmh} km/h • Humidity: {predictedReport.humidityAvgPct}%</span>
              </div>
            </div>

            {/* Dedicated Graph showing Rain Probability for that Date */}
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-3 shadow-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CloudRain className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                    Rain Probability Graph for {predictedReport.dateFormatted}
                  </span>
                </div>
                <span className="text-xs font-mono text-purple-700 font-bold bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                  Max: {predictedReport.rainProbabilityMaxPct}% Chance
                </span>
              </div>

              <div className="h-64 w-full pt-1">
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={predictedReport.hourlyRainProbability} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dateRainGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#9333ea" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#9333ea" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
                    <YAxis
                      stroke="#94a3b8"
                      tick={{ fontSize: 10, fontFamily: 'monospace' }}
                      unit="%"
                      domain={[0, 100]}
                    />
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
                      formatter={(val: any) => [`${val}%`, 'Rain Probability']}
                    />
                    <Area
                      type="monotone"
                      dataKey="rainProbabilityPct"
                      name="Rain Probability (%)"
                      stroke="#9333ea"
                      strokeWidth={2.6}
                      fillOpacity={1}
                      fill="url(#dateRainGrad)"
                      dot={{ r: 3.5, fill: '#9333ea' }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
