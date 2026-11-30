import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { t } from '../data/i18n';
import { formatMoney, formatQuoteRange } from '../logic/aggregator';
import type {
  CityId,
  CurrencyCode,
  Language,
  NormalizedQuote,
  ProfileMode,
} from '../types/mobility';

interface QuoteCardProps {
  quote: NormalizedQuote;
  cityId: CityId;
  currency: CurrencyCode;
  lang: Language;
  profile: ProfileMode;
  onSelect: (quote: NormalizedQuote) => void;
}

export const QuoteCard: React.FC<QuoteCardProps> = ({
  quote,
  cityId,
  currency,
  lang,
  profile,
  onSelect,
}) => {
  const [expanded, setExpanded] = useState(false);
  const { provider } = quote;

  const isNative = provider.executionMode === 'native';
  const isCircuitOpen = quote.healthStatus === 'circuit_open';
  const isTimeout = quote.healthStatus === 'timeout_fallback';
  const hasSurge = quote.surgeMultiplier > 1.05;

  const priceDisplay = formatQuoteRange(quote, cityId, currency);

  return (
    <article
      className={`rounded-2xl border transition-colors ${
        isCircuitOpen
          ? 'bg-[var(--bg-subtle)]/70 border-[var(--border-subtle)] opacity-75'
          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div className="p-3.5">
        {/* Top Row: Provider Monogram + Name/Metadata + Price/ETA */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {/* Taxi / Provider Monogram */}
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-xs text-white shrink-0 shadow-xs"
              style={{ backgroundColor: isCircuitOpen ? '#64748B' : provider.accentHex }}
              aria-hidden="true"
            >
              {provider.badgeCode}
            </div>

            <div className="min-w-0">
              {/* Primary Title + Mode text (Zero-pill clean inline typography) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-[15px] font-display font-bold text-[var(--text-primary)] leading-tight truncate">
                  {provider.name[lang]}
                </h3>
                <span className="text-[var(--text-muted)]" aria-hidden="true">
                  ·
                </span>
                <span
                  className={`text-xs font-medium whitespace-nowrap ${
                    isNative ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {isNative ? t(lang, 'nativeBadge') : t(lang, 'deepLinkBadge')}
                </span>
              </div>

              {/* Fleet & Vehicle Specs (Unboxed inline metadata) */}
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                {provider.fleetTag ? provider.fleetTag[lang] : provider.vehicleLabel[lang]}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                {provider.vehicleLabel[lang]}
              </p>

              {/* Contextual quiet flags: Sponsored Parity / Zero Commission / Timeout / Surge */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1.5 text-xs">
                <span className="inline-flex items-center gap-1 font-mono-num font-medium text-[var(--text-primary)]">
                  <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  {quote.etaMin} {lang === 'zh-HK' ? '分鐘' : 'min'}
                </span>

                {provider.sponsoredParity && !isCircuitOpen && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)]">
                      {lang === 'zh-HK' ? '贊助 · 價格透明驗證' : 'Sponsored · Parity Verified'}
                    </span>
                  </>
                )}

                {provider.zeroCommission && !isCircuitOpen && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      {lang === 'zh-HK' ? '0% 司機佣金' : '0% Driver Commission'}
                    </span>
                  </>
                )}

                {hasSurge && !isCircuitOpen && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400 font-mono-num font-semibold">
                      <Zap className="w-3 h-3" />
                      {quote.surgeMultiplier.toFixed(1)}× {lang === 'zh-HK' ? '加價' : 'Surge'}
                    </span>
                  </>
                )}

                {isTimeout && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {t(lang, 'estimatedTimeout')}
                    </span>
                  </>
                )}

                {isCircuitOpen && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400 font-medium">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {lang === 'zh-HK' ? '介面熔斷中' : 'API Circuit Open'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Price + Pricing Model */}
          <div className="text-right shrink-0">
            <div className="text-base font-mono-num font-bold text-[var(--text-primary)] leading-tight whitespace-nowrap">
              {priceDisplay}
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-0.5 whitespace-nowrap">
              {provider.pricingModel === 'metered_range' || isTimeout
                ? t(lang, 'meteredEst')
                : t(lang, 'upfrontFixed')}
            </div>
            {quote.mobilityPassDiscountLocal > 0 && !isCircuitOpen && (
              <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-0.5 whitespace-nowrap">
                {lang === 'zh-HK' ? '已扣通行證回贈' : 'Pass perk applied'}
              </div>
            )}
          </div>
        </div>

        {/* Corporate Policy Strip (ACME Capital mode) */}
        {profile === 'corporate' && !isCircuitOpen && (
          <div
            className={`mt-2.5 px-2.5 py-1.5 rounded-lg flex items-center gap-2 text-xs font-medium ${
              quote.corporatePolicy.status === 'vp_approval'
                ? 'bg-amber-50 text-amber-900 dark:bg-amber-950/45 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60'
                : quote.corporatePolicy.status === 'in_policy'
                  ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/45 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            {quote.corporatePolicy.status === 'vp_approval' ? (
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            ) : quote.corporatePolicy.status === 'in_policy' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Briefcase className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="leading-snug">{quote.corporatePolicy.label[lang]}</span>
          </div>
        )}

        {/* Baggage / Toll 1-line summary */}
        {(quote.tollSummary || quote.baggageNote) && !expanded && !isCircuitOpen && (
          <p className="mt-2 text-xs text-[var(--text-muted)] leading-snug">
            {quote.tollSummary ? quote.tollSummary[lang] : quote.baggageNote?.[lang]}
          </p>
        )}

        {/* Action Footer Row */}
        <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 min-h-[36px] px-1.5 -ml-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            <span>{expanded ? t(lang, 'hideDetails') : t(lang, 'priceDetails')}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            disabled={isCircuitOpen}
            onClick={() => onSelect(quote)}
            className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] ${
              isNative
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-xs'
                : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--border-subtle)] border border-[var(--border-strong)]'
            }`}
          >
            <span>{isNative ? t(lang, 'bookInApp') : t(lang, 'openInApp')}</span>
            {!isNative && <ArrowUpRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable Asymmetric Toll & Surcharge Breakdown */}
      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 rounded-b-2xl space-y-1.5">
          {quote.breakdown.map((item, idx) => (
            <div key={idx} className="flex items-start justify-between gap-3 text-xs">
              <div className="text-[var(--text-secondary)]">
                <div>{item.label[lang]}</div>
                {item.note && (
                  <div className="text-[var(--text-muted)] mt-0.5">{item.note[lang]}</div>
                )}
              </div>
              <span
                className={`font-mono-num font-semibold whitespace-nowrap ${
                  item.amountLocal < 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {formatMoney(item.amountLocal, cityId, currency)}
              </span>
            </div>
          ))}

          {quote.baggageNote && (
            <div className="pt-1.5 mt-1.5 border-t border-[var(--border-subtle)] text-xs text-sky-700 dark:text-sky-300">
              {quote.baggageNote[lang]}
            </div>
          )}

          {isTimeout && (
            <div className="pt-1.5 mt-1.5 border-t border-[var(--border-subtle)] text-xs text-amber-700 dark:text-amber-300">
              {lang === 'zh-HK'
                ? '實時報價逾時，以上顯示過去 15 分鐘緩存跳錶基準價。'
                : 'Live partner API timed out after 1,050ms; showing cached metered baseline so booking remains uninterrupted.'}
            </div>
          )}
        </div>
      )}
    </article>
  );
};
