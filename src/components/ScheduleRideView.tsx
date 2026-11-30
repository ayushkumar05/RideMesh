import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Luggage,
  Minus,
  Plane,
  Plus,
} from 'lucide-react';
import { t } from '../data/i18n';
import { SAMPLE_FLIGHTS } from '../data/places';
import { formatQuoteRange } from '../logic/aggregator';
import type {
  CityId,
  CurrencyCode,
  Language,
  NormalizedQuote,
  RouteCorridor,
  ScheduledRide,
} from '../types/mobility';

interface ScheduleRideViewProps {
  cityId: CityId;
  currency: CurrencyCode;
  lang: Language;
  corridor: RouteCorridor;
  originLabel: string;
  destinationLabel: string;
  stopLabel?: string;
  eligibleQuotes: NormalizedQuote[];
  isFullDesktop: boolean;
  onBack: () => void;
  onConfirmSchedule: (reservation: ScheduledRide) => void;
}

export const ScheduleRideView: React.FC<ScheduleRideViewProps> = ({
  cityId,
  currency,
  lang,
  corridor,
  originLabel,
  destinationLabel,
  stopLabel,
  eligibleQuotes,
  isFullDesktop,
  onBack,
  onConfirmSchedule,
}) => {
  const [dateChoice, setDateChoice] = useState<'today' | 'tomorrow' | 'custom'>('tomorrow');
  const [customDate, setCustomDate] = useState('2026-12-02');
  const [pickupTime, setPickupTime] = useState('19:30');

  const [isAirportPickup, setIsAirportPickup] = useState(
    Boolean(corridor.hasAirportBaggageNote || corridor.id.includes('changi') || corridor.id.includes('heathrow'))
  );
  const [flightInput, setFlightInput] = useState(
    cityId === 'hk' ? 'CX 888' : cityId === 'sg' ? 'SQ 322' : 'BA 027'
  );
  const [luggageCount, setLuggageCount] = useState(2);

  const nativeFleets = useMemo(
    () => eligibleQuotes.filter((q) => q.provider.executionMode === 'native'),
    [eligibleQuotes]
  );

  const [selectedFleetId, setSelectedFleetId] = useState<string>(
    nativeFleets[0]?.provider.id ?? eligibleQuotes[0]?.provider.id ?? ''
  );

  const cityFlights = useMemo(
    () => SAMPLE_FLIGHTS.filter((f) => f.cityId === cityId),
    [cityId]
  );

  const matchedFlight = useMemo(() => {
    const normalized = flightInput.replace(/\s+/g, '').toUpperCase();
    return (
      SAMPLE_FLIGHTS.find(
        (f) => f.flightNumber.replace(/\s+/g, '').toUpperCase() === normalized
      ) ?? null
    );
  }, [flightInput]);

  const activeQuote =
    nativeFleets.find((q) => q.provider.id === selectedFleetId) ??
    nativeFleets[0] ??
    eligibleQuotes[0];

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const dateLabel =
      dateChoice === 'today'
        ? lang === 'zh-HK'
          ? '今日'
          : 'Today'
        : dateChoice === 'tomorrow'
          ? lang === 'zh-HK'
            ? '明日'
            : 'Tomorrow'
          : customDate;

    const baseFareText = activeQuote
      ? formatQuoteRange(activeQuote, cityId, currency)
      : 'HK$120';
    const luggageAddon =
      cityId === 'hk' && luggageCount > 0 ? ` (+HK$${luggageCount * 6} luggage)` : '';

    const reservation: ScheduledRide = {
      id: `sched_${Date.now()}`,
      cityId,
      corridorId: matchedFlight?.corridorId ?? corridor.id,
      originLabel: isAirportPickup && matchedFlight ? matchedFlight.terminal[lang] : originLabel,
      destinationLabel,
      stopLabel: stopLabel || undefined,
      dateLabel,
      timeLabel: pickupTime,
      flightNumber: isAirportPickup && flightInput.trim() ? flightInput.trim().toUpperCase() : undefined,
      terminalLabel:
        isAirportPickup && matchedFlight
          ? `${matchedFlight.terminal[lang]} · +${matchedFlight.customsBufferMin}m buffer`
          : undefined,
      luggageCount,
      preferredFleetName: activeQuote?.provider.name[lang] ?? 'SynCab',
      estimatedFare: `${baseFareText}${luggageAddon}`,
      status: 'confirmed',
    };

    onConfirmSchedule(reservation);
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
          <span>{lang === 'zh-HK' ? '返回' : 'Back'}</span>
        </button>
        <h1 className="text-sm font-display font-bold text-[var(--text-primary)]">
          {t(lang, 'scheduleTitle')}
        </h1>
        <div className="w-12" aria-hidden="true" />
      </div>

      <form onSubmit={handleConfirm} className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto thin-scroll p-4 space-y-4">
          {/* Route Summary */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
            <div className="text-xs text-[var(--text-muted)]">
              {t(lang, 'corridor')}
            </div>
            <div className="text-sm font-display font-bold text-[var(--text-primary)]">
              {originLabel} → {destinationLabel}
            </div>
            {stopLabel && (
              <div className="text-xs text-[var(--text-secondary)]">
                {lang === 'zh-HK' ? '中途站：' : 'Via stop: '}
                {stopLabel}
              </div>
            )}
          </div>

          {/* Date & Time Selection */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <CalendarClock className="w-4 h-4 text-[var(--accent)]" />
              <span>{t(lang, 'pickupDate')}</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
              {(
                [
                  { id: 'today', en: 'Today', zh: '今日' },
                  { id: 'tomorrow', en: 'Tomorrow', zh: '明日' },
                  { id: 'custom', en: 'Pick Date', zh: '自選日期' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDateChoice(item.id)}
                  className={`min-h-[36px] rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    dateChoice === item.id
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {lang === 'zh-HK' ? item.zh : item.en}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {dateChoice === 'custom' && (
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    {t(lang, 'pickupDate')}
                  </label>
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-mono-num text-[var(--text-primary)]"
                  />
                </div>
              )}
              <div className={dateChoice === 'custom' ? '' : 'col-span-2'}>
                <label className="block text-xs text-[var(--text-muted)] mb-1">
                  {t(lang, 'pickupTime')}
                </label>
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-mono-num text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          {/* Airport Flight Tracking Toggle & Lookup */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Plane className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    {t(lang, 'airportToggle')}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {t(lang, 'airportToggleSub')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isAirportPickup}
                onClick={() => setIsAirportPickup((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  isAirportPickup ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    isAirportPickup ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {isAirportPickup && (
              <div className="space-y-2.5 pt-1 border-t border-[var(--border-subtle)]">
                <input
                  type="text"
                  value={flightInput}
                  onChange={(e) => setFlightInput(e.target.value)}
                  placeholder={t(lang, 'flightPlaceholder')}
                  className="w-full min-h-[40px] px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] font-mono-num text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />

                {/* Sample Flight Quick Chips */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {cityFlights.map((fl) => (
                    <button
                      key={fl.flightNumber}
                      type="button"
                      onClick={() => {
                        setFlightInput(fl.flightNumber);
                        setPickupTime(fl.arrivalTime);
                      }}
                      className={`min-h-[30px] px-2.5 rounded-lg border text-xs font-mono-num font-semibold cursor-pointer ${
                        flightInput.toUpperCase() === fl.flightNumber
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {fl.flightNumber} · {fl.originAirport}
                    </button>
                  ))}
                </div>

                {matchedFlight && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-950 dark:text-emerald-100 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">
                        {matchedFlight.airline} {matchedFlight.flightNumber} ·{' '}
                        {matchedFlight.originAirport}
                      </div>
                      <div className="text-emerald-800 dark:text-emerald-200 mt-0.5">
                        {matchedFlight.terminal[lang]} ·{' '}
                        {lang === 'zh-HK'
                          ? `預計抵港 ${matchedFlight.arrivalTime}（自動預留 ${matchedFlight.customsBufferMin} 分鐘清關）`
                          : `Lands ${matchedFlight.arrivalTime} (+${matchedFlight.customsBufferMin} min customs buffer)`}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Luggage Counter (HK$6/piece awareness) */}
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Luggage className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {t(lang, 'luggageCount')}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-0.5">
                  {cityId === 'hk'
                    ? `${t(lang, 'luggageFeeHint')} (${
                        luggageCount > 0 ? `+HK$${luggageCount * 6}` : 'HK$0'
                      })`
                    : lang === 'zh-HK'
                      ? '系統將自動匹配寬敞車尾箱車隊'
                      : 'Matches spacious trunk-ready EV or XL fleets'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLuggageCount((c) => Math.max(0, c - 1))}
                aria-label="Decrease luggage"
                className="w-9 h-9 rounded-xl border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-5 text-center font-mono-num text-sm font-bold text-[var(--text-primary)]">
                {luggageCount}
              </span>
              <button
                type="button"
                onClick={() => setLuggageCount((c) => Math.min(6, c + 1))}
                aria-label="Increase luggage"
                className="w-9 h-9 rounded-xl border border-[var(--border-strong)] flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Preferred Fleet Selection */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--text-secondary)] px-0.5">
              {t(lang, 'preferredFleet')}
            </div>
            <div className="space-y-2">
              {nativeFleets.slice(0, 4).map((q) => {
                const active = activeQuote?.provider.id === q.provider.id;
                return (
                  <button
                    key={q.provider.id}
                    type="button"
                    onClick={() => setSelectedFleetId(q.provider.id)}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {q.provider.name[lang]}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                        {q.provider.vehicleLabel[lang]}
                      </div>
                    </div>
                    <div className="text-xs font-mono-num font-bold text-[var(--text-primary)] whitespace-nowrap shrink-0">
                      {formatQuoteRange(q, cityId, currency)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Confirm CTA */}
        <div className="p-4 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] shrink-0">
          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer"
          >
            {t(lang, 'confirmReservation')}
          </button>
        </div>
      </form>
    </div>
  );
};
