import { CITIES, CORRIDORS, PROVIDERS } from '../data/providers';
import type {
  CityId,
  CityLandmark,
  CurrencyCode,
  FaultMode,
  NormalizedQuote,
  ProfileMode,
  ProviderDefinition,
  RouteCorridor,
  SortMode,
  TollBreakdownLine,
  VehicleTierFilter,
  WeatherCondition,
} from '../types/mobility';

/**
 * Resolves the authentic regional corridor & geofence zone from any pair of
 * selected landmarks (ensuring HK Urban, Cross-Harbour, NT, and Lantau rules
 * remain 100% accurate during custom Ride Search).
 */
export function resolveCorridorFromLandmarks(
  cityId: CityId,
  origin?: CityLandmark | null,
  destination?: CityLandmark | null
): RouteCorridor {
  const cityCorridors = CORRIDORS.filter((c) => c.cityId === cityId);
  const fallback = cityCorridors[0] ?? CORRIDORS[0];

  if (cityId !== 'hk' || !origin || !destination) {
    return fallback;
  }

  const regions = new Set([origin.region, destination.region]);
  if (regions.has('lantau')) {
    return CORRIDORS.find((c) => c.id === 'hk-hkia-tc') ?? fallback;
  }
  if (origin.region === 'new_territories' && destination.region === 'new_territories') {
    return CORRIDORS.find((c) => c.id === 'hk-tm-tp') ?? fallback;
  }
  if (
    (origin.region === 'hk_island' && destination.region !== 'hk_island') ||
    (destination.region === 'hk_island' && origin.region !== 'hk_island')
  ) {
    return CORRIDORS.find((c) => c.id === 'hk-central-tst') ?? fallback;
  }
  return CORRIDORS.find((c) => c.id === 'hk-mk-kt') ?? fallback;
}

export interface AggregationContext {
  corridor: RouteCorridor;
  weather: WeatherCondition;
  faultMode: FaultMode;
  profile: ProfileMode;
}

/**
 * Strictly enforces regional geofence rules so Green NT and Blue Lantau taxis
 * are NEVER surfaced on Urban-only or Cross-Harbour routes.
 */
export function getEligibleProviders(corridor: RouteCorridor): ProviderDefinition[] {
  return PROVIDERS.filter((provider) => {
    if (provider.cityId !== corridor.cityId) return false;
    if (provider.allowedZones && !provider.allowedZones.includes(corridor.zone)) {
      return false;
    }
    if (provider.excludedZones && provider.excludedZones.includes(corridor.zone)) {
      return false;
    }
    return true;
  });
}

function getDemandSurgeMultiplier(
  provider: ProviderDefinition,
  weather: WeatherCondition
): number {
  if (provider.pricingModel === 'metered_range' || provider.surgeSensitivity === 0) {
    return 1.0; // Regulated metered taxis do not surge dynamically
  }
  if (weather === 'normal') return 1.0;
  if (weather === 'evening_peak') {
    return Number((1 + 0.25 * provider.surgeSensitivity).toFixed(2));
  }
  // T3 Rainstorm: High dynamic surge for TNCs
  return Number((1 + 0.78 * provider.surgeSensitivity).toFixed(2));
}

function getWeatherEtaPenalty(
  provider: ProviderDefinition,
  weather: WeatherCondition
): number {
  if (weather === 'normal') return 0;
  if (weather === 'evening_peak') {
    return provider.pricingModel === 'metered_range' ? 2 : 3;
  }
  // T3 Rainstorm: Taxi scarcity + heavier road congestion
  if (provider.pricingModel === 'metered_range') {
    return provider.fleetTag?.en.includes('#001') || provider.fleetTag?.en.includes('#005') ? 5 : 7;
  }
  return 4;
}

/**
 * Computes normalized quote with Hong Kong asymmetric cross-harbour toll math:
 * - Metered Taxis: Exempt from Time-Varying Tolls -> Flat HK$25 Forward + HK$25 Return = HK$50
 * - Private TNCs: Base + Surge + Time-Varying Tunnel Toll (HK$30 Normal / HK$45 Peak / HK$60 Rainstorm Peak)
 */
