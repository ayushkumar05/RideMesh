import React from 'react';
import {
  Briefcase,
  CalendarClock,
  Car,
  ChevronRight,
  Crown,
  Home,
  Leaf,
  MapPin,
  Navigation,
  Plane,
  Search,
} from 'lucide-react';
import { t } from '../data/i18n';
import { CITIES } from '../data/providers';
import type {
  CityId,
  Language,
  NormalizedQuote,
  ProfileMode,
  RouteCorridor,
  SavedPlace,
  ScheduledRide,
  WeatherCondition,
} from '../types/mobility';
import { CorridorMapSvg } from './CorridorMapSvg';

interface HomeHubViewProps {
  cityId: CityId;
  corridors: RouteCorridor[];
  activeCorridor: RouteCorridor;
  originLabel: string;
  destinationLabel: string;
  lang: Language;
  profile: ProfileMode;
  weather: WeatherCondition;
  savedPlaces: SavedPlace[];
  scheduledRides: ScheduledRide[];
  activeTrackingQuote: NormalizedQuote | null;
  isFullDesktop: boolean;
  onSelectCity: (city: CityId) => void;
  onOpenSearch: (prefillDestinationLandmarkId?: string) => void;
  onOpenSchedule: () => void;
  onOpenEvWavQuotes: () => void;
  onOpenWalletPass: () => void;
  onSelectCorridorAndGoQuotes: (corridorId: string) => void;
  onReturnToTracking: () => void;
  onViewActivity: () => void;
}

