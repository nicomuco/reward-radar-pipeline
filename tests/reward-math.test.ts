import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateWageMetrics,
  classifyEfficiency,
  DEFAULT_MIN_WAGE_KRW,
  filterOffers,
  type OfferEntry,
} from "../src/lib/reward-math.ts";

test("calculateWageMetrics computes total hours, hourly wage, and minimum wage ratio", () => {
  const res = calculateWageMetrics({
    rewardKrw: 30000,
    dailyHours: 2,
    days: 5,
    minimumWageKrw: 10000,
  });
  assert.equal(res.valid, true);
  assert.equal(res.totalHours, 10);
  assert.equal(res.hourlyWageKrw, 3000);
  assert.equal(res.minimumWageRatioPct, 30);
});

test("calculateWageMetrics uses default minimum wage constant when omitted", () => {
  const res = calculateWageMetrics({ rewardKrw: DEFAULT_MIN_WAGE_KRW, dailyHours: 1, days: 1 });
  assert.equal(res.valid, true);
  assert.equal(res.hourlyWageKrw, DEFAULT_MIN_WAGE_KRW);
  assert.equal(res.minimumWageRatioPct, 100);
});

test("calculateWageMetrics safely handles zero, negative, or NaN inputs", () => {
  const resZero = calculateWageMetrics({ rewardKrw: 10000, dailyHours: 0, days: 3 });
  assert.equal(resZero.valid, false);
  assert.equal(resZero.hourlyWageKrw, 0);
  assert.equal(resZero.minimumWageRatioPct, 0);

  const resNan = calculateWageMetrics({ rewardKrw: Number.NaN, dailyHours: 2, days: -1 });
  assert.equal(resNan.valid, false);
  assert.equal(resNan.totalHours, 0);
  assert.equal(resNan.hourlyWageKrw, 0);

  const resNegReward = calculateWageMetrics({ rewardKrw: -5000, dailyHours: 1, days: 1 });
  assert.equal(resNegReward.valid, false);
});

test("filterOffers applies AND filtering across freeToPlay, difficulty, trackingStability, and query", () => {
  const sample: OfferEntry[] = [
    {
      id: "a",
      title: "퍼즐 예시 A",
      platform: "Freecash",
      linkId: "freecash-official",
      freeToPlay: "yes",
      difficulty: "easy",
      estimatedDays: 5,
      dailyHours: 1,
      maxRewardKrw: 15000,
      realisticRewardKrw: 8000,
      trackingStability: "high",
      note: "초반 구간만",
      verifiedAt: "2026-12-26",
    },
    {
      id: "b",
      title: "전략 예시 B",
      platform: "Freecash",
      linkId: "freecash-official",
      freeToPlay: "paid",
      difficulty: "hard",
      estimatedDays: 20,
      dailyHours: 3,
      maxRewardKrw: 120000,
      realisticRewardKrw: 25000,
      trackingStability: "medium",
      note: "과금 요구",
      verifiedAt: "2026-12-26",
    },
  ];

  const filtered = filterOffers(sample, {
    freeToPlay: "yes",
    difficulty: "easy",
    trackingStability: "high",
    query: "퍼즐",
  });
  assert.deepEqual(filtered.map((o) => o.id), ["a"]);
  assert.deepEqual(filterOffers(sample, { freeToPlay: "yes", difficulty: "hard" }), []);
});

test("classifyEfficiency returns expected Korean labels", () => {
  assert.equal(classifyEfficiency(60).tone, "good");
  assert.equal(classifyEfficiency(30).tone, "mid");
  assert.equal(classifyEfficiency(10).tone, "low");
});
