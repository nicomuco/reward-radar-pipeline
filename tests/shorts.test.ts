import test from "node:test";
import assert from "node:assert/strict";
import { buildShortScript, normalizeNarrationForTts } from "../cli/commands/shorts.ts";
import type { LinkItem } from "../cli/lib/types.ts";

const sampleMd = `---
title: "테스트 가이드 제목"
description: "테스트 요약 설명"
slug: "sample-short"
pubDate: "2026-12-26"
updatedDate: "2026-12-26"
category: "game-reviews"
tags: ["프리캐쉬", "시급계산"]
sources: ["https://freecash.com/"]
links: ["freecash-official"]
status: "published"
---

## 핵심 요약
- 첫 번째 포인트입니다. {{link:freecash-official|Freecash}}
- 두 번째 포인트입니다.
- 세 번째 포인트입니다.

## 비교표
| A | B |
| --- | --- |
| 1 | 2 |

## 장단점
- 장점

## 추천 대상
- 대상

## 출처
- https://freecash.com/
`;

test("buildShortScript creates 5 slides and toggles referral disclosure & #광고", () => {
  const categoryLabelMap = new Map([["game-reviews", "게임 미션 검증"]]);
  const activeMap = new Map<string, LinkItem>([
    [
      "freecash-official",
      {
        id: "freecash-official",
        name: "Freecash",
        category: "reward-platform",
        provider: "freecash",
        status: "active",
        affiliate_url: "https://freecash.com/r/3GUZDE",
        official_url: "https://freecash.com/",
        disclosure_type: "referral",
        price_note: "",
        commission_note: "",
        last_checked_at: "2026-12-26",
      },
    ],
  ]);

  const bundle = buildShortScript({
    rawMarkdown: sampleMd,
    fallbackSlug: "sample-short",
    siteUrl: "https://nicomuco.github.io",
    base: "/reward-radar-pipeline",
    siteTitle: "리워드 레이더",
    categoryLabelMap,
    linkMap: activeMap,
  });

  assert.equal(bundle.slides.length, 5);
  assert.equal(bundle.hasReferral, true);
  assert.equal(bundle.showAdDisclosure, true);
  assert.ok(bundle.uploadTitle.startsWith("[추천인 링크 포함] "));
  assert.ok(bundle.hashtags.includes("#Shorts"));
  assert.ok(bundle.hashtags.includes("#광고"));
  assert.ok(bundle.pinnedComment.includes("https://nicomuco.github.io/reward-radar-pipeline/tools/"));
  assert.ok(!bundle.slides[1].body.includes("{{link:"));
});

test("buildShortScript omits ad label when referral link is pending_affiliate", () => {
  const pendingMap = new Map<string, LinkItem>([
    [
      "freecash-official",
      {
        id: "freecash-official",
        name: "Freecash",
        category: "reward-platform",
        provider: "freecash",
        status: "pending_affiliate",
        affiliate_url: "",
        official_url: "https://freecash.com/",
        disclosure_type: "referral",
        price_note: "",
        commission_note: "",
        last_checked_at: "2026-12-26",
      },
    ],
  ]);

  const bundle = buildShortScript({
    rawMarkdown: sampleMd,
    fallbackSlug: "sample-short",
    siteUrl: "https://nicomuco.github.io",
    base: "/reward-radar-pipeline",
    siteTitle: "리워드 레이더",
    categoryLabelMap: new Map(),
    linkMap: pendingMap,
  });

  assert.equal(bundle.hasReferral, false);
  assert.ok(!bundle.uploadTitle.includes("[추천인 링크 포함]"));
  assert.ok(!bundle.hashtags.includes("#광고"));
});

test("normalizeNarrationForTts converts math symbols for natural Korean TTS", () => {
  assert.equal(normalizeNarrationForTts("A ÷ B = C · D"), "A 나누기 B 는 C, D");
});
