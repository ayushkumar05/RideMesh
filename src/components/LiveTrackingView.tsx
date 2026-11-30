import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Gift,
  Phone,
  RefreshCw,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { t } from '../data/i18n';
import { MOCK_DRIVERS } from '../data/providers';
import { formatQuoteRange } from '../logic/aggregator';
import type {
  CityId,
  CurrencyCode,
  DispatchStage,
  Language,
  NormalizedQuote,
  PaymentRail,
  ProfileMode,
  RouteCorridor,
  WeatherCondition,
} from '../types/mobility';
import { CorridorMapSvg } from './CorridorMapSvg';

const DISPATCH_ORDER: DispatchStage[] = [
  'pre_auth',
  'dispatching',
  'searching',
  'assigned',
  'arriving',
  'in_progress',
  'completed',
];

const STAGE_LABELS: Record<DispatchStage, string> = {
  pre_auth: 'stagePreAuth',
  dispatching: 'stageDispatching',
  searching: 'stageSearching',
  assigned: 'stageAssigned',
  arriving: 'stageArriving',
  in_progress: 'stageInProgress',
  completed: 'stageCompleted',
};

interface LiveTrackingViewProps {
  corridor: RouteCorridor;
  originLabel: string;
  destinationLabel: string;
  quote: NormalizedQuote;
  backupQuote: NormalizedQuote | null;
  cityId: CityId;
  currency: CurrencyCode;
  lang: Language;
  profile: ProfileMode;
  weather: WeatherCondition;
  paymentRail: PaymentRail;
  autoRebook: boolean;
  stage: DispatchStage;
  onStageChange: (next: DispatchStage) => void;
  rebookingState: 'idle' | 'countdown' | 'rebooked';
  rebookCountdown: number;
  rebookTargetName: string;
  onTriggerDriverCancel: () => void;
  onExit: () => void;
  onTripCompletedLog: () => void;
  layout?: 'mobile' | 'desktop_pane';
}

