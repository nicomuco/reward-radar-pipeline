export const DEFAULT_MIN_WAGE_KRW = 10030;

export type FreeToPlayType = "yes" | "partial" | "paid";
export type DifficultyLevel = "easy" | "medium" | "hard";
export type TrackingStability = "high" | "medium" | "low";

export interface OfferEntry {
  id: string;
  title: string;
  platform: string;
  linkId: string;
  freeToPlay: FreeToPlayType;
  difficulty: DifficultyLevel;
  estimatedDays: number;
  dailyHours: number;
  maxRewardKrw: number;
  realisticRewardKrw: number;
  trackingStability: TrackingStability;
  note: string;
  verifiedAt: string;
}

export interface WageCalculationInput {
  rewardKrw: number;
  dailyHours: number;
  days: number;
  minimumWageKrw?: number;
}

export interface WageCalculationResult {
  totalHours: number;
  hourlyWageKrw: number;
  minimumWageRatioPct: number;
  valid: boolean;
}

export interface OfferFilter {
  freeToPlay?: string;
  difficulty?: string;
  trackingStability?: string;
  query?: string;
}

export function calculateWageMetrics(input: WageCalculationInput): WageCalculationResult {
  const minWage = input.minimumWageKrw ?? DEFAULT_MIN_WAGE_KRW;
  const { rewardKrw, dailyHours, days } = input;

  if (
    !Number.isFinite(rewardKrw) ||
    !Number.isFinite(dailyHours) ||
    !Number.isFinite(days) ||
    !Number.isFinite(minWage) ||
    rewardKrw < 0 ||
    dailyHours <= 0 ||
    days <= 0 ||
    minWage <= 0
  ) {
    return {
      totalHours: 0,
      hourlyWageKrw: 0,
      minimumWageRatioPct: 0,
      valid: false,
    };
  }

  const totalHours = Number((dailyHours * days).toFixed(2));
  const hourlyWageKrw = Math.round(rewardKrw / totalHours);
  const minimumWageRatioPct = Number(((hourlyWageKrw / minWage) * 100).toFixed(1));

  return {
    totalHours,
    hourlyWageKrw,
    minimumWageRatioPct,
    valid: true,
  };
}

export function filterOffers(offers: OfferEntry[], filter: OfferFilter): OfferEntry[] {
  const f2p = (filter.freeToPlay ?? "").trim().toLowerCase();
  const diff = (filter.difficulty ?? "").trim().toLowerCase();
  const track = (filter.trackingStability ?? "").trim().toLowerCase();
  const query = (filter.query ?? "").trim().toLowerCase();

  return offers.filter((offer) => {
    if (f2p && f2p !== "all" && offer.freeToPlay !== f2p) return false;
    if (diff && diff !== "all" && offer.difficulty !== diff) return false;
    if (track && track !== "all" && offer.trackingStability !== track) return false;
    if (query) {
      const haystack = `${offer.title} ${offer.platform} ${offer.note}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function classifyEfficiency(minimumWageRatioPct: number): {
  label: string;
  tone: "good" | "mid" | "low";
} {
  if (minimumWageRatioPct >= 50) {
    return { label: "비교적 양호 (자투리 시간 활용 적합)", tone: "good" };
  }
  if (minimumWageRatioPct >= 20) {
    return { label: "보통 이하 (게임 자체를 즐길 때만 추천)", tone: "mid" };
  }
  return { label: "낮은 효율 (단순 보상 목적이면 비추천)", tone: "low" };
}
