import React, { useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plane,
  Receipt,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { t } from '../data/i18n';
import type { Language, ScheduledRide, TripReceipt } from '../types/mobility';

type ActivityFilter = 'all' | 'upcoming' | 'completed' | 'corporate';

interface ActivityViewProps {
  lang: Language;
  scheduledRides: ScheduledRide[];
  receipts: TripReceipt[];
  initialFilter?: ActivityFilter;
  isFullDesktop: boolean;
  onRebookCorridor: (corridorId?: string, routeLabel?: string) => void;
  onCancelScheduled: (id: string) => void;
  onOpenSchedulePlanner: () => void;
}

export const ActivityView: React.FC<ActivityViewProps> = ({
  lang,
  scheduledRides,
  receipts,
  initialFilter = 'all',
  isFullDesktop,
  onRebookCorridor,
  onCancelScheduled,
  onOpenSchedulePlanner,
}) => {
  const [filter, setFilter] = useState<ActivityFilter>(initialFilter);
  const [expandedReceiptId, setExpandedReceiptId] = useState<string | null>(null);

  const activeUpcoming = scheduledRides.filter((s) => s.status === 'confirmed');
  const filteredUpcoming =
    filter === 'all' || filter === 'upcoming' ? activeUpcoming : [];
  const filteredReceipts =
    filter === 'upcoming'
      ? []
      : filter === 'corporate'
        ? receipts.filter((r) => r.corporateExpensed)
        : receipts;

  const isEmpty = filteredUpcoming.length === 0 && filteredReceipts.length === 0;

  return (
    <div className={isFullDesktop ? 'space-y-4' : 'p-4 pb-24 space-y-4'}>
      {/* Header + Quick Schedule Action */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-display font-bold text-[var(--text-primary)]">
          {t(lang, 'activityTitle')}
        </h1>
        <button
          type="button"
          onClick={onOpenSchedulePlanner}
          className="min-h-[34px] px-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <CalendarClock className="w-3.5 h-3.5" />
          <span>{t(lang, 'reserveNow')}</span>
        </button>
      </div>

      {/* Filter Segmented Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 thin-scroll">
        {(
          [
            { id: 'all', key: 'filterAll' },
            { id: 'upcoming', key: 'filterUpcoming' },
            { id: 'completed', key: 'filterCompleted' },
            { id: 'corporate', key: 'filterCorporate' },
          ] as { id: ActivityFilter; key: string }[]
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {t(lang, tab.key)}
              {tab.id === 'upcoming' && activeUpcoming.length > 0 && (
                <span className="ml-1 font-mono-num">({activeUpcoming.length})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Upcoming Scheduled Rides */}
      {filteredUpcoming.length > 0 && (
        <section className="space-y-2.5">
          <div className="text-xs font-semibold text-[var(--text-muted)] px-0.5">
            {t(lang, 'filterUpcoming')}
          </div>
          {filteredUpcoming.map((item) => (
            <article
              key={item.id}
              className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--accent-border)] space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    {item.flightNumber ? (
                      <Plane className="w-4 h-4" />
                    ) : (
                      <CalendarClock className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-mono-num font-semibold text-[var(--accent)]">
                      {item.dateLabel} · {item.timeLabel}
                      {item.flightNumber && ` · ${item.flightNumber}`}
                    </div>
                    <div className="text-sm font-display font-bold text-[var(--text-primary)] mt-0.5">
                      {item.originLabel} → {item.destinationLabel}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {item.preferredFleetName}
                      {item.terminalLabel ? ` · ${item.terminalLabel}` : ''}
                    </div>
                  </div>
                </div>
                <div className="text-xs font-mono-num font-bold text-[var(--text-primary)] whitespace-nowrap shrink-0">
                  {item.estimatedFare}
                </div>
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onCancelScheduled(item.id)}
                  className="min-h-[36px] px-2.5 -ml-1.5 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t(lang, 'cancelSchedule')}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRebookCorridor(
                      item.corridorId,
                      `${item.originLabel} → ${item.destinationLabel}`
                    )
                  }
                  className="min-h-[36px] px-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {t(lang, 'launchQuotes')}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Completed & Logged Receipts */}
      {filteredReceipts.length > 0 && (
        <section className="space-y-2.5">
          <div className="text-xs font-semibold text-[var(--text-muted)] px-0.5">
            {t(lang, 'filterCompleted')}
          </div>
          {filteredReceipts.map((rec) => {
            const expanded = expandedReceiptId === rec.id;
            return (
              <article
                key={rec.id}
                className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden"
              >
                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                        <Receipt className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                          <span>{rec.dateLabel ?? (lang === 'zh-HK' ? '今日' : 'Today')}</span>
                          <span>·</span>
                          <span className="font-mono-num">{rec.timestamp}</span>
                          <span>·</span>
                          <span>{rec.providerName}</span>
                        </div>
                        <div className="text-sm font-display font-bold text-[var(--text-primary)] mt-0.5 truncate">
                          {rec.routeLabel}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap text-xs text-[var(--text-muted)] mt-0.5">
                          <span>{rec.paymentLabel}</span>
                          {rec.corporateExpensed && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                <Briefcase className="w-3 h-3" />
                                Concur Auto-Expensed
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-sm font-mono-num font-bold text-[var(--text-primary)] whitespace-nowrap shrink-0">
                      {rec.amountFormatted}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedReceiptId((prev) => (prev === rec.id ? null : rec.id))
                      }
                      className="min-h-[34px] px-1.5 -ml-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>{expanded ? t(lang, 'hideDetails') : t(lang, 'priceDetails')}</span>
                      {expanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRebookCorridor(rec.corridorId, rec.routeLabel)}
                      className="min-h-[34px] px-3 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{t(lang, 'rebookRoute')}</span>
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="px-4 py-3 bg-[var(--bg-canvas)]/70 border-t border-[var(--border-subtle)] text-xs space-y-1.5 text-[var(--text-secondary)]">
                    <div className="flex justify-between gap-2">
                      <span>{lang === 'zh-HK' ? '預訂模式' : 'Booking Mode'}</span>
                      <span className="font-medium text-[var(--text-primary)]">
                        {rec.executionMode === 'native'
                          ? t(lang, 'nativeBadge')
                          : t(lang, 'deepLinkBadge')}
                      </span>
                    </div>
                    {rec.distanceKm && (
                      <div className="flex justify-between gap-2">
                        <span>{lang === 'zh-HK' ? '行程距離' : 'Trip Distance'}</span>
                        <span className="font-mono-num font-medium text-[var(--text-primary)]">
                          {rec.distanceKm.toFixed(1)} km
                        </span>
                      </div>
                    )}
                    {rec.tollNote && (
                      <div className="pt-1 text-[var(--text-muted)]">{rec.tollNote}</div>
                    )}
                    {rec.corporateExpensed && (
                      <div className="pt-1 inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t(lang, 'concurAutoExpensed')}</span>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Empty State */}
      {isEmpty && (
        <div className="p-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-center space-y-2.5">
          <p className="text-xs text-[var(--text-secondary)]">{t(lang, 'noActivity')}</p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="min-h-[38px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
          >
            {t(lang, 'filterAll')}
          </button>
        </div>
      )}
    </div>
  );
};
