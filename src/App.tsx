import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CloudRain,
  Edit3,
  Globe,
  Home,
  MapPin,
  Monitor,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sliders,
  Smartphone,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { AccountView } from './components/AccountView';
import { ActivityView } from './components/ActivityView';
import { CorridorMapSvg } from './components/CorridorMapSvg';
import { DeepLinkSheet, type DeepLinkPhase } from './components/DeepLinkSheet';
import { HomeHubView } from './components/HomeHubView';
import { LiveTrackingView } from './components/LiveTrackingView';
import { NativeCheckoutSheet } from './components/NativeCheckoutSheet';
import { QuoteCard } from './components/QuoteCard';
import { RideSearchView } from './components/RideSearchView';
import { ScenarioControlPanel } from './components/ScenarioControlPanel';
import { ScheduleRideView } from './components/ScheduleRideView';
import { SettingsSheet } from './components/SettingsSheet';
import { WalletView } from './components/WalletView';
import { t } from './data/i18n';
import {
  INITIAL_SAVED_PLACES,
  INITIAL_SCHEDULED_RIDES,
  SEEDED_RECEIPTS,
} from './data/places';
import { CITIES, CORRIDORS, PAYMENT_RAILS } from './data/providers';
import {
  buildNormalizedQuote,
  formatQuoteRange,
  getEligibleProviders,
  pickBackupNativeQuote,
  sortAndFilterQuotes,
} from './logic/aggregator';
import type {
  AppScreen,
  AppTab,
  CityId,
  ColorSchemeId,
  CurrencyCode,
  DispatchStage,
  FaultMode,
  Language,
  NormalizedQuote,
  ProfileMode,
  RouteCorridor,
  ScheduledRide,
  SortMode,
  ThemeMode,
  TripReceipt,
  VehicleTierFilter,
  WeatherCondition,
} from './types/mobility';

const TIER_FILTERS: { id: VehicleTierFilter; labelKey: string }[] = [
  { id: 'all', labelKey: 'tierAll' },
  { id: 'metered', labelKey: 'tierMetered' },
  { id: 'economy', labelKey: 'tierEconomy' },
  { id: 'ev', labelKey: 'tierEv' },
  { id: 'xl', labelKey: 'tierXl' },
  { id: 'wav', labelKey: 'tierWav' },
];

type DesktopViewMode = 'desktop' | 'mobile_frame';

