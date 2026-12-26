import test from "node:test";
import assert from "node:assert/strict";
import { checkMarkdownFile } from "../cli/lib/checker.ts";
import { deriveDisclosure } from "../cli/lib/links-token.ts";
import type { LinkItem, SiteConfig } from "../cli/lib/types.ts";

const site: SiteConfig = {
  siteTitle: "리워드 레이더",
  siteDescription: "테스트 설명",
  siteUrl: "https://nicomuco.github.io",
  base: "/reward-radar-pipeline",
  author: "편집팀",
  locale: "ko-KR",
  disclosureTexts: {
    general: "일반 제휴 고지",
    referral: "추천인 고지",
    coupang: "쿠팡 고지",
  },
  forbiddenPhrases: [
    "100% 보장",
    "무조건 수익",
    "확정 수익",
    "하루 10만원 보장",
    "자동 매크로",
    "VPN 우회",
    "다계정 방법",
  ],
  categories: [
    { id: "start-guide", label: "입문·출금", description: "" },
    { id: "game-reviews", label: "게임 미션 검증", description: "" },
    { id: "platforms", label: "플랫폼 비교", description: "" },
    { id: "troubleshooting", label: "문제 해결·주의", description: "" },
  ],
};

function makeDoc(body: string, category = "troubleshooting", linkId = "freecash-official"): string {
  return `---
title: "테스트 가이드"
description: "테스트 요약"
slug: "test-guide"
pubDate: "2026-12-26"
updatedDate: "2026-12-26"
category: "${category}"
tags: ["테스트"]
sources: ["https://freecash.com/"]
links: ["${linkId}"]
status: "published"
---

## 핵심 요약
- 요약 항목

## 비교표
| 항목 | 내용 |
| --- | --- |
| A | B |

## 장단점
- 장점

## 추천 대상
- 대상

${body}

## 출처
- https://freecash.com/
`;
}

test("checker blocks reward-specific forbidden phrases including bypass guidance", () => {
  const linkMap = new Map<string, LinkItem>([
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

  const vpnIssues = checkMarkdownFile(
    "src/content/posts/test.md",
    makeDoc("VPN 우회로 가입하면 됩니다."),
    { site, linkMap, target: "posts" }
  );
  assert.ok(vpnIssues.some((i) => i.rule === "forbidden-phrase" && i.message.includes("VPN 우회")));

  const macroIssues = checkMarkdownFile(
    "src/content/posts/test.md",
    makeDoc("자동 매크로로 돌리면 쉽습니다."),
    { site, linkMap, target: "posts" }
  );
  assert.ok(macroIssues.some((i) => i.rule === "forbidden-phrase" && i.message.includes("자동 매크로")));
});

test("deriveDisclosure flips hasReferral and showBanner when referral link becomes active", () => {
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
  const pending = deriveDisclosure(["freecash-official"], pendingMap, "auto");
  assert.equal(pending.hasReferral, false);
  assert.equal(pending.showBanner, false);

  const activeMap = new Map<string, LinkItem>([
    [
      "freecash-official",
      {
        ...pendingMap.get("freecash-official")!,
        status: "active",
        affiliate_url: "https://freecash.com/r/example123",
      },
    ],
  ]);
  const active = deriveDisclosure(["freecash-official"], activeMap, "auto");
  assert.equal(active.hasReferral, true);
  assert.equal(active.showBanner, true);
  assert.equal(active.hasActiveAffiliate, true);
});
