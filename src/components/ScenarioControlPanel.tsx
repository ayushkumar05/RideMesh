import React from 'react';
import {
  Activity,
  AlertTriangle,
  CloudRain,
  Globe,
  Moon,
  Palette,
  PanelRightClose,
  RotateCcw,
  Sliders,
  Sun,
  Zap,
} from 'lucide-react';
import { t } from '../data/i18n';
import { COLOR_SCHEMES } from '../data/providers';
import type {
  CityId,
  ColorSchemeId,
  CurrencyCode,
  FaultMode,
  Language,
  ThemeMode,
  WeatherCondition,
} from '../types/mobility';

interface ScenarioControlPanelProps {
  lang: Language;
  weather: WeatherCondition;
  onWeatherChange: (w: WeatherCondition) => void;
  faultMode: FaultMode;
  onFaultModeChange: (f: FaultMode) => void;
  cityId: CityId;
  currency: CurrencyCode;
  onSelectCityPreset: (city: CityId, currency: CurrencyCode) => void;
  themeMode: ThemeMode;
  onThemeChange: (m: ThemeMode) => void;
  colorScheme: ColorSchemeId;
  onColorSchemeChange: (s: ColorSchemeId) => void;
  onTriggerCancelDemo: () => void;
  onTriggerDeepLinkReturnDemo: () => void;
  onCollapse?: () => void;
  isMobileDrawer?: boolean;
}

export const ScenarioControlPanel: React.FC<ScenarioControlPanelProps> = ({
  lang,
  weather,
  onWeatherChange,
  faultMode,
  onFaultModeChange,
  cityId,
  currency,
  onSelectCityPreset,
  themeMode,
  onThemeChange,
  colorScheme,
  onColorSchemeChange,
  onTriggerCancelDemo,
  onTriggerDeepLinkReturnDemo,
  onCollapse,
  isMobileDrawer = false,
}) => {
  const weatherOptions: { id: WeatherCondition; label: string; desc: string }[] = [
    {
      id: 'normal',
      label: t(lang, 'weatherNormal'),
      desc: lang === 'zh-HK' ? '標準車費及正常隧道費' : 'Baseline fares & standard tolls',
    },
    {
      id: 'evening_peak',
      label: t(lang, 'weatherPeak'),
      desc: lang === 'zh-HK' ? '網約車 1.25× 加價 · 繁忙隧道費' : '1.25× TNC surge · Peak tunnel toll',
    },
    {
      id: 'rainstorm_t3',
      label: t(lang, 'weatherRainstorm'),
      desc: lang === 'zh-HK' ? '網約車高達 1.9× · 的士等候時間延長' : 'Up to 1.9× surge · Taxi scarcity ETA',
    },
  ];

  const faultOptions: { id: FaultMode; label: string }[] = [
    { id: 'healthy', label: t(lang, 'faultHealthy') },
    { id: 'timeout_didi', label: t(lang, 'faultTimeout') },
    { id: 'circuit_breaker', label: t(lang, 'faultCircuit') },
  ];

  const cityPresets: {
    key: string;
    city: CityId;
    curr: CurrencyCode;
    label: string;
  }[] = [
    { key: 'hk-hkd', city: 'hk', curr: 'HKD', label: t(lang, 'cityHkHkd') },
    { key: 'hk-usd', city: 'hk', curr: 'USD', label: t(lang, 'cityHkUsd') },
    { key: 'sg-sgd', city: 'sg', curr: 'SGD', label: t(lang, 'citySg') },
    { key: 'uk-gbp', city: 'uk', curr: 'GBP', label: t(lang, 'cityUk') },
  ];

  return (
    <aside
      className={`flex flex-col bg-[var(--bg-surface)] text-[var(--text-primary)] ${
        isMobileDrawer
          ? 'w-full h-full'
          : 'w-[360px] shrink-0 rounded-2xl border border-[var(--border-subtle)] shadow-sm max-h-[820px]'
      }`}
      aria-label={t(lang, 'controlPanelTitle')}
    >
      {/* Header */}
      {isMobileDrawer ? (
        <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60">
          <p className="text-xs text-[var(--text-muted)] leading-snug">
            {t(lang, 'controlPanelSub')}
          </p>
        </div>
      ) : (
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
                {t(lang, 'controlPanelTitle')}
              </h2>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-snug">
              {t(lang, 'controlPanelSub')}
            </p>
          </div>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label={t(lang, 'collapsePanel')}
              className="p-2 -mr-1.5 -mt-1 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <PanelRightClose className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Controls */}
      <div className="p-5 overflow-y-auto thin-scroll space-y-5 flex-1">
        {/* 1. Weather & Demand */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <CloudRain className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t(lang, 'weatherSection')}</span>
          </div>
          <div className="space-y-1.5">
            {weatherOptions.map((opt) => {
              const active = weather === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onWeatherChange(opt.id)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    {opt.label}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Network & Resilience Fault Injection */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Activity className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t(lang, 'faultSection')}</span>
          </div>
          <div className="space-y-1.5">
            {faultOptions.map((opt) => {
              const active = faultMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onFaultModeChange(opt.id)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? opt.id === 'healthy'
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-semibold'
                        : 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100 font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. City & Currency Mode */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Globe className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t(lang, 'citySection')}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {cityPresets.map((preset) => {
              const active = cityId === preset.city && currency === preset.curr;
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => onSelectCityPreset(preset.city, preset.curr)}
                  className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-xs font-medium text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Live Trip Shortcuts */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            <Zap className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t(lang, 'shortcutsSection')}</span>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={onTriggerCancelDemo}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-amber-950/35 hover:bg-amber-100 dark:hover:bg-amber-900/45 text-amber-950 dark:text-amber-100 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{t(lang, 'shortcutCancel')}</span>
            </button>

            <button
              type="button"
              onClick={onTriggerDeepLinkReturnDemo}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-[var(--text-primary)] text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0 text-[var(--accent)]" />
              <span>{t(lang, 'shortcutDeepLink')}</span>
            </button>
          </div>
        </section>

        {/* 5. Quick Theme & Color Scheme */}
        <section className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <Palette className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{t(lang, 'themeSection')}</span>
            </div>
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => onThemeChange('light')}
                aria-label="Light mode"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  themeMode === 'light'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onThemeChange('dark')}
                aria-label="Dark mode"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  themeMode === 'dark'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {COLOR_SCHEMES.map((scheme) => {
              const active = colorScheme === scheme.id;
              const swatch = themeMode === 'dark' ? scheme.swatchDark : scheme.swatchLight;
              return (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => onColorSchemeChange(scheme.id)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border flex items-center gap-2 text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
                    style={{ backgroundColor: swatch }}
                  />
                  <span className="truncate">{scheme.name[lang]}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </aside>
  );
};
