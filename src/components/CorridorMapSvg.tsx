import React, { useEffect, useRef, useState } from 'react';
import type {
  CorridorZone,
  DispatchStage,
  Language,
  RouteCorridor,
  TaxiColorClass,
  WeatherCondition,
} from '../types/mobility';

interface CorridorMapSvgProps {
  corridor: RouteCorridor;
  originLabel: string;
  destinationLabel: string;
  lang: Language;
  mode: 'compact' | 'live' | 'desktop';
  weather: WeatherCondition;
  dispatchStage?: DispatchStage;
  taxiColorClass?: TaxiColorClass;
  isRebooking?: boolean;
}

interface MapGeometry {
  waterPath: string;
  parkPaths: string[];
  majorRoads: string[];
  minorRoads: string[];
  approachPath: string; // Driver approaching pickup
  routePath: string; // Pickup to dropoff
  pickup: { x: number; y: number };
  dropoff: { x: number; y: number };
  waterLabel?: { x: number; y: number; text: string };
  landmark?: { x: number; y: number; text: string };
}

const ZONE_GEOMETRIES: Record<CorridorZone, MapGeometry> = {
  hk_cross_harbour: {
    waterPath: 'M -10 88 Q 100 112 205 94 T 420 98 L 420 144 Q 290 132 195 142 T -10 132 Z',
    parkPaths: [
      'M 22 152 Q 58 148 76 168 L 52 196 L 14 188 Z',
      'M 290 22 Q 335 16 355 46 L 312 64 L 278 48 Z',
    ],
    majorRoads: [
      'M 0 162 Q 115 154 220 166 T 410 158',
      'M 12 52 Q 150 64 280 56 T 410 46',
      'M 142 0 L 148 92 M 264 0 L 256 96',
      'M 95 138 L 90 220 M 235 140 L 244 220',
    ],
    minorRoads: [
      'M 54 140 L 50 215',
      'M 185 142 L 190 215',
      'M 310 144 L 316 215',
      'M 75 0 L 72 88',
      'M 205 0 L 204 92',
      'M 338 0 L 342 94',
      'M 0 28 L 410 24',
      'M 0 188 L 410 192',
    ],
    approachPath: 'M 42 184 Q 76 176 112 164',
    routePath: 'M 112 164 C 138 148, 168 122, 206 96 C 240 72, 266 56, 304 46',
    pickup: { x: 112, y: 164 },
    dropoff: { x: 304, y: 46 },
    waterLabel: { x: 108, y: 116, text: 'VICTORIA HARBOUR' },
    landmark: { x: 206, y: 114, text: 'Harbour Tunnel' },
  },
  hk_urban_kowloon: {
    waterPath: 'M 295 150 Q 345 138 415 148 L 415 220 L 285 220 Z',
    parkPaths: [
      'M 146 24 L 210 24 L 216 62 L 142 58 Z',
      'M 36 146 L 86 152 L 78 188 L 32 184 Z',
    ],
    majorRoads: [
      'M 0 68 L 410 74',
      'M 0 128 L 345 124 L 410 108',
      'M 86 0 L 92 220',
      'M 206 0 L 212 220',
      'M 318 0 L 312 152',
    ],
    minorRoads: [
      'M 42 0 L 46 220',
      'M 145 0 L 148 220',
      'M 264 0 L 266 220',
      'M 0 36 L 410 40',
      'M 0 98 L 410 102',
      'M 0 164 L 300 162',
    ],
    approachPath: 'M 38 118 L 86 114 L 90 96',
    routePath: 'M 90 96 C 148 94, 188 76, 232 76 C 276 76, 304 102, 334 114',
    pickup: { x: 90, y: 96 },
    dropoff: { x: 334, y: 114 },
    waterLabel: { x: 355, y: 184, text: 'KOWLOON BAY' },
    landmark: { x: 214, y: 66, text: 'Kwun Tong Bypass' },
  },
  hk_new_territories: {
    waterPath: 'M 255 0 L 415 0 L 415 86 Q 340 94 295 62 Q 266 36 255 0 Z',
    parkPaths: [
      'M 110 72 Q 178 52 246 86 Q 232 146 154 148 Q 108 134 110 72 Z',
      'M 16 14 L 78 18 L 70 64 L 14 58 Z',
    ],
    majorRoads: [
      'M 22 178 Q 92 128 168 62 T 342 122',
      'M 0 162 Q 120 182 260 166 T 410 144',
      'M 86 0 L 96 220',
    ],
    minorRoads: [
      'M 46 68 L 44 215',
      'M 176 142 L 182 215',
      'M 284 74 L 290 215',
      'M 0 112 L 116 118',
    ],
    approachPath: 'M 30 186 Q 54 166 76 154',
    routePath: 'M 76 154 C 118 116, 152 46, 212 48 C 266 50, 294 94, 332 118',
    pickup: { x: 76, y: 154 },
    dropoff: { x: 332, y: 118 },
    waterLabel: { x: 344, y: 42, text: 'TOLO HARBOUR' },
    landmark: { x: 186, y: 108, text: 'Tai Mo Shan Park' },
  },
  hk_lantau: {
    waterPath: 'M 0 0 L 415 0 L 415 96 Q 315 112 222 88 Q 122 118 0 104 Z',
    parkPaths: [
      'M 155 138 Q 245 124 358 152 L 382 212 L 138 212 Z',
    ],
    majorRoads: [
      'M 34 62 L 142 62',
      'M 46 74 L 154 74',
      'M 134 86 Q 196 118 278 124 T 410 110',
      'M 244 126 Q 272 156 306 168',
    ],
    minorRoads: [
      'M 88 52 L 88 86',
      'M 196 108 L 194 156',
      'M 318 116 L 324 168',
    ],
    approachPath: 'M 52 72 L 96 72 L 116 82',
    routePath: 'M 116 82 C 154 102, 206 120, 256 128 C 284 134, 300 152, 314 162',
    pickup: { x: 116, y: 82 },
    dropoff: { x: 314, y: 162 },
    waterLabel: { x: 256, y: 42, text: 'NORTH LANTAU CHANNEL' },
    landmark: { x: 86, y: 46, text: 'HKIA Runway' },
  },
  sg_central: {
    waterPath: 'M 0 144 Q 112 132 195 148 T 415 128 L 415 220 L 0 220 Z',
    parkPaths: [
      'M 164 112 Q 214 106 248 124 L 222 146 L 160 138 Z',
    ],
    majorRoads: [
      'M 0 84 Q 145 96 276 82 T 410 64',
      'M 0 122 Q 165 112 315 114 T 410 96',
      'M 118 0 L 122 140',
      'M 278 0 L 274 136',
    ],
    minorRoads: [
      'M 54 0 L 58 142',
      'M 198 0 L 202 118',
      'M 346 0 L 352 132',
      'M 0 46 L 410 42',
    ],
    approachPath: 'M 368 48 L 336 62',
    routePath: 'M 336 62 C 282 88, 214 96, 152 108 C 122 114, 98 124, 84 134',
    pickup: { x: 336, y: 62 },
    dropoff: { x: 84, y: 134 },
    waterLabel: { x: 205, y: 184, text: 'MARINA BAY' },
    landmark: { x: 210, y: 74, text: 'ECP Expressway' },
  },
  uk_london: {
    waterPath:
      'M -10 124 Q 72 148 148 118 T 274 134 Q 326 154 352 126 T 420 118 L 420 146 Q 368 158 334 172 Q 290 184 248 152 T 124 148 Q 62 170 -10 150 Z',
    parkPaths: [
      'M 144 26 L 206 24 L 204 72 L 138 66 Z',
      'M 294 18 L 348 22 L 340 58 L 288 52 Z',
    ],
    majorRoads: [
      'M 0 78 Q 140 88 270 76 T 410 88',
      'M 102 0 L 106 220',
      'M 244 0 L 238 220',
      'M 342 0 L 336 220',
    ],
    minorRoads: [
      'M 48 0 L 52 220',
      'M 178 0 L 176 220',
      'M 292 0 L 296 220',
      'M 0 42 L 410 46',
      'M 0 184 L 410 180',
    ],
    approachPath: 'M 30 98 L 68 92',
    routePath: 'M 68 92 C 138 82, 212 78, 276 84 C 314 88, 326 112, 330 132',
    pickup: { x: 68, y: 92 },
    dropoff: { x: 330, y: 132 },
    waterLabel: { x: 185, y: 140, text: 'RIVER THAMES' },
    landmark: { x: 224, y: 66, text: 'A4 / Embankment' },
  },
};

