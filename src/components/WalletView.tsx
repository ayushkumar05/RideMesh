import React from 'react';
import {
  Check,
  CreditCard,
  Crown,
  Globe,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { t } from '../data/i18n';
import { CITIES } from '../data/providers';
import type {
  CityId,
  CurrencyCode,
  Language,
  PaymentRail,
  ProfileMode,
} from '../types/mobility';

interface WalletViewProps {
  cityId: CityId;
  currency: CurrencyCode;
  lang: Language;
  profile: ProfileMode;
  paymentRails: PaymentRail[];
  selectedRailId: string;
  fxSecondsLeft: number;
  isFullDesktop: boolean;
  onSelectRail: (id: string) => void;
  onToggleCurrencyUsd: () => void;
  onRefreshFx: () => void;
  onToggleMobilityPass: () => void;
}

export const WalletView: React.FC<WalletViewProps> = ({
  cityId,
  currency,
  lang,
  profile,
  paymentRails,
  selectedRailId,
  fxSecondsLeft,
  isFullDesktop,
  onSelectRail,
  onToggleCurrencyUsd,
  onRefreshFx,
  onToggleMobilityPass,
}) => {
  const cityConfig = CITIES[cityId];
  const isPassActive = profile === 'mobility_pass';
  const isUsdActive = currency === 'USD' && cityConfig.nativeCurrency !== 'USD';

  return (
    <div className={isFullDesktop ? 'space-y-5' : 'p-4 pb-24 space-y-5'}>
      <h1 className="text-lg font-display font-bold text-[var(--text-primary)]">
        {t(lang, 'walletTitle')}
      </h1>

      {/* Mobility Pass (Pro) Membership Card */}
      <section className="p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--accent-border)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-display font-bold text-[var(--text-primary)]">
                {isPassActive ? t(lang, 'passActive') : t(lang, 'passInactive')}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                {lang === 'zh-HK'
                  ? '自動 3 秒補單保障 · 每次本地車隊直訂即減 HK$8 · 零平台費'
                  : '3s Auto-Rebook fallback · HK$8 native fleet credit per ride · 0% platform fee'}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xs text-[var(--text-muted)]">{t(lang, 'monthlySaved')}</div>
            <div className="text-base font-mono-num font-bold text-emerald-700 dark:text-emerald-400">
              {cityId === 'hk' ? 'HK$168' : cityId === 'sg' ? 'S$32' : '£24'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="font-medium text-[var(--text-primary)]">
              {lang === 'zh-HK' ? '司機取消自動補派' : 'Auto-Rebook Default ON'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="font-medium text-[var(--text-primary)]">
              {lang === 'zh-HK' ? '優先純電車隊派單' : 'Priority EV Dispatch'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMobilityPass}
          className={`w-full min-h-[42px] rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            isPassActive
              ? 'bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] border border-[var(--border-strong)]'
              : 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)]'
          }`}
        >
          {isPassActive ? t(lang, 'passToggleOff') : t(lang, 'passToggleOn')}
        </button>
      </section>

      {/* Regional Payment Rails */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-semibold text-[var(--text-secondary)]">
            {t(lang, 'paymentRail')} · {cityConfig.name[lang]}
          </h2>
          <span className="text-xs font-mono-num text-[var(--text-muted)]">
            {cityConfig.nativeCurrency}
          </span>
        </div>

        <div className="space-y-2">
          {paymentRails.map((rail) => {
            const active = rail.id === selectedRailId;
            return (
              <button
                key={rail.id}
                type="button"
                onClick={() => onSelectRail(rail.id)}
                className={`w-full min-h-[58px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CreditCard
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {rail.label[lang]}
                      </span>
                      {rail.zeroFeeTag && (
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          · {rail.zeroFeeTag[lang]}
                        </span>
                      )}
                      {rail.supportsFxLock && (
                        <span className="text-xs text-[var(--accent)] font-medium">
                          · {lang === 'zh-HK' ? '支援鎖匯' : 'FX Lock Ready'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                      {rail.subtitle[lang]}
                    </div>
                  </div>
                </div>

                <span
                  className={`text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                    active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {active ? t(lang, 'defaultRail') : t(lang, 'setDefault')}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* International Tourist FX Rate Lock Card */}
      <section className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Globe className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {t(lang, 'fxCardTitle')}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                {t(lang, 'fxCardSub')}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isUsdActive}
            onClick={onToggleCurrencyUsd}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
              isUsdActive ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                isUsdActive ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="px-3 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
          <span className="font-mono-num font-semibold text-[var(--text-primary)]">
            {cityConfig.fxDisplayRate}
          </span>
          {isUsdActive ? (
            <div className="flex items-center gap-2">
              <span className="font-mono-num font-bold text-[var(--accent)]">
                {t(lang, 'fxLocked')} · {fxSecondsLeft}s
              </span>
              <button
                type="button"
                onClick={onRefreshFx}
                aria-label={t(lang, 'refreshFx')}
                className="p-1 rounded-md hover:bg-[var(--bg-subtle)] text-[var(--accent)] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <span className="text-[var(--text-muted)]">
              {lang === 'zh-HK'
                ? `現正以 ${cityConfig.nativeCurrency} 顯示`
                : `Displaying ${cityConfig.nativeCurrency}`}
            </span>
          )}
        </div>
      </section>
    </div>
  );
};
