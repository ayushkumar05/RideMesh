import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  ExternalLink,
  Globe,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { t } from '../data/i18n';
import { buildUniversalDeepLink, formatQuoteRange } from '../logic/aggregator';
import type {
  CityId,
  CurrencyCode,
  Language,
  NormalizedQuote,
  ProfileMode,
} from '../types/mobility';

export type DeepLinkPhase = 'preview' | 'launching' | 'returned';

interface DeepLinkSheetProps {
  quote: NormalizedQuote | null;
  fallbackNativeQuote: NormalizedQuote | null;
  phase: DeepLinkPhase;
  onPhaseChange: (phase: DeepLinkPhase) => void;
  cityId: CityId;
  currency: CurrencyCode;
  lang: Language;
  profile: ProfileMode;
  originLabel: string;
  destinationLabel: string;
  presentation?: 'sheet' | 'dialog';
  onClose: () => void;
  onLogExternalReceipt: () => void;
  onBookNativeFallback: (nativeQuote: NormalizedQuote) => void;
}

export const DeepLinkSheet: React.FC<DeepLinkSheetProps> = ({
  quote,
  fallbackNativeQuote,
  phase,
  onPhaseChange,
  cityId,
  currency,
  lang,
  profile,
  originLabel,
  destinationLabel,
  presentation = 'sheet',
  onClose,
  onLogExternalReceipt,
  onBookNativeFallback,
}) => {
  const [appNotInstalled, setAppNotInstalled] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!quote) return null;

  const { universalUrl, webFallbackUrl, clickId } = buildUniversalDeepLink(
    quote,
    originLabel,
    destinationLabel
  );
  const activeUrl = appNotInstalled ? webFallbackUrl : universalUrl;
  const priceText = formatQuoteRange(quote, cityId, currency);
  const isVpRequired = profile === 'corporate' && quote.corporatePolicy.status === 'vp_approval';
  const isDialog = presentation === 'dialog';

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(activeUrl).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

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
        aria-label={t(lang, 'handoffTitle')}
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
              {phase === 'returned' ? t(lang, 'returnTitle') : t(lang, 'handoffTitle')}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {quote.provider.name[lang]} · {priceText}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close deep-link sheet"
            className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PHASE 1: Universal Link Preview */}
        {phase === 'preview' && (
          <>
            <div className="p-5 overflow-y-auto thin-scroll space-y-4">
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {t(lang, 'handoffSubtitle')}
              </p>

              {isVpRequired && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{t(lang, 'vpApprovalWarning')}</span>
                </div>
              )}

              {/* Pre-filled Parameters Breakdown */}
              <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">pickup</span>
                  <span className="font-medium text-[var(--text-primary)] truncate max-w-[220px]">
                    {originLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">dropoff</span>
                  <span className="font-medium text-[var(--text-primary)] truncate max-w-[220px]">
                    {destinationLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">product_id</span>
                  <span className="font-mono-num text-[var(--text-primary)]">
                    {quote.provider.productId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--text-muted)]">affiliate_click_id</span>
                  <span className="font-mono-num text-[var(--accent)] font-medium">
                    {clickId}
                  </span>
                </div>
              </div>

              {/* Generated URL Box */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    {t(lang, 'generatedUrl')}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? t(lang, 'copied') : t(lang, 'copyUrl')}</span>
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] font-mono-num text-xs text-[var(--text-secondary)] break-all leading-relaxed">
                  {activeUrl}
                </div>
              </div>

              {/* App Not Installed Toggle */}
              <div className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Globe className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  <span className="text-xs font-medium text-[var(--text-primary)] leading-snug">
                    {t(lang, 'appNotInstalledToggle')}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={appNotInstalled}
                  onClick={() => setAppNotInstalled((v) => !v)}
                  className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                    appNotInstalled ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      appNotInstalled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="p-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => onPhaseChange('launching')}
                className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>
                  {t(lang, 'launchPartner')} {quote.provider.name[lang]}
                </span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {/* PHASE 2: Simulated Launching Partner App / Store Bridge */}
        {phase === 'launching' && (
          <div className="p-6 space-y-5 text-center">
            <div
              className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-white font-display font-bold text-xl shadow-md"
              style={{ backgroundColor: quote.provider.accentHex }}
            >
              {quote.provider.badgeCode}
            </div>

            {appNotInstalled ? (
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <Smartphone className="w-4 h-4" />
                  <span>{t(lang, 'storeBridgeTitle')}</span>
                </div>
                <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                  {quote.provider.name[lang]} Mobile Web Bridge
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-[300px] mx-auto">
                  {t(lang, 'storeBridgeDesc')}
                </p>
                <div className="pt-2 flex items-center justify-center gap-2 text-xs font-mono-num text-[var(--text-muted)]">
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[260px]">{webFallbackUrl}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                  {t(lang, 'launchingApp')} {quote.provider.name[lang]}...
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-[290px] mx-auto">
                  {t(lang, 'launchingSub')}
                </p>
                <div className="w-40 h-1.5 rounded-full bg-[var(--bg-subtle)] mx-auto overflow-hidden mt-3">
                  <div className="w-2/3 h-full rounded-full bg-[var(--accent)] shimmer-bar" />
                </div>
              </div>
            )}

            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() => onPhaseChange('returned')}
                className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t(lang, 'simulateReturn')}</span>
              </button>
              <button
                type="button"
                onClick={() => onPhaseChange('preview')}
                className="w-full min-h-[40px] rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                {lang === 'zh-HK' ? '返回連結預覽' : 'Back to Universal Link preview'}
              </button>
            </div>
          </div>
        )}

        {/* PHASE 3: Post-Return Recovery Bottom Sheet */}
        {phase === 'returned' && (
          <div className="p-5 space-y-4">
            <div className="p-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-1.5">
              <div className="text-sm font-display font-bold text-[var(--text-primary)]">
                {t(lang, 'returnQuestion')} {quote.provider.name[lang]}?
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {originLabel} → {destinationLabel} ({priceText})
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onLogExternalReceipt}
                className="w-full min-h-[46px] px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t(lang, 'yesLogReceipt')}</span>
              </button>

              {fallbackNativeQuote && (
                <button
                  type="button"
                  onClick={() => onBookNativeFallback(fallbackNativeQuote)}
                  className="w-full min-h-[50px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>
                    {t(lang, 'noBookNativePrefix')} {fallbackNativeQuote.provider.name[lang]}{' '}
                    {t(lang, 'noBookNativeSuffix')}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