function getVehicleBadgeColor(taxiColorClass?: TaxiColorClass): string {
  switch (taxiColorClass) {
    case 'red_urban':
      return '#DC2626';
    case 'green_nt':
      return '#15803D';
    case 'blue_lantau':
      return '#0284C7';
    case 'black_cab':
      return '#18181B';
    default:
      return 'var(--accent)';
  }
}

export const CorridorMapSvg: React.FC<CorridorMapSvgProps> = ({
  corridor,
  originLabel,
  destinationLabel,
  lang,
  mode,
  weather,
  dispatchStage,
  taxiColorClass,
  isRebooking = false,
}) => {
  const geom = ZONE_GEOMETRIES[corridor.zone];
  const approachPathRef = useRef<SVGPathElement | null>(null);
  const routePathRef = useRef<SVGPathElement | null>(null);
  const [vehiclePos, setVehiclePos] = useState<{ x: number; y: number; angle: number } | null>(null);

  const isLiveDispatch = (mode === 'live' || mode === 'desktop') && Boolean(dispatchStage);

  // Smooth live vehicle interpolation along SVG path
  useEffect(() => {
    if (!isLiveDispatch || !dispatchStage) {
      setVehiclePos(null);
      return;
    }

    if (
      dispatchStage === 'pre_auth' ||
      dispatchStage === 'dispatching' ||
      dispatchStage === 'searching'
    ) {
      setVehiclePos(null);
      return;
    }

    const activePath =
      dispatchStage === 'assigned' || dispatchStage === 'arriving'
        ? approachPathRef.current
        : routePathRef.current;

    if (!activePath) return;
    const totalLen = activePath.getTotalLength();

    if (dispatchStage === 'completed') {
      const endPt = activePath.getPointAtLength(totalLen);
      setVehiclePos({ x: endPt.x, y: endPt.y, angle: 0 });
      return;
    }

    let targetStart = 0;
    let targetEnd = 0.55;
    if (dispatchStage === 'assigned') {
      targetStart = 0.05;
      targetEnd = 0.55;
    } else if (dispatchStage === 'arriving') {
      targetStart = 0.55;
      targetEnd = 0.96;
    } else if (dispatchStage === 'in_progress') {
      targetStart = 0.04;
      targetEnd = 0.94;
    }

    let rafId = 0;
    const durationMs = dispatchStage === 'in_progress' ? 7500 : 3800;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      // Smooth ease-in-out
      const eased = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      const progress = targetStart + (targetEnd - targetStart) * eased;
      const dist = progress * totalLen;
      const pt = activePath.getPointAtLength(dist);
      const ahead = activePath.getPointAtLength(Math.min(totalLen, dist + 2));
      const angle = (Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180) / Math.PI;
      setVehiclePos({ x: pt.x, y: pt.y, angle });

      if (rawT < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [mode, dispatchStage, corridor.zone, isRebooking]);

  const vehicleFill = getVehicleBadgeColor(taxiColorClass);
  const isSearching =
    isLiveDispatch &&
    (dispatchStage === 'searching' || dispatchStage === 'dispatching' || isRebooking);

  const heightClass =
    mode === 'desktop'
      ? 'h-[280px] xl:h-[310px]'
      : mode === 'live'
        ? 'h-[214px]'
        : 'h-[138px]';

  return (
    <div
      className={`relative w-full overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--map-land)] select-none ${heightClass}`}
    >
      <svg
        viewBox="0 0 400 205"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-label={`${originLabel} to ${destinationLabel} route map`}
      >
        {/* Land base */}
        <rect x="0" y="0" width="400" height="205" fill="var(--map-land)" />

        {/* Parks / Green zones */}
        {geom.parkPaths.map((d, idx) => (
          <path key={`park-${idx}`} d={d} fill="var(--map-park)" opacity="0.55" />
        ))}

        {/* Harbour / River */}
        <path d={geom.waterPath} fill="var(--map-water)" />

        {/* Minor street grid */}
        {geom.minorRoads.map((d, idx) => (
          <path
            key={`minor-${idx}`}
            d={d}
            fill="none"
            stroke="var(--map-road-minor)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        ))}

        {/* Major arterial roads */}
        {geom.majorRoads.map((d, idx) => (
          <path
            key={`major-${idx}`}
            d={d}
            fill="none"
            stroke="var(--map-road-major)"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ))}

        {/* Water / Corridor Labels */}
        {geom.waterLabel && (
          <text
            x={geom.waterLabel.x}
            y={geom.waterLabel.y}
            fill="var(--map-label)"
            fontSize="7.5"
            fontWeight="600"
            letterSpacing="1.6"
            opacity="0.72"
            textAnchor="middle"
          >
            {geom.waterLabel.text}
          </text>
        )}
        {geom.landmark && (
          <text
            x={geom.landmark.x}
            y={geom.landmark.y}
            fill="var(--map-label)"
            fontSize="7.5"
            fontWeight="500"
            opacity="0.85"
            textAnchor="middle"
          >
            {geom.landmark.text}
          </text>
        )}

        {/* Driver approach path (dashed) */}
        <path
          ref={approachPathRef}
          d={geom.approachPath}
          fill="none"
          stroke={vehicleFill}
          strokeWidth={isLiveDispatch ? '2.5' : '0'}
          strokeDasharray="4 4"
          strokeLinecap="round"
          opacity={dispatchStage === 'assigned' || dispatchStage === 'arriving' ? 0.85 : 0}
        />

        {/* Primary route casing + stroke */}
        <path
          d={geom.routePath}
          fill="none"
          stroke="var(--bg-surface)"
          strokeWidth="6.5"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          ref={routePathRef}
          d={geom.routePath}
          fill="none"
          stroke="var(--route-stroke)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={isLiveDispatch && dispatchStage !== 'in_progress' && dispatchStage !== 'completed' ? '6 5' : undefined}
        />

        {/* Rainstorm subtle rain streaks */}
        {weather === 'rainstorm_t3' && (
          <g stroke="#38BDF8" strokeWidth="1" opacity="0.32">
            <line x1="40" y1="15" x2="30" y2="42" />
            <line x1="125" y1="22" x2="115" y2="49" />
            <line x1="210" y1="12" x2="200" y2="39" />
            <line x1="305" y1="28" x2="295" y2="55" />
            <line x1="365" y1="14" x2="355" y2="41" />
            <line x1="82" y1="130" x2="72" y2="157" />
            <line x1="265" y1="142" x2="255" y2="169" />
          </g>
        )}

        {/* Live radar pulse around pickup ONLY while actively searching/rebooking */}
        {isSearching && (
          <g>
            <circle
              cx={geom.pickup.x}
              cy={geom.pickup.y}
              r="18"
              fill="var(--accent)"
              opacity="0.18"
            >
              <animate attributeName="r" values="8;26;8" dur="1.8s" repeatCount="indefinite" />
              <animate
                attributeName="opacity"
                values="0.35;0.04;0.35"
                dur="1.8s"
                repeatCount="indefinite"
              />
            </circle>
          </g>
        )}

        {/* Pickup Marker */}
        <g transform={`translate(${geom.pickup.x}, ${geom.pickup.y})`}>
          <circle r="7" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="2.5" />
          <circle r="2.8" fill="var(--accent)" />
        </g>

        {/* Dropoff Marker */}
        <g transform={`translate(${geom.dropoff.x}, ${geom.dropoff.y})`}>
          <rect
            x="-6"
            y="-6"
            width="12"
            height="12"
            rx="3"
            fill="var(--text-primary)"
            stroke="var(--bg-surface)"
            strokeWidth="2"
          />
          <rect x="-2" y="-2" width="4" height="4" rx="1" fill="var(--bg-surface)" />
        </g>

        {/* Live Moving Vehicle Pin */}
        {vehiclePos && (
          <g transform={`translate(${vehiclePos.x}, ${vehiclePos.y})`}>
            <circle r="11" fill={vehicleFill} opacity="0.2" />
            <g transform={`rotate(${vehiclePos.angle})`}>
              <rect
                x="-8.5"
                y="-5.5"
                width="17"
                height="11"
                rx="4"
                fill={vehicleFill}
                stroke="#ffffff"
                strokeWidth="1.8"
              />
              {/* Windshield */}
              <rect x="2" y="-3.5" width="3.2" height="7" rx="1" fill="#ffffff" opacity="0.88" />
            </g>
          </g>
        )}
      </svg>

      {/* Clean floating route metadata strip (bottom-left) */}
      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
        <div className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)]/92 backdrop-blur-md border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] truncate max-w-[68%] shadow-xs">
          <span>{originLabel}</span>
          <span className="mx-1.5 text-[var(--text-muted)]">→</span>
          <span>{destinationLabel}</span>
        </div>
        <div className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)]/92 backdrop-blur-md border border-[var(--border-subtle)] text-xs font-mono-num font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 shadow-xs">
          {corridor.distanceKm.toFixed(1)} km · {corridor.baseDurationMin + (weather === 'rainstorm_t3' ? 9 : weather === 'evening_peak' ? 5 : 0)}{' '}
          {lang === 'zh-HK' ? '分鐘' : 'min'}
        </div>
      </div>
    </div>
  );
};
