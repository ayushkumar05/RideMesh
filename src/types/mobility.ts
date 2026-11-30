export type Language = 'en' | 'zh-HK';
export type ThemeMode = 'light' | 'dark';
export type ColorSchemeId = 'cobalt' | 'emerald' | 'amber' | 'slate';

export type AppTab = 'home' | 'activity' | 'wallet' | 'account';
export type AppScreen = 'tab' | 'search' | 'schedule' | 'quotes' | 'tracking';

export type CityId = 'hk' | 'sg' | 'uk';
export type CurrencyCode = 'HKD' | 'USD' | 'SGD' | 'GBP';

export type ProfileMode = 'personal' | 'mobility_pass' | 'corporate';
export type WeatherCondition = 'normal' | 'evening_peak' | 'rainstorm_t3';
export type FaultMode = 'healthy' | 'timeout_didi' | 'circuit_breaker';

export type SortMode = 'recommended' | 'cheapest' | 'fastest';
export type VehicleTierFilter = 'all' | 'metered' | 'economy' | 'ev' | 'xl' | 'wav';

export type ExecutionMode = 'native' | 'deeplink';
export type PricingModel = 'metered_range' | 'upfront_fixed';

export type CorridorZone =
  | 'hk_cross_harbour'
  | 'hk_urban_kowloon'
  | 'hk_new_territories'
  | 'hk_lantau'
  | 'sg_central'
  | 'uk_london';

export type TaxiColorClass = 'red_urban' | 'green_nt' | 'blue_lantau' | 'black_cab' | 'private_tnc';

export interface LocalizedText {
  en: string;
  'zh-HK': string;
}

export interface CityLandmark {
  id: string;
  cityId: CityId;
  name: LocalizedText;
  shortName: LocalizedText;
  district: LocalizedText;
  region: 'hk_island' | 'kowloon' | 'new_territories' | 'lantau' | 'sg' | 'uk';
  isAirport?: boolean;
}

export interface SavedPlace {
  id: 'home' | 'work' | 'airport';
  cityId: CityId;
  label: LocalizedText;
  address: LocalizedText;
  landmarkId: string;
}

export interface FlightLookupInfo {
  flightNumber: string;
  cityId: CityId;
  airline: string;
  originAirport: string;
  terminal: LocalizedText;
  arrivalTime: string;
  customsBufferMin: number;
  corridorId: string;
}

export interface ScheduledRide {
  id: string;
  cityId: CityId;
  corridorId: string;
  originLabel: string;
  destinationLabel: string;
  stopLabel?: string;
  dateLabel: string;
  timeLabel: string;
  flightNumber?: string;
  terminalLabel?: string;
  luggageCount: number;
  preferredFleetName: string;
  estimatedFare: string;
  status: 'confirmed' | 'cancelled';
}

export interface RouteCorridor {
  id: string;
  cityId: CityId;
  zone: CorridorZone;
  name: LocalizedText;
  origin: LocalizedText;
  destination: LocalizedText;
  originShort: LocalizedText;
  destinationShort: LocalizedText;
  distanceKm: number;
  baseDurationMin: number;
  isCrossHarbour: boolean;
  hasAirportBaggageNote?: boolean;
  tunnelName?: LocalizedText;
  contextualOffer: {
    partner: LocalizedText;
    headline: LocalizedText;
    detail: LocalizedText;
    code: string;
  };
}

export interface PaymentRail {
  id: string;
  cityIds: CityId[];
  label: LocalizedText;
  subtitle: LocalizedText;
  zeroFeeTag?: LocalizedText;
  supportsFxLock?: boolean;
}

export interface ProviderDefinition {
  id: string;
  cityId: CityId;
  name: LocalizedText;
  fleetTag?: LocalizedText;
  vehicleLabel: LocalizedText;
  executionMode: ExecutionMode;
  pricingModel: PricingModel;
  taxiColorClass: TaxiColorClass;
  tiers: VehicleTierFilter[];
  allowedZones?: CorridorZone[];
  excludedZones?: CorridorZone[];
  latencyMs: number;
  baseFlagfall: number;
  perKmRate: number;
  meteredSpreadPct?: number;
  surgeSensitivity: number;
  baseEtaMin: number;
  zeroCommission?: boolean;
  sponsoredParity?: boolean;
  corporateClass: 'in_policy' | 'vp_approval' | 'standard';
  deepLinkScheme?: string;
  deepLinkWebFallback?: string;
  productId: string;
  accentHex: string;
  badgeCode: string;
  isBackupEligible?: boolean;
}

export interface TollBreakdownLine {
  label: LocalizedText;
  amountLocal: number;
  note?: LocalizedText;
}

export interface NormalizedQuote {
  provider: ProviderDefinition;
  etaMin: number;
  fareMinLocal: number;
  fareMaxLocal: number;
  sortFareLocal: number;
  surgeMultiplier: number;
  breakdown: TollBreakdownLine[];
  tollSummary: LocalizedText | null;
  baggageNote: LocalizedText | null;
  healthStatus: 'live' | 'timeout_fallback' | 'circuit_open';
  corporatePolicy: {
    status: 'in_policy' | 'vp_approval' | 'standard';
    label: LocalizedText;
  };
  mobilityPassDiscountLocal: number;
  recommendedScore: number;
}

export type DispatchStage =
  | 'pre_auth'
  | 'dispatching'
  | 'searching'
  | 'assigned'
  | 'arriving'
  | 'in_progress'
  | 'completed';

export interface AssignedDriver {
  name: string;
  rating: number;
  trips: number;
  maskedPlate: string;
  vehicleModel: string;
  fleetBadge: string;
}

export interface TripReceipt {
  id: string;
  cityId?: CityId;
  corridorId?: string;
  dateLabel?: string;
  timestamp: string;
  providerName: string;
  routeLabel: string;
  amountFormatted: string;
  paymentLabel: string;
  executionMode: ExecutionMode;
  corporateExpensed: boolean;
  distanceKm?: number;
  tollNote?: string;
}
