import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Briefcase,
  CalendarClock,
  Clock,
  Home,
  MapPin,
  Plane,
  Plus,
  X,
} from 'lucide-react';
import { t } from '../data/i18n';
import { CITY_LANDMARKS } from '../data/places';
import { resolveCorridorFromLandmarks } from '../logic/aggregator';
import type {
  CityId,
  CityLandmark,
  Language,
  RouteCorridor,
  SavedPlace,
} from '../types/mobility';

interface RideSearchViewProps {
  cityId: CityId;
  lang: Language;
  initialOriginText: string;
  initialDestText: string;
  initialStopText: string;
  prefillDestLandmarkId?: string | null;
  savedPlaces: SavedPlace[];
  isFullDesktop: boolean;
  onBack: () => void;
  onProceedToQuotes: (payload: {
    corridor: RouteCorridor;
    originLabel: string;
    destinationLabel: string;
    stopLabel: string;
  }) => void;
  onProceedToSchedule: (payload: {
    corridor: RouteCorridor;
    originLabel: string;
    destinationLabel: string;
    stopLabel: string;
  }) => void;
}

export const RideSearchView: React.FC<RideSearchViewProps> = ({
  cityId,
  lang,
  initialOriginText,
  initialDestText,
  initialStopText,
  prefillDestLandmarkId,
  savedPlaces,
  isFullDesktop,
  onBack,
  onProceedToQuotes,
  onProceedToSchedule,
}) => {
  const cityLandmarks = useMemo(
    () => CITY_LANDMARKS.filter((l) => l.cityId === cityId),
    [cityId]
  );

  const prefilledLandmark = useMemo(
    () => cityLandmarks.find((l) => l.id === prefillDestLandmarkId) ?? null,
    [cityLandmarks, prefillDestLandmarkId]
  );

  const defaultOriginLandmark = cityLandmarks[0] ?? null;
  const defaultDestLandmark = prefilledLandmark ?? cityLandmarks[3] ?? cityLandmarks[1] ?? null;

  const [originText, setOriginText] = useState(
    initialOriginText || defaultOriginLandmark?.shortName[lang] || ''
  );
  const [destText, setDestText] = useState(
    prefilledLandmark
      ? prefilledLandmark.shortName[lang]
      : initialDestText || defaultDestLandmark?.shortName[lang] || ''
  );
  const [showStop, setShowStop] = useState(Boolean(initialStopText));
  const [stopText, setStopText] = useState(initialStopText);
  const [activeField, setActiveField] = useState<'origin' | 'stop' | 'dest'>('dest');
  const [departureMode, setDepartureMode] = useState<'now' | 'schedule'>('now');

  const [selectedOriginLm, setSelectedOriginLm] = useState<CityLandmark | null>(
    defaultOriginLandmark
  );
  const [selectedDestLm, setSelectedDestLm] = useState<CityLandmark | null>(defaultDestLandmark);

  const citySavedPlaces = savedPlaces.filter((p) => p.cityId === cityId);

  const activeQuery =
    activeField === 'origin' ? originText : activeField === 'stop' ? stopText : destText;

  const filteredLandmarks = useMemo(() => {
    const q = activeQuery.trim().toLowerCase();
    if (!q) return cityLandmarks;
    const matches = cityLandmarks.filter(
      (l) =>
        l.name.en.toLowerCase().includes(q) ||
        l.name['zh-HK'].toLowerCase().includes(q) ||
        l.shortName.en.toLowerCase().includes(q) ||
        l.district.en.toLowerCase().includes(q)
    );
    return matches.length > 0 ? matches : cityLandmarks;
  }, [activeQuery, cityLandmarks]);

  const handlePickLandmark = (lm: CityLandmark) => {
    if (activeField === 'origin') {
      setOriginText(lm.shortName[lang]);
      setSelectedOriginLm(lm);
      setActiveField('dest');
    } else if (activeField === 'stop') {
      setStopText(lm.shortName[lang]);
      setActiveField('dest');
    } else {
      setDestText(lm.shortName[lang]);
      setSelectedDestLm(lm);
    }
  };

  const handleSwap = () => {
    setOriginText(destText);
    setDestText(originText);
    setSelectedOriginLm(selectedDestLm);
    setSelectedDestLm(selectedOriginLm);
  };

  const resolvedCorridor = useMemo(
    () => resolveCorridorFromLandmarks(cityId, selectedOriginLm, selectedDestLm),
    [cityId, selectedOriginLm, selectedDestLm]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      corridor: resolvedCorridor,
      originLabel: originText.trim() || resolvedCorridor.originShort[lang],
      destinationLabel: destText.trim() || resolvedCorridor.destinationShort[lang],
      stopLabel: showStop ? stopText.trim() : '',
    };
    if (departureMode === 'schedule') {
      onProceedToSchedule(payload);
    } else {
      onProceedToQuotes(payload);
    }
  };

  return (
    <div
      className={`flex flex-col ${
        isFullDesktop
          ? 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden'
          : 'h-full bg-[var(--bg-canvas)]'
      }`}
    >
      {/* Header */}
      <div className="h-14 px-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] px-2 -ml-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t(lang, 'navHome')}</span>
        </button>
        <h1 className="text-sm font-display font-bold text-[var(--text-primary)]">
          {t(lang, 'searchTitle')}
        </h1>
        <div className="w-12" aria-hidden="true" />
      </div>

      {/* Form & Landmark Autocomplete */}
      <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
        <div className="p-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] space-y-3 shrink-0">
          {/* Departure Mode Switcher */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
            <button
              type="button"
              onClick={() => setDepartureMode('now')}
              className={`min-h-[36px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                departureMode === 'now'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{t(lang, 'leaveNow')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDepartureMode('schedule')}
              className={`min-h-[36px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                departureMode === 'schedule'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>{t(lang, 'scheduleLater')}</span>
            </button>
          </div>

          {/* Connected Origin / Stop / Destination Inputs */}
          <div className="flex items-stretch gap-2.5">
            {/* Vertical route line visual */}
            <div className="flex flex-col items-center py-3 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
              <span className="w-px flex-1 bg-[var(--border-strong)] my-1" />
              {showStop && (
                <>
                  <span className="w-2 h-2 rounded-full border-2 border-[var(--accent)] bg-[var(--bg-surface)]" />
                  <span className="w-px flex-1 bg-[var(--border-strong)] my-1" />
                </>
              )}
              <span className="w-2.5 h-2.5 rounded-xs bg-[var(--text-primary)]" />
            </div>

            <div className="flex-1 space-y-2 min-w-0">
              <input
                type="text"
                value={originText}
                onFocus={() => setActiveField('origin')}
                onChange={(e) => setOriginText(e.target.value)}
                placeholder={t(lang, 'pickupPlaceholder')}
                className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-medium bg-[var(--bg-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none ${
                  activeField === 'origin'
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--border-subtle)]'
                }`}
              />

              {showStop && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={stopText}
                    onFocus={() => setActiveField('stop')}
                    onChange={(e) => setStopText(e.target.value)}
                    placeholder={t(lang, 'stopPlaceholder')}
                    className={`flex-1 min-h-[40px] px-3 rounded-xl border text-xs font-medium bg-[var(--bg-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none ${
                      activeField === 'stop'
                        ? 'border-[var(--accent)]'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowStop(false);
                      setStopText('');
                    }}
                    aria-label={t(lang, 'removeStop')}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <input
                type="text"
                value={destText}
                onFocus={() => setActiveField('dest')}
                onChange={(e) => setDestText(e.target.value)}
                placeholder={t(lang, 'dropoffPlaceholder')}
                className={`w-full min-h-[42px] px-3 rounded-xl border text-xs font-medium bg-[var(--bg-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none ${
                  activeField === 'dest'
                    ? 'border-[var(--accent)]'
                    : 'border-[var(--border-subtle)]'
                }`}
              />
            </div>

            {/* Swap & Add Stop column */}
            <div className="flex flex-col justify-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap pickup and dropoff"
                className="w-9 h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
              >
                <ArrowUpDown className="w-4 h-4" />
              </button>
              {!showStop && (
                <button
                  type="button"
                  onClick={() => {
                    setShowStop(true);
                    setActiveField('stop');
                  }}
                  aria-label={t(lang, 'addStop')}
                  title={t(lang, 'addStop')}
                  className="w-9 h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] flex items-center justify-center text-[var(--accent)] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Saved Places Quick Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 thin-scroll">
            {citySavedPlaces.map((sp) => {
              const lm = cityLandmarks.find((l) => l.id === sp.landmarkId);
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => lm && handlePickLandmark(lm)}
                  className="min-h-[34px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {sp.id === 'home' ? (
                    <Home className="w-3.5 h-3.5 text-[var(--accent)]" />
                  ) : sp.id === 'work' ? (
                    <Briefcase className="w-3.5 h-3.5 text-[var(--accent)]" />
                  ) : (
                    <Plane className="w-3.5 h-3.5 text-[var(--accent)]" />
                  )}
                  <span>{sp.label[lang]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Landmark Suggestions */}
        <div className="flex-1 overflow-y-auto thin-scroll p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] px-0.5">
            <span className="font-semibold">{t(lang, 'suggestedPlaces')}</span>
            <span>
              {activeField === 'origin'
                ? lang === 'zh-HK'
                  ? '正在選擇上車點'
                  : 'Setting pickup'
                : activeField === 'stop'
                  ? lang === 'zh-HK'
                    ? '正在選擇中途站'
                    : 'Setting stop'
                  : lang === 'zh-HK'
                    ? '正在選擇目的地'
                    : 'Setting dropoff'}
            </span>
          </div>

          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {filteredLandmarks.map((lm) => (
              <button
                key={lm.id}
                type="button"
                onClick={() => handlePickLandmark(lm)}
                className="w-full min-h-[56px] px-3.5 py-2.5 flex items-center gap-3 text-left hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                  {lm.isAirport ? <Plane className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {lm.name[lang]}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                    {lm.district[lang]}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Sticky Primary Action CTA */}
        <div className="p-4 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] shrink-0">
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer"
          >
            {departureMode === 'schedule' ? t(lang, 'continueSchedule') : t(lang, 'findQuotes')}
          </button>
        </div>
      </form>
    </div>
  );
};