export function buildNormalizedQuote(
  provider: ProviderDefinition,
  ctx: AggregationContext
): NormalizedQuote {
  const { corridor, weather, faultMode, profile } = ctx;

  // Determine fault state
  let healthStatus: NormalizedQuote['healthStatus'] = 'live';
  if (faultMode === 'timeout_didi' && (provider.id === 'hk-didi' || provider.id === 'sg-gojek' || provider.id === 'uk-bolt')) {
    healthStatus = 'timeout_fallback';
  } else if (faultMode === 'circuit_breaker' && provider.executionMode === 'deeplink') {
    healthStatus = 'circuit_open';
  }

  const surgeMultiplier =
    healthStatus === 'timeout_fallback' ? 1.0 : getDemandSurgeMultiplier(provider, weather);
  const etaMin = provider.baseEtaMin + getWeatherEtaPenalty(provider, weather);

  const baseRideCost = provider.baseFlagfall + corridor.distanceKm * provider.perKmRate;
  const surgeAmount = baseRideCost * (surgeMultiplier - 1);

  const breakdown: TollBreakdownLine[] = [];
  let tollTotal = 0;
  let tollSummary: NormalizedQuote['tollSummary'] = null;
  let baggageNote: NormalizedQuote['baggageNote'] = null;

  if (provider.pricingModel === 'metered_range') {
    breakdown.push({
      label: {
        en: 'Estimated Metered Fare (Distance & Traffic)',
        'zh-HK': '估算跳錶車資（里數及燈位）',
      },
      amountLocal: Math.round(baseRideCost),
      note: {
        en: 'Exempt from Time-Varying Tunnel Tolls',
        'zh-HK': '的士豁免分時段浮動隧道費',
      },
    });
  } else {
    breakdown.push({
      label: { en: 'Base Upfront Fare', 'zh-HK': '基本一口價車資' },
      amountLocal: Math.round(baseRideCost),
    });
    if (surgeAmount > 0.5) {
      breakdown.push({
        label: {
          en: `Dynamic Demand Surge (${surgeMultiplier.toFixed(2)}×)`,
          'zh-HK': `高峰／惡劣天氣動態加價 (${surgeMultiplier.toFixed(2)}×)`,
        },
        amountLocal: Math.round(surgeAmount),
      });
    }
  }

  // Cross-Harbour HK Asymmetric Toll Math
  if (corridor.cityId === 'hk' && corridor.isCrossHarbour) {
    if (provider.pricingModel === 'metered_range') {
      breakdown.push({
        label: { en: 'Forward Tunnel Toll (Flat Taxi Rate)', 'zh-HK': '去程隧道費（的士劃一收費）' },
        amountLocal: 25,
      });
      breakdown.push({
        label: { en: 'Return Tunnel Toll (Cross-Harbour Rule)', 'zh-HK': '回程隧道費（過海的士規定）' },
        amountLocal: 25,
      });
      tollTotal = 50;
      tollSummary = {
        en: 'Includes HK$25 forward + HK$25 return toll (Time-Varying Exempt)',
        'zh-HK': '已含 HK$25 去程 + HK$25 回程隧道費（豁免分時段浮動收費）',
      };
    } else {
      const tncTunnelToll = weather === 'normal' ? 30 : weather === 'evening_peak' ? 45 : 60;
      const periodLabel =
        weather === 'normal'
          ? { en: 'Normal Period', 'zh-HK': '一般時段' }
          : weather === 'evening_peak'
            ? { en: 'Evening Peak', 'zh-HK': '繁忙時段' }
            : { en: 'Peak + Rainstorm', 'zh-HK': '暴雨繁忙時段' };
      breakdown.push({
        label: {
          en: `Time-Varying Tunnel Toll (${periodLabel.en})`,
          'zh-HK': `分時段浮動隧道費（${periodLabel['zh-HK']}）`,
        },
        amountLocal: tncTunnelToll,
        note: {
          en: corridor.tunnelName?.en ?? 'Harbour Crossing',
          'zh-HK': corridor.tunnelName?.['zh-HK'] ?? '海底隧道',
        },
      });
      tollTotal = tncTunnelToll;
      tollSummary = {
        en: `Includes HK$${tncTunnelToll} Time-Varying Tunnel Toll (${periodLabel.en})`,
        'zh-HK': `已含 HK$${tncTunnelToll} 分時段隧道費（${periodLabel['zh-HK']}）`,
      };
    }
  }

  // Airport / Lantau baggage surcharge note
  if (corridor.hasAirportBaggageNote) {
    baggageNote = {
      en: 'HK$6 per large luggage item in trunk (settled on meter)',
      'zh-HK': '車尾箱大型行李每件附加費 HK$6（按錶實收）',
    };
  }

  // Singapore ERP / Airport pickup surcharge
  if (corridor.cityId === 'sg' && corridor.id === 'sg-changi-mbs') {
    const erpAndAirport = provider.pricingModel === 'metered_range' ? 8 : 6;
    breakdown.push({
      label: { en: 'Changi Airport & ERP Surcharge', 'zh-HK': '樟宜機場及 ERP 路費' },
      amountLocal: erpAndAirport,
    });
    tollTotal = erpAndAirport;
    tollSummary = {
      en: `Includes S$${erpAndAirport} Changi Airport & ERP`,
      'zh-HK': `已含 S$${erpAndAirport} 機場及 ERP 費用`,
    };
  }

  // London Heathrow Dropoff / Congestion Charge
  if (corridor.cityId === 'uk' && corridor.id === 'uk-heathrow-canary') {
    const lhrFee = 6;
    breakdown.push({
      label: { en: 'Heathrow Terminal Access & ULEZ', 'zh-HK': '希斯路機場接載及環保區費' },
      amountLocal: lhrFee,
    });
    tollTotal = lhrFee;
    tollSummary = {
      en: `Includes £${lhrFee} Heathrow Access Fee`,
      'zh-HK': `已含 £${lhrFee} 機場接載費`,
    };
  }

  // Mobility Pass Pro platform perk on native bookings
  const mobilityPassDiscountLocal =
    profile === 'mobility_pass' && provider.executionMode === 'native'
      ? corridor.cityId === 'hk'
        ? 8
        : 2
      : 0;

  if (mobilityPassDiscountLocal > 0) {
    breakdown.push({
      label: { en: 'Mobility Pass (Pro) Platform Credit', 'zh-HK': '通行證 Pro 會員回贈' },
      amountLocal: -mobilityPassDiscountLocal,
    });
  }

  const rawSubtotal = baseRideCost + surgeAmount + tollTotal - mobilityPassDiscountLocal;

  let fareMinLocal: number;
  let fareMaxLocal: number;

  if (provider.pricingModel === 'metered_range' || healthStatus === 'timeout_fallback') {
    const spread = provider.meteredSpreadPct ?? 0.095;
    const meterPart = baseRideCost;
    const delta = meterPart * spread;
    fareMinLocal = Math.max(1, Math.round(meterPart - delta + tollTotal - mobilityPassDiscountLocal));
    fareMaxLocal = Math.max(fareMinLocal + 2, Math.round(meterPart + delta + tollTotal - mobilityPassDiscountLocal));
  } else {
    const exact = Math.max(1, Math.round(rawSubtotal));
    fareMinLocal = exact;
    fareMaxLocal = exact;
  }

  const sortFareLocal = (fareMinLocal + fareMaxLocal) / 2;

  // Corporate Policy Evaluation
  let corporateLabel: NormalizedQuote['corporatePolicy']['label'] = {
    en: 'Standard Expense Receipt',
    'zh-HK': '標準電子收據',
  };
  if (provider.corporateClass === 'in_policy') {
    corporateLabel = {
      en: 'In-Policy · Auto-Expensed to Concur',
      'zh-HK': '符合企業政策 · 自動報銷至 Concur',
    };
  } else if (provider.corporateClass === 'vp_approval') {
    corporateLabel = {
      en: 'Requires VP Approval · Allowed after 22:00',
      'zh-HK': '需副總裁審批 · 22:00 後免批',
    };
  }

  // Recommended composite score (lower is better)
  let score = sortFareLocal * 0.6 + etaMin * 8.5;
  if (provider.executionMode === 'native') score -= 18;
  if (profile === 'corporate' && provider.corporateClass === 'in_policy') score -= 24;
  if (profile === 'corporate' && provider.corporateClass === 'vp_approval') score += 60;
  if (healthStatus === 'timeout_fallback') score += 45;
  if (healthStatus === 'circuit_open') score += 200;

  return {
    provider,
    etaMin,
    fareMinLocal,
    fareMaxLocal,
    sortFareLocal,
    surgeMultiplier,
    breakdown,
    tollSummary,
    baggageNote,
    healthStatus,
    corporatePolicy: {
      status: provider.corporateClass,
      label: corporateLabel,
    },
    mobilityPassDiscountLocal,
    recommendedScore: score,
  };
}