export default function App() {
  // Responsive Viewport & Demo Mode State
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  const [desktopViewMode, setDesktopViewMode] = useState<DesktopViewMode>('desktop');

  // Multi-Screen Navigation State
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [activeScreen, setActiveScreen] = useState<AppScreen>('tab');
  const [searchPrefillLandmarkId, setSearchPrefillLandmarkId] = useState<string | null>(null);
  const [activityInitialFilter, setActivityInitialFilter] = useState<
    'all' | 'upcoming' | 'completed' | 'corporate'
  >('all');

  // Appearance & Localization
  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [colorScheme, setColorScheme] = useState<ColorSchemeId>('cobalt');
  const [lang, setLang] = useState<Language>('en');

  // City, Route & Context State
  const [cityId, setCityId] = useState<CityId>('hk');
  const [corridorId, setCorridorId] = useState<string>('hk-central-tst');
  const [currency, setCurrency] = useState<CurrencyCode>('HKD');
  const [profile, setProfile] = useState<ProfileMode>('personal');
  const [fxSecondsLeft, setFxSecondsLeft] = useState<number>(120);

  // Route Labels & Optional Intermediate Stop
  const [customOrigin, setCustomOrigin] = useState('');
  const [customDestination, setCustomDestination] = useState('');
  const [routeStopLabel, setRouteStopLabel] = useState('');
  const [customRouteVersion, setCustomRouteVersion] = useState(0);

  // Scenario Controls (Hidden behind Demo Controls button on load)
  const [weather, setWeather] = useState<WeatherCondition>('normal');
  const [faultMode, setFaultMode] = useState<FaultMode>('healthy');
  const [scenarioDrawerOpen, setScenarioDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Quote Sorting, Filtering & Scatter-Gather Streaming
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [tierFilter, setTierFilter] = useState<VehicleTierFilter>('all');
  const [arrivedProviderIds, setArrivedProviderIds] = useState<string[]>([]);
  const [isGathering, setIsGathering] = useState(false);

  // Dual-Mode Booking Flow State
  const [checkoutQuote, setCheckoutQuote] = useState<NormalizedQuote | null>(null);
  const [selectedRailId, setSelectedRailId] = useState<string>('octopus');
  const [autoRebook, setAutoRebook] = useState<boolean>(true);

  const [activeTrackingQuote, setActiveTrackingQuote] = useState<NormalizedQuote | null>(null);
  const [dispatchStage, setDispatchStage] = useState<DispatchStage>('pre_auth');
  const [rebookingState, setRebookingState] = useState<'idle' | 'countdown' | 'rebooked'>('idle');
  const [rebookCountdown, setRebookCountdown] = useState<number>(3);
  const [rebookTargetQuote, setRebookTargetQuote] = useState<NormalizedQuote | null>(null);

  const [deepLinkQuote, setDeepLinkQuote] = useState<NormalizedQuote | null>(null);
  const [deepLinkPhase, setDeepLinkPhase] = useState<DeepLinkPhase>('preview');

  // Saved Places, Scheduled Rides, Seeded + Live Receipts & Toast
  const [savedPlaces] = useState(INITIAL_SAVED_PLACES);
  const [scheduledRides, setScheduledRides] = useState<ScheduledRide[]>(INITIAL_SCHEDULED_RIDES);
  const [receipts, setReceipts] = useState<TripReceipt[]>(SEEDED_RECEIPTS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const rebookTimerRef = useRef<number | null>(null);

  // Track responsive desktop vs mobile viewport
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e: MediaQueryListEvent) => setIsDesktopViewport(e.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const isFullDesktopMode = isDesktopViewport && desktopViewMode === 'desktop';
  const overlayPresentation = isFullDesktopMode ? 'dialog' : 'sheet';

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  // Sync theme mode & color scheme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-scheme', colorScheme);
  }, [themeMode, colorScheme]);

  // Derived active corridor & city config
  const cityConfig = CITIES[cityId];
  const cityCorridors = useMemo(
    () => CORRIDORS.filter((c) => c.cityId === cityId),
    [cityId]
  );
  const activeCorridor = useMemo(
    () => CORRIDORS.find((c) => c.id === corridorId) ?? cityCorridors[0],
    [corridorId, cityCorridors]
  );

  const effectiveOrigin = customOrigin.trim() || activeCorridor.originShort[lang];
  const effectiveDestination = customDestination.trim() || activeCorridor.destinationShort[lang];

  const cityPaymentRails = useMemo(
    () => PAYMENT_RAILS.filter((r) => r.cityIds.includes(cityId)),
    [cityId]
  );

  const selectedPaymentRail = useMemo(
    () => cityPaymentRails.find((r) => r.id === selectedRailId) ?? cityPaymentRails[0],
    [cityPaymentRails, selectedRailId]
  );

  useEffect(() => {
    if (!cityPaymentRails.some((r) => r.id === selectedRailId)) {
      setSelectedRailId(cityPaymentRails[0]?.id ?? 'apple_pay');
    }
  }, [cityPaymentRails, selectedRailId]);

  useEffect(() => {
    if (profile === 'mobility_pass') {
      setAutoRebook(true);
    }
  }, [profile]);

  // Live 120s FX Rate Lock countdown when USD is active
  const isUsdLockActive = currency === 'USD' && cityConfig.nativeCurrency !== 'USD';
  useEffect(() => {
    if (!isUsdLockActive) return;
    setFxSecondsLeft(120);
    const interval = window.setInterval(() => {
      setFxSecondsLeft((prev) => (prev <= 1 ? 120 : prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isUsdLockActive, cityId]);

  // Compute all normalized quotes for active corridor & scenario
  const allEligibleQuotes = useMemo(() => {
    const eligible = getEligibleProviders(activeCorridor);
    return eligible.map((provider) =>
      buildNormalizedQuote(provider, {
        corridor: activeCorridor,
        weather,
        faultMode,
        profile,
      })
    );
  }, [activeCorridor, weather, faultMode, profile]);

  // Simulated Scatter-Gather progressive streaming (250ms fast fleets -> 1050ms TNCs)
  useEffect(() => {
    setArrivedProviderIds([]);
    setIsGathering(true);

    const timers: number[] = [];
    const sortedByLatency = [...allEligibleQuotes].sort(
      (a, b) => a.provider.latencyMs - b.provider.latencyMs
    );

    sortedByLatency.forEach((quote) => {
      const delay =
        quote.healthStatus === 'timeout_fallback'
          ? 1050
          : quote.provider.latencyMs;

      const timerId = window.setTimeout(() => {
        setArrivedProviderIds((prev) =>
          prev.includes(quote.provider.id) ? prev : [...prev, quote.provider.id]
        );
      }, delay);
      timers.push(timerId);
    });

    const maxLatency = Math.max(
      ...sortedByLatency.map((q) =>
        q.healthStatus === 'timeout_fallback' ? 1050 : q.provider.latencyMs
      ),
      350
    );

    const doneTimer = window.setTimeout(() => {
      setIsGathering(false);
    }, maxLatency + 60);
    timers.push(doneTimer);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [allEligibleQuotes, customRouteVersion]);

  const arrivedQuotes = useMemo(
    () => allEligibleQuotes.filter((q) => arrivedProviderIds.includes(q.provider.id)),
    [allEligibleQuotes, arrivedProviderIds]
  );

  const visibleQuotes = useMemo(
    () => sortAndFilterQuotes(arrivedQuotes, sortMode, tierFilter),
    [arrivedQuotes, sortMode, tierFilter]
  );

  const pendingStreamCount = Math.max(0, allEligibleQuotes.length - arrivedProviderIds.length);
  const activeStressCount = (weather !== 'normal' ? 1 : 0) + (faultMode !== 'healthy' ? 1 : 0);

  const fastestNativeQuote = useMemo(() => {
    const natives = allEligibleQuotes.filter(
      (q) => q.provider.executionMode === 'native' && q.healthStatus === 'live'
    );
    if (natives.length === 0) return null;
    const syncab = natives.find((n) => n.provider.id === 'hk-syncab');
    if (syncab) return syncab;
    return [...natives].sort((a, b) => a.etaMin - b.etaMin)[0];
  }, [allEligibleQuotes]);

  const activeBackupQuote = useMemo(() => {
    if (!activeTrackingQuote) return null;
    return pickBackupNativeQuote(activeTrackingQuote.provider.id, allEligibleQuotes);
  }, [activeTrackingQuote, allEligibleQuotes]);

  // Navigation & Route Handlers
  const navigateToTab = (tab: AppTab) => {
    setActiveTab(tab);
    setActiveScreen('tab');
    if (tab !== 'activity') setActivityInitialFilter('all');
  };

  const handleSelectCityPreset = (nextCity: CityId, nextCurrency: CurrencyCode) => {
    setCityId(nextCity);
    setCurrency(nextCurrency);
    setCorridorId(CITIES[nextCity].defaultCorridorId);
    setCustomOrigin('');
    setCustomDestination('');
    setRouteStopLabel('');
    setTierFilter('all');
    setCheckoutQuote(null);
    setDeepLinkQuote(null);
    setActiveTrackingQuote(null);
    setRebookingState('idle');
    if (activeScreen === 'tracking') {
      setActiveScreen('quotes');
    }
  };

  const handleSelectCorridorAndGoQuotes = (id: string) => {
    setCorridorId(id);
    setCustomOrigin('');
    setCustomDestination('');
    setRouteStopLabel('');
    setCustomRouteVersion((v) => v + 1);
    setActiveScreen('quotes');
  };

  const handleOpenSearch = (prefillLandmarkId?: string) => {
    setSearchPrefillLandmarkId(prefillLandmarkId ?? null);
    setActiveScreen('search');
  };

  const handleSearchProceed = (
    payload: {
      corridor: RouteCorridor;
      originLabel: string;
      destinationLabel: string;
      stopLabel: string;
    },
    target: 'quotes' | 'schedule'
  ) => {
    setCorridorId(payload.corridor.id);
    setCustomOrigin(payload.originLabel);
    setCustomDestination(payload.destinationLabel);
    setRouteStopLabel(payload.stopLabel);
    setCustomRouteVersion((v) => v + 1);
    setActiveScreen(target);
  };

  const handleConfirmSchedule = (reservation: ScheduledRide) => {
    setScheduledRides((prev) => [reservation, ...prev]);
    setActivityInitialFilter('upcoming');
    setActiveTab('activity');
    setActiveScreen('tab');
    showToast(
      lang === 'zh-HK'
        ? `已確認預約 ${reservation.dateLabel} ${reservation.timeLabel}（${reservation.preferredFleetName}）`
        : `Scheduled ${reservation.preferredFleetName} for ${reservation.dateLabel} at ${reservation.timeLabel}`
    );
  };

  const handleCancelScheduled = (id: string) => {
    setScheduledRides((prev) => prev.filter((item) => item.id !== id));
    showToast(lang === 'zh-HK' ? '已取消預約行程' : 'Scheduled reservation cancelled');
  };

  const handleRebookFromActivity = (targetCorridorId?: string) => {
    if (targetCorridorId) {
      const found = CORRIDORS.find((c) => c.id === targetCorridorId);
      if (found) {
        if (found.cityId !== cityId) {
          setCityId(found.cityId);
          setCurrency(CITIES[found.cityId].nativeCurrency);
        }
        setCorridorId(found.id);
      }
    }
    setCustomOrigin('');
    setCustomDestination('');
    setRouteStopLabel('');
    setTierFilter('all');
    setCustomRouteVersion((v) => v + 1);
    setActiveScreen('quotes');
  };

  const handleQuoteSelect = (quote: NormalizedQuote) => {
    if (quote.provider.executionMode === 'native') {
      setCheckoutQuote(quote);
    } else {
      setDeepLinkQuote(quote);
      setDeepLinkPhase('preview');
    }
  };

  const handleConfirmNativeBooking = () => {
    if (!checkoutQuote) return;
    setActiveTrackingQuote(checkoutQuote);
    setCheckoutQuote(null);
    setDispatchStage('pre_auth');
    setRebookingState('idle');
    setRebookTargetQuote(null);
    setActiveScreen('tracking');
  };

  // Driver Cancellation -> REBOOKING_FALLBACK 3s countdown -> seamless backup fleet handoff
  const executeDriverCancellation = useCallback(
    (sourceQuote: NormalizedQuote) => {
      const backup = pickBackupNativeQuote(sourceQuote.provider.id, allEligibleQuotes);
      if (!backup) return;

      if (rebookTimerRef.current) window.clearInterval(rebookTimerRef.current);

      setRebookTargetQuote(backup);
      setRebookingState('countdown');
      setRebookCountdown(3);
      setDispatchStage('searching');

      let remaining = 3;
      rebookTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          setRebookCountdown(remaining);
        } else {
          if (rebookTimerRef.current) window.clearInterval(rebookTimerRef.current);
          setActiveTrackingQuote(backup);
          setRebookingState('rebooked');
          setDispatchStage('arriving');
          showToast(
            lang === 'zh-HK'
              ? `已自動轉派 ${backup.provider.name['zh-HK']}，原預授權維持有效`
              : `Rebooked seamlessly to ${backup.provider.name.en} · Payment hold preserved`
          );
        }
      }, 1000);
    },
    [allEligibleQuotes, lang, showToast]
  );

  useEffect(() => {
    return () => {
      if (rebookTimerRef.current) window.clearInterval(rebookTimerRef.current);
    };
  }, []);

  // Control Panel Shortcut 1: Driver Cancellation (works from any screen!)
  const handleShortcutDriverCancel = () => {
    setScenarioDrawerOpen(false);
    setDeepLinkQuote(null);
    setCheckoutQuote(null);

    if (activeTrackingQuote && dispatchStage !== 'completed') {
      setActiveScreen('tracking');
      executeDriverCancellation(activeTrackingQuote);
      return;
    }

    const startQuote =
      fastestNativeQuote ??
      allEligibleQuotes.find((q) => q.provider.executionMode === 'native');
    if (!startQuote) return;

    setActiveTrackingQuote(startQuote);
    setDispatchStage('assigned');
    setActiveScreen('tracking');
    window.setTimeout(() => {
      executeDriverCancellation(startQuote);
    }, 150);
  };

  // Control Panel Shortcut 2: Deep-Link Return Recovery (works from any screen!)
  const handleShortcutDeepLinkReturn = () => {
    setScenarioDrawerOpen(false);
    setCheckoutQuote(null);
    setActiveScreen('quotes');

    const partnerQuote =
      allEligibleQuotes.find((q) => q.provider.id === 'hk-uberx') ??
      allEligibleQuotes.find((q) => q.provider.executionMode === 'deeplink');

    if (!partnerQuote) return;
    setDeepLinkQuote(partnerQuote);
    setDeepLinkPhase('returned');
  };

  const logReceipt = useCallback(
    (quote: NormalizedQuote, paymentLabel: string) => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const newReceipt: TripReceipt = {
        id: `rec_${Date.now()}`,
        cityId,
        corridorId: activeCorridor.id,
        dateLabel: lang === 'zh-HK' ? '今日' : 'Today',
        timestamp: timeStr,
        providerName: quote.provider.name[lang],
        routeLabel: `${effectiveOrigin} → ${effectiveDestination}`,
        amountFormatted: formatQuoteRange(quote, cityId, currency),
        paymentLabel,
        executionMode: quote.provider.executionMode,
        corporateExpensed:
          profile === 'corporate' && quote.corporatePolicy.status === 'in_policy',
        distanceKm: activeCorridor.distanceKm,
        tollNote: quote.tollSummary?.[lang] ?? quote.baggageNote?.[lang],
      };
      setReceipts((prev) => [newReceipt, ...prev].slice(0, 15));
    },
    [
      activeCorridor.distanceKm,
      activeCorridor.id,
      cityId,
      currency,
      effectiveDestination,
      effectiveOrigin,
      lang,
      profile,
    ]
  );

  const geofenceLabel = useMemo(() => {
    if (cityId !== 'hk') return t(lang, 'geofenceGlobal');
    if (activeCorridor.zone === 'hk_new_territories') return t(lang, 'geofenceNt');
    if (activeCorridor.zone === 'hk_lantau') return t(lang, 'geofenceLantau');
    return t(lang, 'geofenceUrban');
  }, [activeCorridor.zone, cityId, lang]);

  // Desktop Left Sticky Context Panel (Map + City/Corridor/Profile/FX)
  const desktopLeftContextCard = (
    <section className="col-span-5 sticky top-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-xs">
      <CorridorMapSvg
        corridor={activeCorridor}
        originLabel={effectiveOrigin}
        destinationLabel={effectiveDestination}
        lang={lang}
        mode="desktop"
        weather={weather}
        dispatchStage={activeTrackingQuote ? dispatchStage : undefined}
        taxiColorClass={activeTrackingQuote?.provider.taxiColorClass}
        isRebooking={rebookingState === 'countdown'}
      />

      <div className="p-4 space-y-3">
        {/* City Global Mode Switcher + Plan Route */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-subtle)]">
            {(['hk', 'sg', 'uk'] as CityId[]).map((cId) => {
              const active = cityId === cId;
              return (
                <button
                  key={cId}
                  type="button"
                  onClick={() => handleSelectCityPreset(cId, CITIES[cId].nativeCurrency)}
                  className={`min-h-[30px] px-2.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {CITIES[cId].name[lang]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleOpenSearch()}
            className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{t(lang, 'whereTo')}</span>
          </button>
        </div>

        {/* Preset Corridor Quick Selector */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap gap-1.5">
            {cityCorridors.map((cor) => {
              const active = cor.id === activeCorridor.id;
              return (
                <button
                  key={cor.id}
                  type="button"
                  onClick={() => handleSelectCorridorAndGoQuotes(cor.id)}
                  className={`min-h-[32px] px-2.5 py-1 rounded-xl border text-xs font-medium text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {cor.name[lang]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
              <span className="truncate">{geofenceLabel}</span>
            </span>
            {weather !== 'normal' && (
              <span className="inline-flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                <CloudRain className="w-3.5 h-3.5" />
                <span>
                  {weather === 'rainstorm_t3'
                    ? lang === 'zh-HK'
                      ? '三號風球'
                      : 'T3 Storm'
                    : lang === 'zh-HK'
                      ? '傍晚繁忙'
                      : 'Peak'}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Profile Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)]">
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
              onClick={() => setProfile(item.id)}
              className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                profile === item.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t(lang, item.key)}
            </button>
          ))}
        </div>

        {/* Live 120s FX Rate Lock Bar */}
        {isUsdLockActive && (
          <div className="px-3 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <Globe className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              <span className="font-semibold text-[var(--text-primary)] truncate">
                {t(lang, 'fxLocked')} · {cityConfig.fxDisplayRate}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num font-bold text-[var(--accent)]">
                {fxSecondsLeft}s
              </span>
              <button
                type="button"
                onClick={() => setFxSecondsLeft(120)}
                aria-label={t(lang, 'refreshFx')}
                className="p-1 rounded-md hover:bg-[var(--bg-surface)] text-[var(--accent)] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );

  // Quotes Screen Content (shared cleanly between Desktop right column & Mobile full flow)
  const quotesScreenContent = (
    <div className={isFullDesktopMode ? 'space-y-3' : 'flex flex-col h-full bg-[var(--bg-canvas)]'}>
      {/* Quotes Contextual Top Bar */}
      <div
        className={`h-14 px-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0 ${
          isFullDesktopMode ? 'rounded-2xl border' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => navigateToTab('home')}
          className="min-h-[40px] px-2 -ml-2 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t(lang, 'navHome')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenSearch()}
          className="min-w-0 flex-1 text-center px-2 py-1 rounded-xl hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
        >
          <div className="text-xs font-display font-bold text-[var(--text-primary)] truncate">
            {effectiveOrigin} → {effectiveDestination}
          </div>
          <div className="text-xs text-[var(--text-muted)] truncate">
            {routeStopLabel
              ? `${lang === 'zh-HK' ? '經：' : 'Via '}${routeStopLabel} · ${geofenceLabel}`
              : geofenceLabel}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleOpenSearch()}
          aria-label={t(lang, 'editRoute')}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer shrink-0"
        >
          <Edit3 className="w-4 h-4" />
        </button>
      </div>

      <div className={isFullDesktopMode ? 'space-y-3' : 'flex-1 overflow-y-auto thin-scroll'}>
        {/* Mobile compact map + profile/FX strip inside Quotes */}
        {!isFullDesktopMode && (
          <>
            <CorridorMapSvg
              corridor={activeCorridor}
              originLabel={effectiveOrigin}
              destinationLabel={effectiveDestination}
              lang={lang}
              mode="compact"
              weather={weather}
            />
            <div className="px-4 py-2.5 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] space-y-2">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)]">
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
                    onClick={() => setProfile(item.id)}
                    className={`min-h-[32px] px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                      profile === item.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t(lang, item.key)}
                  </button>
                ))}
              </div>
              {isUsdLockActive && (
                <div className="px-3 py-1.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-primary)] truncate">
                    {t(lang, 'fxLocked')} · {cityConfig.fxDisplayRate}
                  </span>
                  <span className="font-mono-num font-bold text-[var(--accent)] shrink-0">
                    {fxSecondsLeft}s
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        <div className={isFullDesktopMode ? 'space-y-3' : 'px-4 pt-3 pb-20 space-y-2.5'}>
          {/* Sort & Tier Filters */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'recommended', key: 'sortRecommended' },
                    { id: 'cheapest', key: 'sortCheapest' },
                    { id: 'fastest', key: 'sortFastest' },
                  ] as { id: SortMode; key: string }[]
                ).map((s) => {
                  const active = sortMode === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSortMode(s.id)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {t(lang, s.key)}
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-[var(--text-muted)] font-mono-num">
                {isGathering
                  ? t(lang, 'streamingQuotes')
                  : `${visibleQuotes.length} ${t(lang, 'quotesReady')}`}{' '}
                ({arrivedProviderIds.length}/{allEligibleQuotes.length})
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 thin-scroll">
              {TIER_FILTERS.map((tf) => {
                const active = tierFilter === tf.id;
                return (
                  <button
                    key={tf.id}
                    type="button"
                    onClick={() => setTierFilter(tf.id)}
                    className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {t(lang, tf.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Circuit Breaker Active Banner */}
          {faultMode === 'circuit_breaker' && (
            <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 space-y-2">
              <div className="flex items-start gap-2 text-xs text-rose-950 dark:text-rose-100">
                <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">{t(lang, 'circuitOpenTitle')}</div>
                  <p className="text-rose-800 dark:text-rose-200/90 mt-0.5 leading-snug">
                    {t(lang, 'circuitOpenBody')}
                  </p>
                </div>
              </div>
              {fastestNativeQuote && (
                <button
                  type="button"
                  onClick={() => setCheckoutQuote(fastestNativeQuote)}
                  className="w-full min-h-[38px] rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
                >
                  {t(lang, 'switchNativeFastest')} · {fastestNativeQuote.provider.name[lang]}
                </button>
              )}
            </div>
          )}

          {/* Quote Cards */}
          <div className="space-y-2.5">
            {visibleQuotes.map((quote) => (
              <QuoteCard
                key={quote.provider.id}
                quote={quote}
                cityId={cityId}
                currency={currency}
                lang={lang}
                profile={profile}
                onSelect={handleQuoteSelect}
              />
            ))}

            {isGathering &&
              pendingStreamCount > 0 &&
              Array.from({ length: Math.min(2, pendingStreamCount) }).map((_, i) => (
                <div
                  key={`skel-${i}`}
                  className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] space-y-2.5"
                  aria-hidden="true"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] shimmer-bar" />
                      <div className="space-y-1.5">
                        <div className="w-28 h-3.5 rounded bg-[var(--bg-subtle)] shimmer-bar" />
                        <div className="w-40 h-3 rounded bg-[var(--bg-subtle)] shimmer-bar" />
                      </div>
                    </div>
                    <div className="w-16 h-4 rounded bg-[var(--bg-subtle)] shimmer-bar" />
                  </div>
                </div>
              ))}
          </div>

          {!isGathering && visibleQuotes.length === 0 && (
            <div className="p-6 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-center space-y-2.5">
              <p className="text-xs text-[var(--text-secondary)]">{t(lang, 'noTierResults')}</p>
              <button
                type="button"
                onClick={() => setTierFilter('all')}
                className="min-h-[38px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold cursor-pointer"
              >
                {t(lang, 'resetFilters')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Active Screen Renderer (shared between Full Desktop Right Pane & Mobile App Shell)
  const renderActiveScreen = () => {
    if (activeScreen === 'tracking' && activeTrackingQuote) {
      return (
        <LiveTrackingView
          corridor={activeCorridor}
          originLabel={effectiveOrigin}
          destinationLabel={effectiveDestination}
          quote={activeTrackingQuote}
          backupQuote={activeBackupQuote}
          cityId={cityId}
          currency={currency}
          lang={lang}
          profile={profile}
          weather={weather}
          paymentRail={selectedPaymentRail}
          autoRebook={autoRebook}
          stage={dispatchStage}
          onStageChange={setDispatchStage}
          rebookingState={rebookingState}
          rebookCountdown={rebookCountdown}
          rebookTargetName={rebookTargetQuote?.provider.name[lang] ?? 'Joie EV'}
          onTriggerDriverCancel={() => executeDriverCancellation(activeTrackingQuote)}
          onExit={() => {
            if (rebookTimerRef.current) window.clearInterval(rebookTimerRef.current);
            setActiveTrackingQuote(null);
            setRebookingState('idle');
            setActiveScreen('quotes');
          }}
          onTripCompletedLog={() => {
            logReceipt(activeTrackingQuote, selectedPaymentRail.label[lang]);
          }}
          layout={isFullDesktopMode ? 'desktop_pane' : 'mobile'}
        />
      );
    }

    if (activeScreen === 'search') {
      return (
        <RideSearchView
          cityId={cityId}
          lang={lang}
          initialOriginText={customOrigin}
          initialDestText={customDestination}
          initialStopText={routeStopLabel}
          prefillDestLandmarkId={searchPrefillLandmarkId}
          savedPlaces={savedPlaces}
          isFullDesktop={isFullDesktopMode}
          onBack={() => navigateToTab('home')}
          onProceedToQuotes={(payload) => handleSearchProceed(payload, 'quotes')}
          onProceedToSchedule={(payload) => handleSearchProceed(payload, 'schedule')}
        />
      );
    }

    if (activeScreen === 'schedule') {
      return (
        <ScheduleRideView
          cityId={cityId}
          currency={currency}
          lang={lang}
          corridor={activeCorridor}
          originLabel={effectiveOrigin}
          destinationLabel={effectiveDestination}
          stopLabel={routeStopLabel}
          eligibleQuotes={allEligibleQuotes}
          isFullDesktop={isFullDesktopMode}
          onBack={() => navigateToTab('home')}
          onConfirmSchedule={handleConfirmSchedule}
        />
      );
    }

    if (activeScreen === 'quotes') {
      return quotesScreenContent;
    }

    // Tab Views ('home' | 'activity' | 'wallet' | 'account')
    if (activeTab === 'activity') {
      return (
        <ActivityView
          key={`act-${activityInitialFilter}`}
          lang={lang}
          scheduledRides={scheduledRides}
          receipts={receipts}
          initialFilter={activityInitialFilter}
          isFullDesktop={isFullDesktopMode}
          onRebookCorridor={(cId) => handleRebookFromActivity(cId)}
          onCancelScheduled={handleCancelScheduled}
          onOpenSchedulePlanner={() => setActiveScreen('schedule')}
        />
      );
    }

    if (activeTab === 'wallet') {
      return (
        <WalletView
          cityId={cityId}
          currency={currency}
          lang={lang}
          profile={profile}
          paymentRails={cityPaymentRails}
          selectedRailId={selectedRailId}
          fxSecondsLeft={fxSecondsLeft}
          isFullDesktop={isFullDesktopMode}
          onSelectRail={(id) => {
            setSelectedRailId(id);
            showToast(lang === 'zh-HK' ? '已更新預設付款方式' : 'Default payment rail updated');
          }}
          onToggleCurrencyUsd={() =>
            setCurrency((prev) =>
              prev === 'USD' ? cityConfig.nativeCurrency : 'USD'
            )
          }
          onRefreshFx={() => setFxSecondsLeft(120)}
          onToggleMobilityPass={() => {
            setProfile((prev) => (prev === 'mobility_pass' ? 'personal' : 'mobility_pass'));
            showToast(
              profile === 'mobility_pass'
                ? lang === 'zh-HK'
                  ? '已切換回個人帳戶'
                  : 'Mobility Pass paused'
                : lang === 'zh-HK'
                  ? 'Mobility Pass Pro 已啟用'
                  : 'Mobility Pass Pro activated · Auto-Rebook ON'
            );
          }}
        />
      );
    }

    if (activeTab === 'account') {
      return (
        <AccountView
          cityId={cityId}
          lang={lang}
          onLangChange={setLang}
          profile={profile}
          onProfileChange={setProfile}
          themeMode={themeMode}
          onThemeChange={setThemeMode}
          colorScheme={colorScheme}
          onColorSchemeChange={setColorScheme}
          savedPlaces={savedPlaces}
          isFullDesktop={isFullDesktopMode}
          onQuickRideToPlace={(lmId) => handleOpenSearch(lmId)}
        />
      );
    }

    // Default: Consumer Home Hub
    return (
      <HomeHubView
        cityId={cityId}
        corridors={cityCorridors}
        activeCorridor={activeCorridor}
        originLabel={effectiveOrigin}
        destinationLabel={effectiveDestination}
        lang={lang}
        profile={profile}
        weather={weather}
        savedPlaces={savedPlaces}
        scheduledRides={scheduledRides}
        activeTrackingQuote={activeTrackingQuote}
        isFullDesktop={isFullDesktopMode}
        onSelectCity={(cId) => handleSelectCityPreset(cId, CITIES[cId].nativeCurrency)}
        onOpenSearch={handleOpenSearch}
        onOpenSchedule={() => setActiveScreen('schedule')}
        onOpenEvWavQuotes={() => {
          setTierFilter('ev');
          setActiveScreen('quotes');
        }}
        onOpenWalletPass={() => navigateToTab('wallet')}
        onSelectCorridorAndGoQuotes={handleSelectCorridorAndGoQuotes}
        onReturnToTracking={() => setActiveScreen('tracking')}
        onViewActivity={() => {
          setActivityInitialFilter('upcoming');
          setActiveTab('activity');
          setActiveScreen('tab');
        }}
      />
    );
  };

  // Shared Dual-Mode Overlay Sheets / Dialogs
  const overlaysBlock = (
    <>
      <NativeCheckoutSheet
        quote={checkoutQuote}
        cityId={cityId}
        currency={currency}
        lang={lang}
        profile={profile}
        paymentRails={cityPaymentRails}
        selectedRailId={selectedRailId}
        onSelectRail={setSelectedRailId}
        autoRebook={autoRebook}
        onToggleAutoRebook={setAutoRebook}
        fxSecondsLeft={fxSecondsLeft}
        originLabel={effectiveOrigin}
        destinationLabel={effectiveDestination}
        presentation={overlayPresentation}
        onClose={() => setCheckoutQuote(null)}
        onConfirm={handleConfirmNativeBooking}
      />

      <DeepLinkSheet
        quote={deepLinkQuote}
        fallbackNativeQuote={fastestNativeQuote}
        phase={deepLinkPhase}
        onPhaseChange={setDeepLinkPhase}
        cityId={cityId}
        currency={currency}
        lang={lang}
        profile={profile}
        originLabel={effectiveOrigin}
        destinationLabel={effectiveDestination}
        presentation={overlayPresentation}
        onClose={() => setDeepLinkQuote(null)}
        onLogExternalReceipt={() => {
          if (deepLinkQuote) {
            logReceipt(
              deepLinkQuote,
              lang === 'zh-HK' ? '外部 App 結算' : 'External App Receipt'
            );
            showToast(
              lang === 'zh-HK'
                ? `已記錄 ${deepLinkQuote.provider.name['zh-HK']} 行程收據`
                : `Logged ${deepLinkQuote.provider.name.en} trip receipt`
            );
          }
          setDeepLinkQuote(null);
        }}
        onBookNativeFallback={(nativeQuote) => {
          setDeepLinkQuote(null);
          setCheckoutQuote(nativeQuote);
        }}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        lang={lang}
        themeMode={themeMode}
        onThemeChange={setThemeMode}
        colorScheme={colorScheme}
        onColorSchemeChange={setColorScheme}
        receipts={receipts}
        presentation={overlayPresentation}
      />
    </>
  );

  const navItems: { id: AppTab; labelKey: string; icon: React.ReactNode }[] = [
    { id: 'home', labelKey: 'navHome', icon: <Home className="w-5 h-5" /> },
    { id: 'activity', labelKey: 'navActivity', icon: <Clock className="w-5 h-5" /> },
    { id: 'wallet', labelKey: 'navWallet', icon: <Wallet className="w-5 h-5" /> },
    { id: 'account', labelKey: 'navAccount', icon: <User className="w-5 h-5" /> },
  ];

  const showMobileBottomBar = activeScreen === 'tab';

  return (
    <div className="min-h-screen w-full bg-[var(--bg-studio)] text-[var(--text-primary)] flex flex-col transition-colors">
      {/* Desktop Top Workspace Bar (visible >= 1024px) */}
      {isDesktopViewport && (
        <header className="sticky top-0 z-30 h-14 px-6 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] flex items-center justify-between gap-6">
          {/* Left: Brand Wordmark + Top Nav Tabs */}
          <div className="flex items-center gap-7 min-w-0">
            <button
              type="button"
              onClick={() => navigateToTab('home')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center font-display font-extrabold text-xs">
                RM
              </div>
              <span className="font-display font-bold text-base tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                {t(lang, 'appName')}
              </span>
            </button>

            <nav className="flex items-center gap-5" aria-label="Primary Navigation">
              {navItems.map((item) => {
                const isActive = activeScreen === 'tab' && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToTab(item.id)}
                    className={`h-14 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-[var(--accent)] text-[var(--text-primary)] font-semibold'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t(lang, item.labelKey)}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Desktop/Mobile Demo Switcher + Compact Controls + Demo Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] mr-1">
              <button
                type="button"
                onClick={() => setDesktopViewMode('desktop')}
                className={`min-h-[30px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  desktopViewMode === 'desktop'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>{t(lang, 'desktopDemo')}</span>
              </button>
              <button
                type="button"
                onClick={() => setDesktopViewMode('mobile_frame')}
                className={`min-h-[30px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  desktopViewMode === 'mobile_frame'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>{t(lang, 'mobileDemo')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                setCurrency((prev) =>
                  prev === 'USD' ? cityConfig.nativeCurrency : 'USD'
                )
              }
              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-mono-num font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                isUsdLockActive
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                  : 'bg-[var(--bg-subtle)] border-transparent text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              {currency}
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'zh-HK' : 'en'))}
              className="min-h-[34px] px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'en' ? '繁中' : 'EN'}
            </button>

            <button
              type="button"
              onClick={() => setScenarioDrawerOpen(true)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                activeStressCount > 0
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                  : 'bg-[var(--text-primary)] text-[var(--bg-surface)] border-transparent hover:opacity-90'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{t(lang, 'expandPanel')}</span>
              {activeStressCount > 0 && (
                <span className="font-mono-num">({activeStressCount})</span>
              )}
            </button>
          </div>
        </header>
      )}

      {/* Global Toast in Full Desktop Mode */}
      {isFullDesktopMode && toastMsg && (
        <div className="fixed top-18 right-6 z-50 max-w-md px-4 py-2.5 rounded-xl bg-[var(--text-primary)] text-[var(--bg-surface)] text-xs font-medium flex items-center gap-2 shadow-lg animate-sheet">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="leading-snug">{toastMsg}</span>
        </div>
      )}

      {/* ================================================================
          VIEW A: FULL DESKTOP WEB APP (Widescreen Split-Pane Workspace)
         ================================================================ */}
      {isFullDesktopMode ? (
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-6 py-6 grid grid-cols-12 gap-6 items-start">
          {desktopLeftContextCard}
          <section className="col-span-7 min-w-0">{renderActiveScreen()}</section>
          {overlaysBlock}
        </main>
      ) : (
        /* ================================================================
           VIEW B: MOBILE FRAME DEMO (on Desktop) OR FULL-SCREEN MOBILE APP
           ================================================================ */
        <div className="flex-1 w-full flex flex-col items-center justify-center lg:py-6 lg:px-6">
          <div className="relative w-full lg:w-[402px] h-[100dvh] lg:h-[780px] bg-[var(--bg-canvas)] lg:rounded-[34px] lg:border lg:border-[var(--border-strong)] lg:shadow-2xl overflow-hidden flex flex-col shrink-0">
            {/* In-Frame Toast */}
            {toastMsg && (
              <div className="absolute top-16 left-4 right-4 z-50 px-3.5 py-2.5 rounded-xl bg-[var(--text-primary)] text-[var(--bg-surface)] text-xs font-medium flex items-center gap-2 shadow-lg animate-sheet">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="leading-snug">{toastMsg}</span>
              </div>
            )}

            {/* Mobile Top App Bar (shown on Tab screens; sub-flows provide their own Back header) */}
            {showMobileBottomBar && (
              <header className="h-14 px-4 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0 z-20">
                <button
                  type="button"
                  onClick={() => navigateToTab('home')}
                  className="flex items-center gap-2 min-w-0 cursor-pointer"
                >
                  <div className="w-7 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center font-display font-extrabold text-xs shrink-0">
                    RM
                  </div>
                  <span className="font-display font-bold text-base tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                    {t(lang, 'appName')}
                  </span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrency((prev) =>
                        prev === 'USD' ? cityConfig.nativeCurrency : 'USD'
                      )
                    }
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-mono-num font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      isUsdLockActive
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]'
                        : 'bg-[var(--bg-subtle)] border-transparent text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {currency}
                  </button>

                  <button
                    type="button"
                    onClick={() => setLang((prev) => (prev === 'en' ? 'zh-HK' : 'en'))}
                    className="min-h-[34px] px-2.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {lang === 'en' ? '繁中' : 'EN'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label={t(lang, 'settingsTitle')}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                </div>
              </header>
            )}

            {/* Main Mobile Content Area */}
            <main
              className={`flex-1 min-h-0 ${
                showMobileBottomBar ? 'overflow-y-auto thin-scroll' : 'overflow-hidden flex flex-col'
              }`}
            >
              {renderActiveScreen()}
            </main>

            {/* Thumb-Zone Bottom Tab Bar (Mobile & Mobile Frame — Tab Screens Only) */}
            {showMobileBottomBar && (
              <nav
                aria-label="Bottom Navigation"
                className="h-[60px] bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] grid grid-cols-4 items-center shrink-0 z-20"
              >
                {navItems.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToTab(item.id)}
                      className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'text-[var(--accent)] font-semibold'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {item.icon}
                      <span className="text-xs leading-none">{t(lang, item.labelKey)}</span>
                    </button>
                  );
                })}
              </nav>
            )}

            {overlaysBlock}
          </div>
        </div>
      )}

      {/* Mobile Floating Demo Controls Trigger (visible only on screens < 1024px) */}
      {!isDesktopViewport && (
        <button
          type="button"
          onClick={() => setScenarioDrawerOpen(true)}
          className={`fixed right-4 z-30 min-h-[44px] px-4 rounded-full shadow-lg text-xs font-semibold inline-flex items-center gap-2 active:scale-95 transition-all cursor-pointer ${
            showMobileBottomBar ? 'bottom-20' : 'bottom-4'
          } ${
            activeStressCount > 0
              ? 'bg-amber-600 text-white'
              : 'bg-[var(--text-primary)] text-[var(--bg-surface)]'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>{t(lang, 'expandPanel')}</span>
          {activeStressCount > 0 && (
            <span className="font-mono-num">({activeStressCount})</span>
          )}
        </button>
      )}

      {/* On-Demand Slide-Over POC Scenario Control Panel Drawer (Desktop & Mobile) */}
      {scenarioDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setScenarioDrawerOpen(false);
          }}
        >
          <div className="w-[88%] max-w-[380px] h-full bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] shadow-2xl flex flex-col">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-sm font-display font-bold text-[var(--text-primary)]">
                  {t(lang, 'controlPanelTitle')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setScenarioDrawerOpen(false)}
                aria-label="Close demo controls"
                className="w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <ScenarioControlPanel
                lang={lang}
                weather={weather}
                onWeatherChange={setWeather}
                faultMode={faultMode}
                onFaultModeChange={setFaultMode}
                cityId={cityId}
                currency={currency}
                onSelectCityPreset={handleSelectCityPreset}
                themeMode={themeMode}
                onThemeChange={setThemeMode}
                colorScheme={colorScheme}
                onColorSchemeChange={setColorScheme}
                onTriggerCancelDemo={handleShortcutDriverCancel}
                onTriggerDeepLinkReturnDemo={handleShortcutDeepLinkReturn}
                isMobileDrawer
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
