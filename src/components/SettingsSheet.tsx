import React from 'react';
import { Check, Moon, Receipt, Sun, X } from 'lucide-react';
import { t } from '../data/i18n';
import { COLOR_SCHEMES } from '../data/providers';
import type { ColorSchemeId, Language, ThemeMode, TripReceipt } from '../types/mobility';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  themeMode: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  colorScheme: ColorSchemeId;
  onColorSchemeChange: (scheme: ColorSchemeId) => void;
  receipts: TripReceipt[];
  presentation?: 'sheet' | 'dialog';
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  open,
  onClose,
  lang,
  themeMode,
  onThemeChange,
  colorScheme,
  onColorSchemeChange,
  receipts,
  presentation = 'sheet',
}) => {
  if (!open) return null;

  const isDialog = presentation === 'dialog';

  return (
    <div
      className={
        isDialog
          ? 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]'
          : 'absolute inset-0 z-50 flex flex-col justify-end bg-black/50 backdrop-blur-[2px]'
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full bg-[var(--bg-surface)] flex flex-col animate-sheet shadow-2xl overflow-hidden ${
          isDialog
            ? 'max-w-[460px] max-h-[86vh] rounded-2xl border border-[var(--border-strong)]'
            : 'max-h-[86%] rounded-t-3xl border-t border-[var(--border-subtle)]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'settingsTitle')}
      >
        {!isDialog && (
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
          </div>
        )}

        {/* Header */}
        <div className="px-5 py-2.5 flex items-center justify-between border-b border-[var(--border-subtle)]">
          <h2 className="text-base font-display font-bold text-[var(--text-primary)]">
            {t(lang, 'settingsTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-5 overflow-y-auto thin-scroll space-y-5">
          {/* Light / Dark Mode Switch */}
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
              {t(lang, 'themeLabel')}
            </div>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-subtle)]">
              <button
                type="button"
                onClick={() => onThemeChange('light')}
                className={`min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  themeMode === 'light'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>{t(lang, 'lightMode')}</span>
              </button>
              <button
                type="button"
                onClick={() => onThemeChange('dark')}
                className={`min-h-[42px] rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  themeMode === 'dark'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>{t(lang, 'darkMode')}</span>
              </button>
            </div>
          </div>

          {/* Color Scheme Picker */}
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
              {t(lang, 'colorSchemeLabel')}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {COLOR_SCHEMES.map((scheme) => {
                const isActive = colorScheme === scheme.id;
                const swatch = themeMode === 'dark' ? scheme.swatchDark : scheme.swatchLight;
                return (
                  <button
                    key={scheme.id}
                    type="button"
                    onClick={() => onColorSchemeChange(scheme.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="w-5 h-5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: swatch }}
                      />
                      {isActive && <Check className="w-4 h-4 text-[var(--accent)]" />}
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)] mt-2">
                      {scheme.name[lang]}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5 leading-snug">
                      {scheme.description[lang]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Logged Trip Receipts */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                {t(lang, 'recentReceipts')}
              </span>
              <span className="text-xs font-mono-num text-[var(--text-muted)]">
                {receipts.length}
              </span>
            </div>

            {receipts.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-[var(--border-strong)] text-xs text-[var(--text-muted)] text-center">
                {t(lang, 'noReceipts')}
              </div>
            ) : (
              <div className="space-y-2">
                {receipts.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                        <Receipt className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                        <span className="truncate">{rec.providerName}</span>
                        <span className="text-[var(--text-muted)]">·</span>
                        <span className="font-normal text-[var(--text-muted)]">{rec.timestamp}</span>
                      </div>
                      <div className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                        {rec.routeLabel}
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        {rec.paymentLabel}
                        {rec.corporateExpensed && (
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {' '}
                            · Concur Auto-Expensed
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs font-mono-num font-bold text-[var(--text-primary)] whitespace-nowrap shrink-0">
                      {rec.amountFormatted}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