export function sortAndFilterQuotes(
  quotes: NormalizedQuote[],
  sortMode: SortMode,
  tierFilter: VehicleTierFilter
): NormalizedQuote[] {
  const filtered =
    tierFilter === 'all'
      ? quotes
      : quotes.filter((q) => q.provider.tiers.includes(tierFilter));

  return [...filtered].sort((a, b) => {
    // Always keep circuit-open cards at bottom
    if (a.healthStatus === 'circuit_open' && b.healthStatus !== 'circuit_open') return 1;
    if (b.healthStatus === 'circuit_open' && a.healthStatus !== 'circuit_open') return -1;

    if (sortMode === 'cheapest') {
      return a.sortFareLocal - b.sortFareLocal || a.etaMin - b.etaMin;
    }
    if (sortMode === 'fastest') {
      return a.etaMin - b.etaMin || a.sortFareLocal - b.sortFareLocal;
    }
    return a.recommendedScore - b.recommendedScore;
  });
}

export function formatMoney(
  amountLocal: number,
  cityId: CityId,
  displayCurrency: CurrencyCode
): string {
  const city = CITIES[cityId];
  const isNegative = amountLocal < 0;
  const absLocal = Math.abs(amountLocal);
  const sign = isNegative ? '-' : '';

  if (displayCurrency === 'USD' && city.nativeCurrency !== 'USD') {
    const usdVal = absLocal * city.usdRate;
    return `${sign}US$${usdVal.toFixed(2)}`;
  }

  if (city.nativeCurrency === 'HKD') {
    return `${sign}${city.currencySymbol}${Math.round(absLocal)}`;
  }
  return `${sign}${city.currencySymbol}${absLocal.toFixed(2)}`;
}