export const LiveTrackingView: React.FC<LiveTrackingViewProps> = ({
  corridor,
  originLabel,
  destinationLabel,
  quote,
  backupQuote,
  cityId,
  currency,
  lang,
  profile,
  weather,
  paymentRail,
  autoRebook,
  stage,
  onStageChange,
  rebookingState,
  rebookCountdown,
  rebookTargetName,
  onTriggerDriverCancel,
  onExit,
  onTripCompletedLog,
  layout = 'mobile',
}) => {
  const [adDismissed, setAdDismissed] = useState(false);
  const [offerSaved, setOfferSaved] = useState(false);
  const [etaSeconds, setEtaSeconds] = useState(120);
  const [completedLogged, setCompletedLogged] = useState(false);

  const stageIdx = DISPATCH_ORDER.indexOf(stage);
  const driver = MOCK_DRIVERS[quote.provider.id] ?? {
    name: 'Alex Wong',
    rating: 4.94,
    trips: 3100,
    maskedPlate: 'HK •• 4082',
    vehicleModel: quote.provider.vehicleLabel.en,
    fleetBadge: quote.provider.name.en,
  };

  // Auto-advance early stages so the dispatch feels alive immediately
  useEffect(() => {
    if (rebookingState === 'countdown') return;
    const delays: Partial<Record<DispatchStage, number>> = {
      pre_auth: 950,
      dispatching: 1100,
      searching: 1500,
      assigned: 3600,
      arriving: 4500,
    };
    const ms = delays[stage];
    if (!ms) return;
    const timer = window.setTimeout(() => {
      const nextIdx = DISPATCH_ORDER.indexOf(stage) + 1;
      if (nextIdx < DISPATCH_ORDER.length) {
        onStageChange(DISPATCH_ORDER[nextIdx]);
      }
    }, ms);
    return () => window.clearTimeout(timer);
  }, [stage, rebookingState, onStageChange]);

  // Live ETA countdown when assigned / arriving
  useEffect(() => {
    if (stage === 'assigned') setEtaSeconds(Math.max(90, quote.etaMin * 60));
    if (stage === 'arriving') setEtaSeconds(118);
    if (stage !== 'assigned' && stage !== 'arriving') return;
    const id = window.setInterval(() => {
      setEtaSeconds((prev) => Math.max(15, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, quote.etaMin]);

  // Log trip receipt once when completed
  useEffect(() => {
    if (stage === 'completed' && !completedLogged) {
      setCompletedLogged(true);
      onTripCompletedLog();
    }
  }, [stage, completedLogged, onTripCompletedLog]);

  const handleAdvanceStage = () => {
    if (stageIdx < DISPATCH_ORDER.length - 1) {
      onStageChange(DISPATCH_ORDER[stageIdx + 1]);
    }
  };

  const etaFormatted = `${Math.floor(etaSeconds / 60)}:${String(etaSeconds % 60).padStart(2, '0')}`;
  const priceText = formatQuoteRange(quote, cityId, currency);
  const progressPct = Math.round(((stageIdx + 1) / DISPATCH_ORDER.length) * 100);

  const isDesktopPane = layout === 'desktop_pane';

  return (
    <div
      className={`flex flex-col ${
        isDesktopPane
          ? 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden'
          : 'h-full bg-[var(--bg-canvas)]'
      }`}
    >
      {/* Top Bar */}
      <div className="px-4 h-14 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onExit}
          className="min-h-[40px] px-2 -ml-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'zh-HK' ? '返回報價' : 'Quotes'}</span>
        </button>

        <div className="text-center min-w-0">
          <div className="text-sm font-display font-bold text-[var(--text-primary)] truncate">
            {quote.provider.name[lang]}
          </div>
          <div className="text-xs font-mono-num text-[var(--accent)] font-medium">
            {stage === 'arriving' || stage === 'assigned'
              ? `ETA ${etaFormatted}`
              : t(lang, STAGE_LABELS[stage])}
          </div>
        </div>

        <div className="text-xs font-mono-num font-bold text-[var(--text-primary)] whitespace-nowrap">
          {priceText}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className={isDesktopPane ? 'bg-[var(--bg-canvas)]/45' : 'flex-1 overflow-y-auto thin-scroll'}>
        {/* Stylized SVG Street Map with Live Vehicle Pin (rendered inline on mobile; desktop displays it in the left column) */}
        {!isDesktopPane && (
          <CorridorMapSvg
            corridor={corridor}
            originLabel={originLabel}
            destinationLabel={destinationLabel}
            lang={lang}
            mode="live"
            weather={weather}
            dispatchStage={stage}
            taxiColorClass={quote.provider.taxiColorClass}
            isRebooking={rebookingState === 'countdown'}
          />
        )}

        <div className="p-4 space-y-3.5">
          {/* REBOOKING_FALLBACK Countdown Banner */}
          {rebookingState === 'countdown' && (
            <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 space-y-1.5 animate-sheet">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono-num font-bold">
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-600 dark:text-amber-400" />
                  <span>{t(lang, 'rebookingTitle')}</span>
                </div>
                <span className="text-sm font-mono-num font-bold text-amber-700 dark:text-amber-300">
                  {rebookCountdown}s
                </span>
              </div>
              <p className="text-xs leading-relaxed">
                {t(lang, 'rebookingDescPrefix')}{' '}
                <strong className="font-semibold">{rebookTargetName}</strong>{' '}
                {t(lang, 'rebookingDescSuffix')}
              </p>
            </div>
          )}

          {/* Rebooked Success Confirmation */}
          {rebookingState === 'rebooked' && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{t(lang, 'rebookedSuccess')}</span>
            </div>
          )}

          {/* 7-Stage Dispatch Progress Bar & Timeline */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[var(--text-muted)]">
                  {lang === 'zh-HK' ? '派單狀態機' : 'Live Dispatch Status'}
                </div>
                <div className="text-sm font-display font-bold text-[var(--text-primary)] mt-0.5">
                  {t(lang, STAGE_LABELS[stage])}
                </div>
              </div>
              <span className="text-xs font-mono-num font-semibold text-[var(--accent)]">
                {stageIdx + 1} / {DISPATCH_ORDER.length}
              </span>
            </div>

            {/* Linear Progress Bar */}
            <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Compact Stepper List */}
            <div className="grid grid-cols-1 gap-1.5 pt-1">
              {DISPATCH_ORDER.map((step, idx) => {
                const done = idx < stageIdx;
                const current = idx === stageIdx;
                return (
                  <div
                    key={step}
                    className={`flex items-center justify-between text-xs py-0.5 ${
                      current
                        ? 'text-[var(--text-primary)] font-semibold'
                        : done
                          ? 'text-[var(--text-secondary)]'
                          : 'text-[var(--text-muted)] opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-mono-num shrink-0 ${
                          done
                            ? 'bg-emerald-600 text-white'
                            : current
                              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {done ? '✓' : idx + 1}
                      </span>
                      <span>{t(lang, STAGE_LABELS[step])}</span>
                    </div>
                    {current && step !== 'completed' && (
                      <span className="text-xs text-[var(--accent)] font-mono-num">
                        {lang === 'zh-HK' ? '進行中' : 'Active'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Driver & Vehicle Card (Visible once assigned) */}
          {stageIdx >= 3 && (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-display font-bold text-[var(--text-primary)]">
                      {driver.name}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-mono-num font-semibold text-amber-600 dark:text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {driver.rating.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {driver.vehicleModel}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">
                    {driver.fleetBadge} · {paymentRail.label[lang]}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-strong)] font-mono-num text-xs font-bold text-[var(--text-primary)] tracking-wide">
                    {driver.maskedPlate}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-1">
                    {lang === 'zh-HK' ? '已加密車牌' : 'Masked Plate'}
                  </div>
                </div>
              </div>

              {stage !== 'completed' && (
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[var(--accent)]" />
                    {lang === 'zh-HK' ? '虛擬匿名通話已就緒' : 'Masked in-app voice ready'}
                  </span>
                  <span className="font-mono-num text-[var(--text-muted)]">
                    {autoRebook
                      ? lang === 'zh-HK'
                        ? '自動補單：開'
                        : 'Auto-Rebook: ON'
                      : lang === 'zh-HK'
                        ? '自動補單：關'
                        : 'Auto-Rebook: OFF'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* In-Transit Contextual Ad Card (Strictly during In Progress) */}
          {stage === 'in_progress' && !adDismissed && (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--accent-border)] space-y-2 animate-sheet">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)]">
                  <Gift className="w-3.5 h-3.5" />
                  <span>
                    {t(lang, 'inTransitOffer')} · {corridor.contextualOffer.partner[lang]}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAdDismissed(true)}
                  aria-label={t(lang, 'dismiss')}
                  className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="text-sm font-display font-bold text-[var(--text-primary)] leading-snug">
                {corridor.contextualOffer.headline[lang]}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {corridor.contextualOffer.detail[lang]}
              </p>
              <div className="pt-1 flex items-center justify-between gap-2">
                <span className="text-xs font-mono-num text-[var(--text-muted)]">
                  {corridor.contextualOffer.code}
                </span>
                <button
                  type="button"
                  onClick={() => setOfferSaved(true)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    offerSaved
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]'
                  }`}
                >
                  {offerSaved ? t(lang, 'offerSaved') : t(lang, 'redeemOffer')}
                </button>
              </div>
            </div>
          )}

          {/* Completed Receipt Summary */}
          {stage === 'completed' && (
            <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-emerald-300 dark:border-emerald-800 space-y-2.5 animate-sheet">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-sm font-display font-bold">
                  {t(lang, 'tripCompletedTitle')}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>{paymentRail.label[lang]}</span>
                <span className="text-base font-mono-num font-bold text-[var(--text-primary)]">
                  {priceText}
                </span>
              </div>
              {profile === 'corporate' && quote.corporatePolicy.status === 'in_policy' && (
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {t(lang, 'concurAutoExpensed')}
                </div>
              )}
              <button
                type="button"
                onClick={onExit}
                className="w-full min-h-[44px] mt-1 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors cursor-pointer"
              >
                {t(lang, 'bookAnother')}
              </button>
            </div>
          )}

          {/* Interactive Stakeholder Demo Controls inside Live Tracking */}
          {stage !== 'completed' && (
            <div className="grid grid-cols-1 gap-2 pt-1 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={rebookingState === 'countdown' || !backupQuote}
                  onClick={onTriggerDriverCancel}
                  className="flex-1 min-h-[42px] px-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t(lang, 'simulateCancel')}</span>
                </button>

                <button
                  type="button"
                  disabled={rebookingState === 'countdown'}
                  onClick={handleAdvanceStage}
                  className="min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1 hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <span>{t(lang, 'advanceStage')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
