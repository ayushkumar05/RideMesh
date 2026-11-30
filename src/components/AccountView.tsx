import React from 'react';
import {
  Briefcase,
  Check,
  CheckCircle2,
  Globe,
  Home,
  Moon,
  Plane,
  ShieldAlert,
  Sun,
  User,
} from 'lucide-react';
import { t } from '../data/i18n';
import { COLOR_SCHEMES } from '../data/providers';
import type {
  CityId,
  ColorSchemeId,
  Language,
  ProfileMode,
  SavedPlace,
  ThemeMode,
} from '../types/mobility';

interface AccountViewProps {
  cityId: CityId;
  lang: Language;
  onLangChange: (lang: Language) => void;
  profile: ProfileMode;
  onProfileChange: (p: ProfileMode) => void;
  themeMode: ThemeMode;
  onThemeChange: (m: ThemeMode) => void;
  colorScheme: ColorSchemeId;
  onColorSchemeChange: (s: ColorSchemeId) => void;
  savedPlaces: SavedPlace[];
  isFullDesktop: boolean;
  onQuickRideToPlace: (landmarkId: string) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  cityId,
  lang,
  onLangChange,
  profile,
  onProfileChange,
  themeMode,
  onThemeChange,
  colorScheme,
  onColorSchemeChange,
  savedPlaces,
  isFullDesktop,
  onQuickRideToPlace,
}) => {
  const cityPlaces = savedPlaces.filter((p) => p.cityId === cityId);

  return (
    <div className={isFullDesktop ? 'space-y-5' : 'p-4 pb-24 space-y-5'}>
      {/* Profile Identity Header */}
      <section className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-display font-bold text-[var(--text-primary)] truncate">
              Alex Chen
            </h1>
            <p className="text-xs text-[var(--text-muted)] truncate">
              alex.chen@acmecapital.hk · 4.96 ★
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xs font-semibold text-[var(--accent)]">
            {profile === 'corporate'
              ? 'ACME Capital'
              : profile === 'mobility_pass'
                ? 'Pro Member'
                : lang === 'zh-HK'
                  ? '個人帳戶'
                  : 'Personal'}
          </div>
        </div>
      </section>

      {/* Active Rider Profile Mode Switcher */}
      <section className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
        <div className="text-xs font-semibold text-[var(--text-secondary)]">
          {t(lang, 'profileModeLabel')}
        </div>
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
          {(
            [
              { id: 'personal', key: 'profilePersonal' },
              { id: 'mobility_pass', key: 'profilePass' },
              { id: 'corporate', key: 'profileCorporate' },
            ] as { id: ProfileMode; key: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onProfileChange(item.id)}
              className={`min-h-[38px] px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer truncate ${
                profile === item.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t(lang, item.key)}
            </button>
          ))}
        </div>
      </section>

      {/* ACME Capital Corporate Travel Policy Panel */}
      <section className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="text-sm font-display font-bold text-[var(--text-primary)]">
              {t(lang, 'corpPolicyTitle')}
            </h2>
          </div>
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            SAP Concur Synced
          </span>
        </div>

        {/* Monthly spend progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">{t(lang, 'corpMonthlyBudget')}</span>
            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
              HK$1,420 / HK$4,500
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div className="h-full w-[32%] rounded-full bg-[var(--accent)]" />
          </div>
        </div>

        <div className="space-y-2 pt-1 text-xs">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-2 text-emerald-950 dark:text-emerald-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">
                {lang === 'zh-HK' ? '免批自動報銷：' : 'In-Policy Auto-Expense: '}
              </span>
              SynCab, Joie EV, TADA, Green NT &amp; Blue Lantau Taxis sync automatically to Concur.
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-amber-950 dark:text-amber-100">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">
                {lang === 'zh-HK' ? '行政車型限制：' : 'Executive Tier Gate: '}
              </span>
              Uber Black &amp; Uber Exec require VP Approval prior to 22:00 local time.
            </div>
          </div>
        </div>
      </section>

      {/* Saved Places */}
      <section className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
        <h2 className="text-xs font-semibold text-[var(--text-secondary)]">
          {t(lang, 'savedPlacesTitle')}
        </h2>
        <div className="divide-y divide-[var(--border-subtle)]">
          {cityPlaces.map((sp) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => onQuickRideToPlace(sp.landmarkId)}
              className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-85 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {sp.id === 'home' ? (
                  <Home className="w-4 h-4 text-[var(--accent)] shrink-0" />
                ) : sp.id === 'work' ? (
                  <Briefcase className="w-4 h-4 text-[var(--accent)] shrink-0" />
                ) : (
                  <Plane className="w-4 h-4 text-[var(--accent)] shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    {sp.label[lang]}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    {sp.address[lang]}
                  </div>
                </div>
              </div>
              <span className="text-xs font-semibold text-[var(--accent)] whitespace-nowrap">
                {lang === 'zh-HK' ? '叫車' : 'Ride'}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Language & Multi-Scheme Appearance */}
      <section className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
        {/* Language */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            <Globe className="w-4 h-4 text-[var(--accent)]" />
            <span>{t(lang, 'languageLabel')}</span>
          </div>
          <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-subtle)]">
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`min-h-[32px] px-3 rounded-md text-xs font-semibold cursor-pointer ${
                lang === 'en'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLangChange('zh-HK')}
              className={`min-h-[32px] px-3 rounded-md text-xs font-semibold cursor-pointer ${
                lang === 'zh-HK'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              繁體中文
            </button>
          </div>
        </div>

        {/* Light / Dark */}
        <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
          <div className="text-xs font-semibold text-[var(--text-secondary)]">
            {t(lang, 'appearanceTitle')}
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[var(--bg-subtle)]">
            <button
              type="button"
              onClick={() => onThemeChange('light')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                themeMode === 'light'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>{t(lang, 'lightMode')}</span>
            </button>
            <button
              type="button"
              onClick={() => onThemeChange('dark')}
              className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                themeMode === 'dark'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>{t(lang, 'darkMode')}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {COLOR_SCHEMES.map((scheme) => {
              const active = colorScheme === scheme.id;
              const swatch = themeMode === 'dark' ? scheme.swatchDark : scheme.swatchLight;
              return (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => onColorSchemeChange(scheme.id)}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {scheme.name[lang]}
                    </span>
                  </div>
                  {active && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