export function formatQuoteRange(
  quote: NormalizedQuote,
  cityId: CityId,
  displayCurrency: CurrencyCode
): string {
  const city = CITIES[cityId];
  const useUsd = displayCurrency === 'USD' && city.nativeCurrency !== 'USD';

  if (quote.fareMinLocal === quote.fareMaxLocal) {
    return formatMoney(quote.fareMinLocal, cityId, displayCurrency);
  }

  if (useUsd) {
    const minU = (quote.fareMinLocal * city.usdRate).toFixed(2);
    const maxU = (quote.fareMaxLocal * city.usdRate).toFixed(2);
    return `US$${minU}–${maxU}`;
  }

  if (city.nativeCurrency === 'HKD') {
    return `${city.currencySymbol}${quote.fareMinLocal}–${quote.fareMaxLocal}`;
  }

  return `${city.currencySymbol}${quote.fareMinLocal.toFixed(0)}–${quote.fareMaxLocal.toFixed(0)}`;
}

export function buildUniversalDeepLink(
  quote: NormalizedQuote,
  originText: string,
  destText: string
): { universalUrl: string; webFallbackUrl: string; clickId: string } {
  const clickId = `rm_${quote.provider.cityId}_${quote.provider.badgeCode.toLowerCase()}_94f2a8c`;
  const base = quote.provider.deepLinkScheme ?? 'https://m.uber.com/ul/';
  const params = new URLSearchParams({
    action: 'setPickup',
    pickup: originText,
    dropoff: destText,
    product_id: quote.provider.productId,
    affiliate_click_id: clickId,
    source: 'ridemesh_meta',
  });
  const webBase = quote.provider.deepLinkWebFallback ?? 'https://riders.uber.com/trips/new';
  return {
    universalUrl: `${base}?${params.toString()}`,
    webFallbackUrl: `${webBase}?${params.toString()}`,
    clickId,
  };
}

/**
 * Picks the fastest healthy backup native fleet for REBOOKING_FALLBACK
 * (e.g., SynCab -> Joie EV, or fastest available native taxi fleet).
 */
export function pickBackupNativeQuote(
  currentProviderId: string,
  allQuotes: NormalizedQuote[]
): NormalizedQuote | null {
  const candidates = allQuotes.filter(
    (q) =>
      q.provider.executionMode === 'native' &&
      q.healthStatus === 'live' &&
      q.provider.id !== currentProviderId
  );
  if (candidates.length === 0) return null;

  // Prefer Joie EV explicitly when cancelling SynCab for stakeholder storytelling clarity
  if (currentProviderId === 'hk-syncab') {
    const joie = candidates.find((c) => c.provider.id === 'hk-joie');
    if (joie) return joie;
  }

  return [...candidates].sort((a, b) => a.etaMin - b.etaMin)[0];
}
