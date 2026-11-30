import React from 'react';
import {
  Check,
  CreditCard,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { t } from '../data/i18n';
import { formatQuoteRange } from '../logic/aggregator';
import type {
  CityId,
  CurrencyCode,
  Language,
  NormalizedQuote,
  PaymentRail,
  ProfileMode,
} from '../types/mobility';

interface NativeCheckoutSheetProps {
  quote: NormalizedQuote | null;
  cityId: CityId;
  currency: CurrencyCode;
  lang: Language;
  profile: ProfileMode;
  paymentRails: PaymentRail[];
  selectedRailId: string;
  onSelectRail: (id: string) => void;
  autoRebook: boolean;
  onToggleAutoRebook: (val: boolean) => void;
  fxSecondsLeft: number;
  originLabel: string;
  destinationLabel: string;
  presentation?: 'sheet' | 'dialog';
  onClose: () => void;
  onConfirm: () => void;
}

export const NativeCheckoutSheet: React.FC<NativeCheckoutSheetProps> = ({
  quote,
  cityId,
  currency,
  lang,
  profile,
  paymentRails,
  selectedRailId,
  onSelectRail,
  autoRebook,
  onToggleAutoRebook,
  fxSecondsLeft,
  originLabel,
  destinationLabel,
  presentation = 'sheet',
  onClose,
  onConfirm,
}) => {
  if (!quote) return null;

  const isMetered = quote.provider.pricingModel === 'metered_range';
  const isVpRequired = profile === 'corporate' && quote.corporatePolicy.status === 'vp_approval';
  const priceText = formatQuoteRange(quote, cityId, currency);
  const isUsdLock = currency === 'USD' && cityId === 'hk';
  const isDialog = presentation === 'dialog';

  return (
    <div
      className={
        isDialog
          ? 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]'
          : 'absolute inset-0 z-40 flex flex-col justify-end bg-black/50 backdrop-blur-[2px]'
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full bg-[var(--bg-surface)] flex flex-col animate-sheet shadow-2xl overflow-hidden ${
          isDialog
            ? 'max-w-[480px] max-h-[88vh] rounded-2xl border border-[var(--border-strong)]'
            : 'max-h-[88%] rounded-t-3xl border-t border-[var(--border-subtle)]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'checkoutTitle')}
      >
        {!isDialog && (
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
          </div>
        )}

        {/* Header */}
        <div className="px-5 py-2.5 flex items-center justify-between border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
              {t(lang, 'checkoutTitle')}
            </h2>
            <p className="text-xs text-[var(--text-muted)] truncate max-w-[280px]">
              {originLabel} → {destinationLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-5 overflow-y-auto thin-scroll space-y-4">
          {/* Selected Provider Summary */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-xs text-white shrink-0"
                style={{ backgroundColor: quote.provider.accentHex }}
              >
                {quote.provider.badgeCode}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-display font-bold text-[var(--text-primary)] truncate">
                  {quote.provider.name[lang]}
                </div>
                <div className="text-xs text-[var(--text-secondary)] truncate">
                  {quote.provider.vehicleLabel[lang]}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-base font-mono-num font-bold text-[var(--text-primary)]">
                {priceText}
              </div>
              <div className="text-xs font-mono-num text-[var(--text-muted)]">
                ETA {quote.etaMin} {lang === 'zh-HK' ? '分鐘' : 'min'}
              </div>
            </div>
          </div>

          {/* Pre-Auth Hold vs Exact Upfront Notice */}
          <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-start gap-2.5 text-xs text-[var(--text-primary)] leading-relaxed">
            <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">
                {isMetered
                  ? lang === 'zh-HK'
                    ? '跳錶預授權鎖定：'
                    : 'Metered Pre-Auth Hold: '
                  : lang === 'zh-HK'
                    ? '一口價即時扣款：'
                    : 'Exact Upfront Charge: '}
              </span>
              <span className="text-[var(--text-secondary)]">
                {isMetered ? t(lang, 'preAuthNotice') : t(lang, 'upfrontNotice')}
              </span>
            </div>
          </div>

          {/* Corporate Policy Notice */}
          {profile === 'corporate' && (
            <div
              className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs leading-relaxed ${
                isVpRequired
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              }`}
            >
              {isVpRequired ? (
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>
                {isVpRequired
                  ? t(lang, 'vpApprovalWarning')
                  : quote.corporatePolicy.label[lang]}
              </span>
            </div>
          )}

          {/* Payment Rail Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {t(lang, 'paymentRail')}
              </span>
              {isUsdLock && (
                <span className="text-xs font-mono-num text-[var(--accent)] font-medium">
                  USD FX Lock · {fxSecondsLeft}s
                </span>
              )}
            </div>
            <div className="space-y-2">
              {paymentRails.map((rail) => {
                const selected = rail.id === selectedRailId;
                return (
                  <button
                    key={rail.id}
                    type="button"
                    onClick={() => onSelectRail(rail.id)}
                    className={`w-full min-h-[52px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CreditCard
                        className={`w-4 h-4 shrink-0 ${
                          selected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {rail.label[lang]}
                          </span>
                          {rail.zeroFeeTag && (
                            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                              · {rail.zeroFeeTag[lang]}
                            </span>
                          )}
                          {isUsdLock && rail.supportsFxLock && (
                            <span className="text-xs font-medium text-[var(--accent)]">
                              · {lang === 'zh-HK' ? '國際鎖匯' : 'Intl FX Lock'}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">
                          {rail.subtitle[lang]}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-strong)]'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-Rebook Toggle */}
          <div className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <RefreshCw className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {t(lang, 'autoRebookTitle')}
                  </span>
                  {profile === 'mobility_pass' && (
                    <span className="text-xs text-[var(--accent)] font-medium">
                      · {t(lang, 'passIncluded')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                  {t(lang, 'autoRebookDesc')}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoRebook}
              onClick={() => onToggleAutoRebook(!autoRebook)}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                autoRebook ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  autoRebook ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Sticky Bottom CTA */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={onConfirm}
            className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>
              {isVpRequired ? t(lang, 'vpProceedAnyway') : t(lang, 'confirmBooking')}
            </span>
            <span className="font-mono-num">· {priceText}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
