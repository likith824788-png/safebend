import React, { useState, useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import {
  MapPin,
  Layers,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Compass,
  AlertTriangle,
  Info,
  Car,
  Activity,
  Zap,
  Radio,
  RadioTower,
} from 'lucide-react';
import { useSimulation } from '../../context/SimulationContext';
import { Bend } from '../../types/bend';
import { ROAD_ENDPOINTS } from '../../data/demoBends';
import { getStatusColor } from '../../utils/formatters';

interface LiveHillRoadMapProps {
  heightClass?: string;
  showCardWrapper?: boolean;
}

export const LiveHillRoadMap: React.FC<LiveHillRoadMapProps> = ({
  heightClass = 'h-[520px]',
  showCardWrapper = true,
}) => {
  const { bends, setSelectedBend, entrySignal, exitSignal, emergencyModeActive } = useSimulation();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  const [mapboxAvailable, setMapboxAvailable] = useState<boolean>(false);
  const [activePopupBend, setActivePopupBend] = useState<Bend | null>(null);
  const [activeEndpoint, setActiveEndpoint] = useState<'entry' | 'exit' | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [showElevationProfile, setShowElevationProfile] = useState<boolean>(false);

  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;

  // Initialize Mapbox if valid token exists
  useEffect(() => {
    if (!mapboxToken || mapboxToken.length < 10 || mapboxToken.includes('your_token')) {
      setMapboxAvailable(false);
      return;
    }

    try {
      mapboxgl.accessToken = mapboxToken;
      if (!mapContainerRef.current) return;

      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: [76.928, 10.34],
        zoom: 13.2,
        pitch: 55,
        bearing: -15,
      });

      map.on('load', () => {
        setMapboxAvailable(true);
        mapRef.current = map;

        // Add 3D terrain/dem if available
        map.addControl(new mapboxgl.NavigationControl({ showCompass: true }), 'top-right');

        // Draw hill corridor route line
        const coordinates = [
          [ROAD_ENDPOINTS.entry.longitude, ROAD_ENDPOINTS.entry.latitude],
          ...bends.map((b) => [b.longitude, b.latitude]),
          [ROAD_ENDPOINTS.exit.longitude, ROAD_ENDPOINTS.exit.latitude],
        ];

        map.addSource('corridor-route', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates,
            },
          },
        });

        map.addLayer({
          id: 'corridor-route-line',
          type: 'line',
          source: 'corridor-route',
          layout: {
            'line-join': 'round',
            'line-cap': 'round',
          },
          paint: {
            'line-color': '#06b6d4',
            'line-width': 5,
            'line-opacity': 0.85,
          },
        });
      });

      map.on('error', () => {
        setMapboxAvailable(false);
      });

      return () => {
        map.remove();
        mapRef.current = null;
      };
    } catch {
      setMapboxAvailable(false);
    }
  }, [mapboxToken, bends]);

  // Update Mapbox Markers when bends or status changes
  useEffect(() => {
    if (!mapRef.current || !mapboxAvailable) return;

    // Clear old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Add Bend Markers
    bends.forEach((bend) => {
      const el = document.createElement('div');
      el.className = 'cursor-pointer transform hover:scale-125 transition-transform duration-200';

      const color =
        bend.status === 'critical'
          ? '#ef4444'
          : bend.status === 'congestion'
          ? '#f97316'
          : bend.status === 'caution'
          ? '#f59e0b'
          : '#10b981';

      el.innerHTML = `
        <div style="background-color: ${color}; width: 28px; height: 28px; border-radius: 9999px; border: 2px solid white; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 11px; color: white; box-shadow: 0 0 15px ${color};">
          ${bend.id}
        </div>
      `;

      el.addEventListener('click', () => {
        setActivePopupBend(bend);
      });

      const marker = new mapboxgl.Marker(el)
        .setLngLat([bend.longitude, bend.latitude])
        .addTo(mapRef.current!);

      markersRef.current.push(marker);
    });
  }, [bends, mapboxAvailable]);

  // Render SVG / Vector Tactical Fallback Map
  const renderTacticalMap = () => {
    return (
      <div className="relative w-full h-full bg-[#070e1c] overflow-hidden select-none flex flex-col items-center justify-center">
        {/* Background Tactical Grid & Elevation Contours */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(#38bdf8 1px, transparent 1px), linear-gradient(to right, rgba(56,189,248,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.05) 1px, transparent 1px)',
            backgroundSize: '32px 32px, 64px 64px, 64px 64px',
          }}
        />

        {/* Tactical Hill Contour Circles */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M 50,450 Q 300,480 600,420 T 1100,430"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <path
            d="M 60,350 Q 320,360 620,310 T 1080,330"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <path
            d="M 70,240 Q 340,250 640,210 T 1060,220"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <path
            d="M 80,130 Q 360,130 660,110 T 1040,110"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        </svg>

        {/* Winding Hill Corridor SVG Route */}
        <div className="relative w-full max-w-4xl h-full flex items-center justify-center px-4">
          <svg
            viewBox="0 0 1000 500"
            className="w-full h-full max-h-[460px]"
            style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center', transition: 'transform 0.2s ease-out' }}
          >
            <defs>
              <linearGradient id="roadGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="50%" stopColor="#334155" />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>

              <filter id="glowGreen" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <filter id="glowRed" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Road Base Path (Dark Asphalt Corridor) */}
            <path
              d="M 80,450 C 120,440 180,440 220,400 S 140,340 180,310 S 340,320 380,270 S 260,220 320,180 S 520,200 580,150 S 460,100 540,70 S 760,100 840,60 L 920,50"
              fill="none"
              stroke="#0f172a"
              strokeWidth="28"
              strokeLinecap="round"
            />
            {/* Road Boundary Outline */}
            <path
              d="M 80,450 C 120,440 180,440 220,400 S 140,340 180,310 S 340,320 380,270 S 260,220 320,180 S 520,200 580,150 S 460,100 540,70 S 760,100 840,60 L 920,50"
              fill="none"
              stroke="#1e3a5f"
              strokeWidth="18"
              strokeLinecap="round"
            />
            {/* Centerline Dash Marking */}
            <path
              d="M 80,450 C 120,440 180,440 220,400 S 140,340 180,310 S 340,320 380,270 S 260,220 320,180 S 520,200 580,150 S 460,100 540,70 S 760,100 840,60 L 920,50"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3"
              strokeDasharray="8 8"
              strokeOpacity="0.6"
            />

            {/* Elevation Indicators along curves */}
            <text x="60" y="475" fill="#64748b" fontSize="11" fontFamily="JetBrains Mono">
              420m (Pass Entrance)
            </text>
            <text x="900" y="35" fill="#64748b" fontSize="11" fontFamily="JetBrains Mono">
              1380m (Summit Exit)
            </text>

            {/* ENTRY ESP32 Checkpoint Node */}
            <g
              className="cursor-pointer"
              onClick={() => {
                setActiveEndpoint('entry');
                setActivePopupBend(null);
              }}
            >
              <circle cx="80" cy="450" r="14" fill="#0369a1" stroke="#38bdf8" strokeWidth="2.5" />
              <circle
                cx="80"
                cy="450"
                r="7"
                fill={entrySignal.state === 'green' ? '#10b981' : '#ef4444'}
                className={entrySignal.state === 'green' ? 'signal-green-glow' : 'signal-red-glow'}
              />
              <text x="50" y="425" fill="#38bdf8" fontSize="11" fontWeight="bold">
                ENTRY ESP32
              </text>
              <text x="50" y="437" fill="#94a3b8" fontSize="9">
                [{entrySignal.state.toUpperCase()} {entrySignal.remainingSeconds}s]
              </text>
            </g>

            {/* EXIT ESP32 Checkpoint Node */}
            <g
              className="cursor-pointer"
              onClick={() => {
                setActiveEndpoint('exit');
                setActivePopupBend(null);
              }}
            >
              <circle cx="920" cy="50" r="14" fill="#0369a1" stroke="#38bdf8" strokeWidth="2.5" />
              <circle
                cx="920"
                cy="50"
                r="7"
                fill={exitSignal.state === 'green' ? '#10b981' : '#ef4444'}
                className={exitSignal.state === 'green' ? 'signal-green-glow' : 'signal-red-glow'}
              />
              <text x="880" y="80" fill="#38bdf8" fontSize="11" fontWeight="bold">
                EXIT ESP32
              </text>
              <text x="880" y="92" fill="#94a3b8" fontSize="9">
                [{exitSignal.state.toUpperCase()} {exitSignal.remainingSeconds}s]
              </text>
            </g>

            {/* BEND NODES B1 to B8 */}
            {[
              { id: 'B1', x: 220, y: 400 },
              { id: 'B2', x: 180, y: 310 },
              { id: 'B3', x: 380, y: 270 },
              { id: 'B4', x: 320, y: 180 },
              { id: 'B5', x: 580, y: 150 },
              { id: 'B6', x: 540, y: 70 },
              { id: 'B7', x: 740, y: 88 },
              { id: 'B8', x: 840, y: 60 },
            ].map((node) => {
              const bendData = bends.find((b) => b.id === node.id);
              if (!bendData) return null;

              const isCritical = bendData.status === 'critical';
              const isCaution = bendData.status === 'caution';
              const isCongestion = bendData.status === 'congestion';

              const fillColor = isCritical
                ? '#ef4444'
                : isCongestion
                ? '#f97316'
                : isCaution
                ? '#f59e0b'
                : '#10b981';

              return (
                <g
                  key={node.id}
                  className="cursor-pointer transition-transform duration-150"
                  onClick={() => {
                    setActivePopupBend(bendData);
                    setActiveEndpoint(null);
                  }}
                >
                  {/* Pulsing beacon if critical or caution */}
                  {isCritical && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="24"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2"
                      opacity="0.8"
                      className="animate-ping"
                    />
                  )}
                  {isCaution && (
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="18"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      opacity="0.5"
                    />
                  )}

                  {/* Outer Sensor Ring */}
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="14"
                    fill="#0b1329"
                    stroke={fillColor}
                    strokeWidth="2.5"
                    filter={isCritical ? 'url(#glowRed)' : 'url(#glowGreen)'}
                  />

                  {/* Bend ID text */}
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="JetBrains Mono"
                  >
                    {node.id}
                  </text>

                  {/* Little label underneath */}
                  <text
                    x={node.x}
                    y={node.y - 18}
                    textAnchor="middle"
                    fill={fillColor}
                    fontSize="10"
                    fontWeight="600"
                  >
                    {bendData.name.split(' - ')[0]}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 24}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono"
                  >
                    {bendData.vehicleCount} veh • {bendData.riskScore}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Tactical Map Notice */}
        <div className="absolute top-3 left-3 flex items-center gap-2 px-2.5 py-1 rounded bg-slate-900/90 border border-slate-800 text-[11px] text-slate-300">
          <RadioTower className="w-3.5 h-3.5 text-cyan-400" />
          <span>SafeBend Vector Hill Corridor Map</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-400 border border-cyan-800 font-mono">
            DEMO DATA
          </span>
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative w-full ${heightClass} flex flex-col ${
        showCardWrapper
          ? 'rounded-xl glass-panel border border-slate-800/80 shadow-2xl overflow-hidden'
          : ''
      }`}
    >
      {/* Map Header Toolbar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800/80 bg-slate-900/90 text-xs">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-cyan-400" />
          <span className="font-bold text-white tracking-wide">LIVE HILL-ROAD CORRIDOR MAP</span>
          <span className="text-slate-400 text-[11px]">| Winding Pass B1 - B8</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Elevation Profile Toggle */}
          <button
            onClick={() => setShowElevationProfile(!showElevationProfile)}
            className={`px-2 py-1 rounded border text-[11px] font-medium transition ${
              showElevationProfile
                ? 'bg-cyan-950 border-cyan-700 text-cyan-300'
                : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            Elevation Profile
          </button>

          {/* Zoom controls for vector map */}
          <div className="flex items-center bg-slate-800/60 rounded border border-slate-700">
            <button
              onClick={() => setZoomLevel((z) => Math.min(1.4, z + 0.1))}
              className="p-1 hover:text-white text-slate-400"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 text-[10px] font-mono text-slate-400">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.7, z - 0.1))}
              className="p-1 hover:text-white text-slate-400"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Map View Area */}
      <div className="relative flex-1 w-full overflow-hidden">
        {mapboxToken && mapboxAvailable ? (
          <div ref={mapContainerRef} className="w-full h-full" />
        ) : (
          renderTacticalMap()
        )}

        {/* Interactive Popup Modal for Selected Bend */}
        {activePopupBend && (
          <div className="absolute top-6 left-6 z-20 w-80 max-h-[90%] overflow-y-auto rounded-xl bg-[#0d1629]/95 border border-slate-700/80 p-4 shadow-2xl backdrop-blur-md animate-in fade-in duration-150 text-xs">

            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-cyan-950 text-cyan-300 font-mono font-bold flex items-center justify-center text-xs border border-cyan-800">
                  {activePopupBend.id}
                </span>
                <span className="font-bold text-white text-sm">{activePopupBend.name}</span>
              </div>
              <button
                onClick={() => setActivePopupBend(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Current Status:</span>
                <span
                  className={`font-bold uppercase px-2 py-0.5 rounded text-[10px] ${
                    getStatusColor(activePopupBend.status).bg
                  } ${getStatusColor(activePopupBend.status).text}`}
                >
                  {activePopupBend.status}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Active Vehicles:</span>
                <span className="font-mono font-bold text-white">
                  {activePopupBend.vehicleCount}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Stopped Vehicles:</span>
                <span
                  className={`font-mono font-bold ${
                    activePopupBend.stoppedVehicles > 0 ? 'text-amber-400' : 'text-slate-300'
                  }`}
                >
                  {activePopupBend.stoppedVehicles}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">IR Presence:</span>
                <span className="font-mono text-emerald-400">
                  {activePopupBend.sensors.irDetected ? 'Vehicle Detected' : 'Clear'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Accelerometer:</span>
                <span className="font-mono text-slate-200">
                  {activePopupBend.sensors.acceleration > 1.8
                    ? 'Abnormal (Impact Peak)'
                    : `${activePopupBend.sensors.acceleration} g (Normal)`}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Gyroscope:</span>
                <span className="font-mono text-slate-200">
                  {activePopupBend.sensors.gyroTilt > 10
                    ? `Tilt Detected (${activePopupBend.sensors.gyroTilt}°)`
                    : `${activePopupBend.sensors.gyroTilt}° (Nominal)`}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Vibration:</span>
                <span
                  className={`font-mono font-bold ${
                    activePopupBend.sensors.vibration > 70
                      ? 'text-red-400'
                      : activePopupBend.sensors.vibration > 45
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {activePopupBend.sensors.vibrationStatus.toUpperCase()} ({activePopupBend.sensors.vibration}/100)
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-400">Risk Assessment:</span>
                <span
                  className={`font-mono font-bold ${
                    activePopupBend.riskScore > 75
                      ? 'text-red-400'
                      : activePopupBend.riskScore > 45
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {activePopupBend.riskScore}%
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800 text-slate-500">
                <span>Last update:</span>
                <span>{activePopupBend.lastUpdated}</span>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedBend(activePopupBend);
                setActivePopupBend(null);
              }}
              className="w-full mt-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition shadow-md shadow-cyan-950 flex items-center justify-center gap-1.5"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>View Bend Details</span>
            </button>
          </div>
        )}

        {/* Popup for Road Endpoints (ESP32) */}
        {activeEndpoint && (
          <div className="absolute top-12 right-6 z-20 w-72 rounded-xl bg-[#0d1629]/95 border border-slate-700/80 p-4 shadow-2xl backdrop-blur-md text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="font-bold text-cyan-300">
                {activeEndpoint === 'entry' ? ROAD_ENDPOINTS.entry.name : ROAD_ENDPOINTS.exit.name}
              </span>
              <button onClick={() => setActiveEndpoint(null)} className="text-slate-400 hover:text-white">
                ✕
              </button>
            </div>
            <p className="text-[11px] text-slate-300 mt-2">
              {activeEndpoint === 'entry'
                ? ROAD_ENDPOINTS.entry.description
                : ROAD_ENDPOINTS.exit.description}
            </p>
            <div className="mt-3 p-2 rounded bg-slate-900 border border-slate-800 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Signal State:</span>
                <span className="font-bold text-emerald-400 font-mono">
                  {activeEndpoint === 'entry'
                    ? entrySignal.state.toUpperCase()
                    : exitSignal.state.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cycle Countdown:</span>
                <span className="font-mono text-white">
                  {activeEndpoint === 'entry'
                    ? `${entrySignal.remainingSeconds}s`
                    : `${exitSignal.remainingSeconds}s`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Elevation Profile Drawer */}
        {showElevationProfile && (
          <div className="absolute bottom-12 left-4 right-4 z-10 p-3 rounded-lg bg-slate-900/95 border border-slate-700 shadow-xl backdrop-blur-md text-xs">
            <div className="flex items-center justify-between mb-1.5 text-slate-300 font-medium">
              <span>Corridor Elevation Profile (Pass Incline: 420m → 1380m)</span>
              <button
                onClick={() => setShowElevationProfile(false)}
                className="text-slate-400 hover:text-white text-[11px]"
              >
                ✕ Close
              </button>
            </div>
            <div className="flex items-end justify-between h-14 pt-2 border-b border-slate-800 gap-1">
              <div className="flex flex-col items-center flex-1">
                <div className="w-full bg-slate-700 rounded-t" style={{ height: '30%' }} />
                <span className="text-[9px] text-slate-400 mt-1">Entry (420m)</span>
              </div>
              {bends.map((b) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBend(b)}
                  className="flex flex-col items-center flex-1 cursor-pointer group"
                >
                  <div
                    className={`w-full rounded-t transition-all ${
                      b.status === 'critical'
                        ? 'bg-red-500'
                        : b.status === 'caution'
                        ? 'bg-amber-500'
                        : 'bg-cyan-600 group-hover:bg-cyan-400'
                    }`}
                    style={{ height: `${((b.elevationMeters - 400) / 1000) * 100}%` }}
                  />
                  <span className="text-[9px] text-slate-400 mt-1 group-hover:text-white font-mono">
                    {b.id}
                  </span>
                </div>
              ))}
              <div className="flex flex-col items-center flex-1">
                <div className="w-full bg-slate-700 rounded-t" style={{ height: '100%' }} />
                <span className="text-[9px] text-slate-400 mt-1">Exit (1380m)</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Map Legend (Section 10) */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-slate-800/80 bg-[#090f1d] text-[11px] text-slate-400 flex-wrap gap-2">
        <span className="font-semibold text-slate-300">Map Legend:</span>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span>Normal</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <span>Caution</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
            <span>Congestion</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span>Critical / Accident</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span>Sensor Location</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-white" />
            <span>Entry ESP32</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-white" />
            <span>Exit ESP32</span>
          </div>
        </div>
      </div>
    </div>
  );
};