export const HomeHubView: React.FC<HomeHubViewProps> = ({
  cityId,
  corridors,
  activeCorridor,
  originLabel,
  destinationLabel,
  lang,
  profile,
  weather,
  savedPlaces,
  scheduledRides,
  activeTrackingQuote,
  isFullDesktop,
  onSelectCity,
  onOpenSearch,
  onOpenSchedule,
  onOpenEvWavQuotes,
  onOpenWalletPass,
  onSelectCorridorAndGoQuotes,
  onReturnToTracking,
  onViewActivity,
}) => {
  const cityConfig = CITIES[cityId];
  const citySavedPlaces = savedPlaces.filter((p) => p.cityId === cityId);
  const nextScheduled = scheduledRides.find(
    (s) => s.cityId === cityId && s.status === 'confirmed'
  );

  const getPlaceIcon = (id: SavedPlace['id']) => {
    if (id === 'home') return <Home className="w-4 h-4 text-[var(--accent)]" />;
    if (id === 'work') return <Briefcase className="w-4 h-4 text-[var(--accent)]" />;
    return <Plane className="w-4 h-4 text-[var(--accent)]" />;
  };

  return (
    <div className={isFullDesktop ? 'space-y-5' : 'pb-20'}>
      {/* Mobile / Mobile-Frame top interactive map hero */}
      {!isFullDesktop && (
        <CorridorMapSvg
          corridor={activeCorridor}
          originLabel={originLabel}
          destinationLabel={destinationLabel}
          lang={lang}
          mode="compact"
          weather={weather}
        />
      )}

      <div className={isFullDesktop ? 'space-y-5' : 'p-4 space-y-5'}>
        {/* Active In-Progress Trip Banner (if user navigated away from Live Tracking) */}
        {activeTrackingQuote && (
          <button
            type="button"
            onClick={onReturnToTracking}
            className="w-full p-3.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-between gap-3 text-left shadow-sm active:scale-[0.99] transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Navigation className="w-5 h-5 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold opacity-90">
                  {t(lang, 'activeRideBanner')}
                </div>
                <div className="text-sm font-display font-bold truncate">
                  {activeTrackingQuote.provider.name[lang]} · {originLabel} → {destinationLabel}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white/20 whitespace-nowrap shrink-0">
              {t(lang, 'returnToTrip')}
            </span>
          </button>
        )}

        {/* Greeting + City Switcher + Primary "Where to?" Focal Search Bar */}
        <section className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p className="text-xs text-[var(--text-muted)]">
                {t(lang, 'homeGreeting')} {cityConfig.name[lang]}
              </p>
              <h1 className="text-lg font-display font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
                {lang === 'zh-HK'
                  ? '一個介面比較所有持牌的士及網約車'
                  : 'Compare taxis & ride-hailing in one tap'}
              </h1>
            </div>

            {!isFullDesktop && (
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-subtle)]">
                {(['hk', 'sg', 'uk'] as CityId[]).map((cId) => (
                  <button
                    key={cId}
                    type="button"
                    onClick={() => onSelectCity(cId)}
                    className={`min-h-[28px] px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      cityId === cId
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {CITIES[cId].name[lang]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary "Where to?" Search Bar + Inline Reserve Trigger */}
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-strong)]">
            <button
              type="button"
              onClick={() => onOpenSearch()}
              className="flex-1 min-h-[44px] px-3 flex items-center gap-2.5 text-left rounded-xl hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span className="text-sm font-semibold text-[var(--text-primary)]">
                {t(lang, 'whereTo')}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenSchedule}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <CalendarClock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{t(lang, 'reserveNow')}</span>
            </button>
          </div>

          {/* Saved Places Shortcuts */}
          <div>
            <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">
              {t(lang, 'savedPlacesTitle')}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {citySavedPlaces.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => onOpenSearch(place.landmarkId)}
                  className="p-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    {getPlaceIcon(place.id)}
                    <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {place.label[lang]}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] truncate mt-1">
                    {place.address[lang]}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Upcoming Scheduled Reservation Banner */}
        {nextScheduled && (
          <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--accent-border)] flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                {nextScheduled.flightNumber ? (
                  <Plane className="w-4 h-4" />
                ) : (
                  <CalendarClock className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--accent)]">
                  {t(lang, 'upcomingBanner')} · {nextScheduled.dateLabel}, {nextScheduled.timeLabel}
                </div>
                <div className="text-xs font-semibold text-[var(--text-primary)] truncate mt-0.5">
                  {nextScheduled.originLabel} → {nextScheduled.destinationLabel}
                </div>
                <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                  {nextScheduled.flightNumber
                    ? `${nextScheduled.flightNumber} · ${nextScheduled.preferredFleetName}`
                    : nextScheduled.preferredFleetName}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onViewActivity}
              className="min-h-[36px] px-3 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t(lang, 'viewActivity')}
            </button>
          </div>
        )}

        {/* Quick Ways to Ride (4 Clean Action Tiles) */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold text-[var(--text-secondary)] px-0.5">
            {t(lang, 'quickActionsTitle')}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenSearch()}
              className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-2.5">
                <Car className="w-4 h-4" />
              </div>
              <div className="text-sm font-display font-bold text-[var(--text-primary)]">
                {t(lang, 'actionRideNow')}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {t(lang, 'actionRideNowSub')}
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenSchedule}
              className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mb-2.5">
                <Plane className="w-4 h-4" />
              </div>
              <div className="text-sm font-display font-bold text-[var(--text-primary)]">
                {t(lang, 'actionSchedule')}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {t(lang, 'actionScheduleSub')}
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenEvWavQuotes}
              className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-2.5">
                <Leaf className="w-4 h-4" />
              </div>
              <div className="text-sm font-display font-bold text-[var(--text-primary)]">
                {t(lang, 'actionEvWav')}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {t(lang, 'actionEvWavSub')}
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenWalletPass}
              className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 flex items-center justify-center mb-2.5">
                <Crown className="w-4 h-4" />
              </div>
              <div className="text-sm font-display font-bold text-[var(--text-primary)]">
                {t(lang, 'actionPass')}
              </div>
              <div className="text-xs text-[var(--text-muted)] mt-0.5">
                {profile === 'mobility_pass'
                  ? lang === 'zh-HK'
                    ? 'Pro 會員已啟用'
                    : 'Pro Active · Auto-Rebook ON'
                  : t(lang, 'actionPassSub')}
              </div>
            </button>
          </div>
        </section>

        {/* Popular City Corridors (Direct 1-Tap Launch to Live Quotes) */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold text-[var(--text-secondary)] px-0.5">
            {t(lang, 'popularCorridors')} · {cityConfig.name[lang]}
          </h2>
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
            {corridors.map((cor) => (
              <button
                key={cor.id}
                type="button"
                onClick={() => onSelectCorridorAndGoQuotes(cor.id)}
                className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {cor.name[lang]}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono-num">
                        {cor.distanceKm.toFixed(1)} km · {cor.baseDurationMin}{' '}
                        {lang === 'zh-HK' ? '分鐘' : 'min'}
                      </span>
                      {cor.isCrossHarbour && (
                        <>
                          <span>·</span>
                          <span>{lang === 'zh-HK' ? '過海隧道' : 'Cross-Harbour'}</span>
                        </>
                      )}
                      {cor.zone === 'hk_new_territories' && (
                        <>
                          <span>·</span>
                          <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {lang === 'zh-HK' ? '解鎖綠的' : 'Green NT Taxi'}
                          </span>
                        </>
                      )}
                      {cor.zone === 'hk_lantau' && (
                        <>
                          <span>·</span>
                          <span className="text-sky-700 dark:text-sky-400 font-medium">
                            {lang === 'zh-HK' ? '解鎖藍的' : 'Blue Lantau Taxi'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
