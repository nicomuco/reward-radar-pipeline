import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { Resvg } from "@resvg/resvg-js";
import { parseArgs } from "../lib/args.ts";
import { deriveDisclosure, extractLinkTokens } from "../lib/links-token.ts";
import { parseMarkdownDoc } from "../lib/markdown.ts";
import { getProjectRoot, loadLinks, loadSiteConfig } from "../lib/store.ts";
import type { LinkItem } from "../lib/types.ts";

export interface ShortSlide {
  index: number;
  kind: "hook" | "point" | "cta";
  badge: string;
  headline: string;
  body: string;
  narration: string;
  durationSec: number;
}

export interface ShortScriptBundle {
  slug: string;
  title: string;
  category: string;
  categoryLabel: string;
  postUrl: string;
  toolsUrl: string;
  hasReferral: boolean;
  showAdDisclosure: boolean;
  totalDurationSec: number;
  slides: ShortSlide[];
  uploadTitle: string;
  uploadDescription: string;
  pinnedComment: string;
  hashtags: string[];
}

interface ShortTheme {
  bgStart: string;
  bgEnd: string;
  accent: string;
  soft: string;
}

const SHORT_THEMES: Record<string, ShortTheme> = {
  "start-guide": {
    bgStart: "#081224",
    bgEnd: "#1e3a8a",
    accent: "#60a5fa",
    soft: "rgba(96, 165, 250, 0.18)",
  },
  "game-reviews": {
    bgStart: "#0f1024",
    bgEnd: "#312e81",
    accent: "#a5b4fc",
    soft: "rgba(165, 180, 252, 0.18)",
  },
  platforms: {
    bgStart: "#042322",
    bgEnd: "#0f766e",
    accent: "#2dd4bf",
    soft: "rgba(45, 212, 191, 0.18)",
  },
  troubleshooting: {
    bgStart: "#230c10",
    bgEnd: "#7c2d12",
    accent: "#fb923c",
    soft: "rgba(251, 146, 60, 0.18)",
  },
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function stripMarkdown(text: string, linkMap: Map<string, LinkItem>): string {
  return text
    .replace(
      /\{\{link:([a-z0-9][a-z0-9-]*)(?:\|([^}]+))?\}\}/g,
      (_full, id: string, label?: string) => label?.trim() || linkMap.get(id)?.name || id
    )
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function wrapKoreanLines(text: string, maxUnits = 20, maxLines = 5): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  let units = 0;

  const measure = (s: string): number => {
    let total = 0;
    for (const ch of s) {
      total += /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(ch) ? 1.8 : 1.0;
    }
    return total;
  };

  for (const word of words) {
    const w = measure(word);
    const space = current ? 0.55 : 0;
    if (current && units + space + w > maxUnits) {
      lines.push(current);
      if (lines.length === maxLines) {
        lines[maxLines - 1] = lines[maxLines - 1].replace(/[.,:;·\s]+$/, "") + "…";
        return lines;
      }
      current = word;
      units = w;
    } else {
      current = current ? `${current} ${word}` : word;
      units += space + w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function extractSummaryBullets(body: string, linkMap: Map<string, LinkItem>): string[] {
  const match = body.match(/##\s*핵심 요약\s*\n([\s\S]*?)(?=\n##\s|$)/);
  if (!match) return [];
  return match[1]
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("- "))
    .map((line) => stripMarkdown(line.slice(2).trim(), linkMap))
    .filter(Boolean)
    .slice(0, 3);
}

function buildHashtags(tags: string[], showAd: boolean): string[] {
  const out: string[] = ["#Shorts"];
  const seen = new Set<string>(["shorts"]);
  for (const raw of tags) {
    const cleaned = raw.replace(/\s+/g, "").replace(/[^0-9A-Za-z가-힣_]/g, "");
    if (!cleaned || seen.has(cleaned.toLowerCase())) continue;
    seen.add(cleaned.toLowerCase());
    out.push(`#${cleaned}`);
    if (out.length >= 6) break;
  }
  if (showAd && !seen.has("광고")) {
    out.push("#광고");
  }
  return out;
}

export function buildShortScript(params: {
  rawMarkdown: string;
  fallbackSlug: string;
  siteUrl: string;
  base: string;
  siteTitle: string;
  categoryLabelMap: Map<string, string>;
  linkMap: Map<string, LinkItem>;
}): ShortScriptBundle {
  const { data, content } = parseMarkdownDoc(params.rawMarkdown);
  const slug = typeof data.slug === "string" && data.slug.trim() ? data.slug.trim() : params.fallbackSlug;
  const title = stripMarkdown(String(data.title ?? slug), params.linkMap);
  const description = stripMarkdown(String(data.description ?? ""), params.linkMap);
  const category = String(data.category ?? "start-guide");
  const categoryLabel = params.categoryLabelMap.get(category) ?? category;
  const tags = Array.isArray(data.tags) ? data.tags.filter((v): v is string => typeof v === "string") : [];
  const fmLinks = Array.isArray(data.links) ? data.links.filter((v): v is string => typeof v === "string") : [];
  const tokenLinks = extractLinkTokens(content).map((t) => t.id);
  const mode = data.disclosure_mode === "force" ? "force" : "auto";
  const disclosure = deriveDisclosure([...fmLinks, ...tokenLinks], params.linkMap, mode);

  const cleanSite = params.siteUrl.replace(/\/+$/, "");
  const cleanBase = params.base.trim() ? `/${params.base.trim().replace(/^\/+|\/+$/g, "")}` : "";
  const postUrl = `${cleanSite}${cleanBase}/posts/${slug}/`;
  const toolsUrl = `${cleanSite}${cleanBase}/tools/`;

  const bullets = extractSummaryBullets(content, params.linkMap);
  const fallbackPoints = bullets.length > 0 ? bullets : [description];

  const slides: ShortSlide[] = [
    {
      index: 1,
      kind: "hook",
      badge: categoryLabel,
      headline: title,
      body: "광고 말고 구조와 시급 기준으로 35초 만에 정리합니다.",
      narration: `${title}. 시작 전에 꼭 알아야 할 핵심만 짧게 정리합니다.`,
      durationSec: 5,
    },
    ...fallbackPoints.map((pt, i) => ({
      index: i + 2,
      kind: "point" as const,
      badge: `핵심 ${i + 1}`,
      headline: `체크포인트 ${i + 1}`,
      body: pt,
      narration: `핵심 ${i + 1}. ${pt}`,
      durationSec: 8,
    })),
    {
      index: fallbackPoints.length + 2,
      kind: "cta",
      badge: params.siteTitle,
      headline: "시급 계산기 · 전체 비교표",
      body: disclosure.hasReferral
        ? "프로필·고정 댓글 링크에서 확인하세요. (추천인 링크 포함 · 수수료 지급 가능)"
        : "프로필·고정 댓글 링크에서 시급 계산기와 전체 가이드를 무료로 확인하세요.",
      narration: "시급 계산기와 전체 체크리스트는 고정 댓글 링크에서 바로 확인해 보세요.",
      durationSec: 7,
    },
  ];

  const totalDurationSec = slides.reduce((sum, s) => sum + s.durationSec, 0);
  const hashtags = buildHashtags(tags, disclosure.showBanner);
  const adPrefix = disclosure.hasReferral
    ? "[추천인 링크 포함] "
    : disclosure.showBanner
      ? "[제휴 링크 포함] "
      : "";
  const uploadTitle = `${adPrefix}${title}`.slice(0, 95);
  const uploadDescription = [
    `${adPrefix}${description}`,
    "",
    ...fallbackPoints.map((p, i) => `${i + 1}. ${p}`),
    "",
    `시급 계산기 · 미션 필터: ${toolsUrl}`,
    `전체 가이드 보기: ${postUrl}`,
    disclosure.hasReferral
      ? "※ 고정 댓글/원문에는 추천인 링크가 포함될 수 있으며, 가입·활동 시 운영자에게 수수료가 지급될 수 있습니다."
      : "",
    "",
    hashtags.join(" "),
  ]
    .filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""))
    .join("\n")
    .trim();

  const pinnedComment = [
    `${adPrefix}영상에서 다룬 체크리스트와 시급 계산기 바로가기`,
    `• 전체 가이드: ${postUrl}`,
    `• 시급 계산기 · 필터: ${toolsUrl}`,
  ].join("\n");

  return {
    slug,
    title,
    category,
    categoryLabel,
    postUrl,
    toolsUrl,
    hasReferral: disclosure.hasReferral,
    showAdDisclosure: disclosure.showBanner,
    totalDurationSec,
    slides,
    uploadTitle,
    uploadDescription,
    pinnedComment,
    hashtags,
  };
}

function buildSlideSvg(bundle: ShortScriptBundle, slide: ShortSlide): string {
  const theme = SHORT_THEMES[bundle.category] ?? SHORT_THEMES["start-guide"];
  const totalSlides = bundle.slides.length;
  const progressWidth = Math.round((920 * slide.index) / totalSlides);

  const headLines =
    slide.kind === "hook"
      ? wrapKoreanLines(slide.headline, 21, 4)
      : wrapKoreanLines(slide.headline, 18, 3);
  const bodyLines = wrapKoreanLines(slide.body, 22, 6);

  const headFontSize = slide.kind === "hook" ? 56 : 64;
  const headLineStep = slide.kind === "hook" ? 78 : 88;
  const headStartY = slide.kind === "hook" ? 600 : 590;
  const headSvg = headLines
    .map(
      (line, idx) =>
        `<text x="540" y="${headStartY + idx * headLineStep}" text-anchor="middle" font-family="NanumGothic" font-weight="700" font-size="${headFontSize}" fill="#f8fafc">${escapeXml(line)}</text>`
    )
    .join("\n  ");

  const bodyStartY = headStartY + headLines.length * headLineStep + 86;
  const bodySvg = bodyLines
    .map(
      (line, idx) =>
        `<text x="540" y="${bodyStartY + idx * 66}" text-anchor="middle" font-family="NanumGothic" font-weight="400" font-size="42" fill="#e2e8f0">${escapeXml(line)}</text>`
    )
    .join("\n  ");

  const adBadge = bundle.hasReferral
    ? `<g>
    <rect x="650" y="130" width="350" height="58" rx="29" fill="#f59e0b" fill-opacity="0.22" stroke="#fbbf24" stroke-width="2" />
    <text x="825" y="168" text-anchor="middle" font-family="NanumGothic" font-weight="700" font-size="26" fill="#fde68a">추천인 링크 포함</text>
  </g>`
    : "";

  const ctaBox =
    slide.kind === "cta"
      ? `<g>
    <rect x="110" y="1290" width="860" height="120" rx="28" fill="${theme.accent}" />
    <text x="540" y="1364" text-anchor="middle" font-family="NanumGothic" font-weight="700" font-size="38" fill="#0f172a">고정 댓글 · 프로필 링크 확인</text>
  </g>`
      : "";

  const badgeW = Math.max(200, slide.badge.length * 34 + 70);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bgStart}" />
      <stop offset="100%" stop-color="${theme.bgEnd}" />
    </linearGradient>
  </defs>

  <rect width="1080" height="1920" fill="url(#bg)" />
  <circle cx="940" cy="240" r="320" fill="${theme.accent}" fill-opacity="0.11" />
  <circle cx="140" cy="1760" r="280" fill="${theme.accent}" fill-opacity="0.09" />

  <rect x="80" y="76" width="920" height="12" rx="6" fill="#ffffff" fill-opacity="0.16" />
  <rect x="80" y="76" width="${progressWidth}" height="12" rx="6" fill="${theme.accent}" />

  <rect x="80" y="130" width="${badgeW}" height="58" rx="29" fill="${theme.soft}" stroke="${theme.accent}" stroke-width="2" />
  <text x="${80 + badgeW / 2}" y="168" text-anchor="middle" font-family="NanumGothic" font-weight="700" font-size="28" fill="${theme.accent}">${escapeXml(slide.badge)}</text>
  ${adBadge}

  <rect x="64" y="340" width="952" height="1180" rx="44" fill="#0f172a" fill-opacity="0.46" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2" />
  <rect x="460" y="420" width="160" height="8" rx="4" fill="${theme.accent}" />

  ${headSvg}
  ${bodySvg}
  ${ctaBox}

  <line x1="80" y1="1680" x2="1000" y2="1680" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2" />
  <text x="80" y="1750" font-family="NanumGothic" font-weight="700" font-size="34" fill="#f8fafc">리워드 레이더</text>
  <text x="1000" y="1750" text-anchor="end" font-family="NanumGothic" font-weight="400" font-size="28" fill="#cbd5e1">${slide.index} / ${totalSlides}</text>
  <text x="540" y="1820" text-anchor="middle" font-family="NanumGothic" font-weight="400" font-size="24" fill="#94a3b8">nicomuco.github.io/reward-radar-pipeline</text>
</svg>`;
}

function buildUploadMarkdown(bundle: ShortScriptBundle): string {
  return `# 쇼츠 업로드 메타데이터: ${bundle.title}

- 예상 길이: 약 ${bundle.totalDurationSec}초 (${bundle.slides.length}장 세로형 1080x1920)
- 카테고리: \`${bundle.category}\` (${bundle.categoryLabel})
- 추천인 고지 포함: ${bundle.hasReferral ? "예 (`[추천인 링크 포함]`, `#광고`)" : "아니오"}

## 제목 (복사용)
\`\`\`text
${bundle.uploadTitle}
\`\`\`

## 설명 (복사용)
\`\`\`text
${bundle.uploadDescription}
\`\`\`

## 고정 댓글 (복사용)
\`\`\`text
${bundle.pinnedComment}
\`\`\`

## 슬라이드별 내레이션 대본 (TTS·더빙용)
${bundle.slides.map((s) => `${s.index}. [${s.durationSec}초 / ${s.badge}] ${s.narration}`).join("\n")}
`;
}

function detectVideoEncoder(): "h264_nvenc" | "libx264" {
  const probe = spawnSync("ffmpeg", ["-hide_banner", "-encoders"], { encoding: "utf8" });
  if (probe.status === 0 && probe.stdout.includes("h264_nvenc")) {
    return "h264_nvenc";
  }
  return "libx264";
}

function renderShortMp4(params: {
  slidePaths: string[];
  durations: number[];
  outMp4: string;
}): { ok: boolean; encoder: string; error?: string } {
  const totalSec = params.durations.reduce((a, b) => a + b, 0);
  const fadeSec = 0.4;
  const encoder = detectVideoEncoder();

  const inputs: string[] = [];
  for (let i = 0; i < params.slidePaths.length; i++) {
    inputs.push("-loop", "1", "-t", String(params.durations[i]), "-i", params.slidePaths[i]);
  }
  // 유튜브/릴스/틱톡 호환 무음 스테레오 오디오 트랙 추가
  inputs.push("-f", "lavfi", "-t", String(totalSec), "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");

  const filters: string[] = [];
  let prev = "[0:v]";
  let offset = 0;
  for (let i = 1; i < params.slidePaths.length; i++) {
    offset += params.durations[i - 1] - fadeSec;
    const outLabel = i === params.slidePaths.length - 1 ? "[vout]" : `[v${i}]`;
    filters.push(
      `${prev}[${i}:v]xfade=transition=fade:duration=${fadeSec}:offset=${offset.toFixed(2)}${outLabel}`
    );
    prev = outLabel;
  }
  const finalV = params.slidePaths.length > 1 ? "[vout]" : "[0:v]";
  const audioIdx = params.slidePaths.length;

  const args = [
    "-y",
    ...inputs,
    "-filter_complex",
    filters.length > 0 ? filters.join(";") : "null",
    "-map",
    finalV,
    "-map",
    `${audioIdx}:a`,
    "-c:v",
    encoder,
    "-pix_fmt",
    "yuv420p",
    "-r",
    "30",
    ...(encoder === "h264_nvenc" ? ["-preset", "p4", "-cq", "24"] : ["-preset", "medium", "-crf", "22"]),
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-shortest",
    "-movflags",
    "+faststart",
    params.outMp4,
  ];

  const run = spawnSync("ffmpeg", args, { encoding: "utf8" });
  if (run.status === 0) {
    return { ok: true, encoder };
  }
  if (encoder === "h264_nvenc") {
    // NVENC 드라이버/세션 오류 시 libx264 자동 폴백
    const fallbackArgs = args.map((v) =>
      v === "h264_nvenc" ? "libx264" : v === "p4" ? "medium" : v === "-cq" ? "-crf" : v
    );
    const retry = spawnSync("ffmpeg", fallbackArgs, { encoding: "utf8" });
    if (retry.status === 0) {
      return { ok: true, encoder: "libx264" };
    }
    return { ok: false, encoder: "libx264", error: retry.stderr?.slice(-600) || "ffmpeg failed" };
  }
  return { ok: false, encoder, error: run.stderr?.slice(-600) || "ffmpeg failed" };
}

export async function runShortsCommand(args: string[], root?: string): Promise<number> {
  const { flags } = parseArgs(args);
  const targetSlug = typeof flags.slug === "string" ? flags.slug.trim() : "";
  const all = Boolean(flags.all);
  const render = Boolean(flags.render);

  if (!targetSlug && !all) {
    console.error("사용법: npm run pipe -- shorts (--slug <slug> | --all) [--render]");
    return 1;
  }

  const projectRoot = getProjectRoot(root);
  const site = loadSiteConfig(projectRoot);
  const linksFile = loadLinks(projectRoot);
  const linkMap = new Map(linksFile.links.map((l) => [l.id, l]));
  const categoryLabelMap = new Map(site.categories.map((c) => [c.id, c.label]));

  const postsDir = path.join(projectRoot, "src", "content", "posts");
  const files = all
    ? fs.readdirSync(postsDir).filter((f) => f.endsWith(".md")).sort()
    : [`${targetSlug}.md`];

  const fontsDir = path.join(projectRoot, "cli", "assets", "fonts");
  const fontFiles = ["NanumGothic.ttf", "NanumGothicBold.ttf"]
    .map((f) => path.join(fontsDir, f))
    .filter((f) => fs.existsSync(f));

  if (render && fontFiles.length === 0) {
    console.error("한글 폰트 파일이 없습니다: cli/assets/fonts/NanumGothic*.ttf");
    return 1;
  }

  const outBase = path.join(projectRoot, "dist-shorts");
  fs.mkdirSync(outBase, { recursive: true });

  const indexRows: string[] = [];

  for (const fileName of files) {
    const postPath = path.join(postsDir, fileName);
    if (!fs.existsSync(postPath)) {
      console.error(`포스트를 찾을 수 없습니다: src/content/posts/${fileName}`);
      return 1;
    }

    const raw = fs.readFileSync(postPath, "utf8");
    const bundle = buildShortScript({
      rawMarkdown: raw,
      fallbackSlug: fileName.slice(0, -3),
      siteUrl: site.siteUrl,
      base: site.base,
      siteTitle: site.siteTitle,
      categoryLabelMap,
      linkMap,
    });

    const slugDir = path.join(outBase, bundle.slug);
    fs.mkdirSync(slugDir, { recursive: true });

    fs.writeFileSync(path.join(slugDir, "script.json"), JSON.stringify(bundle, null, 2), "utf8");
    fs.writeFileSync(path.join(slugDir, "upload-meta.md"), buildUploadMarkdown(bundle), "utf8");

    let mp4Status = "미렌더링 (`--render`로 생성)";
    if (render) {
      const slidesDir = path.join(slugDir, "slides");
      fs.mkdirSync(slidesDir, { recursive: true });
      const slidePaths: string[] = [];
      for (const slide of bundle.slides) {
        const svg = buildSlideSvg(bundle, slide);
        const resvg = new Resvg(svg, {
          font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "NanumGothic" },
          fitTo: { mode: "width", value: 1080 },
        });
        const png = resvg.render().asPng();
        const slidePath = path.join(slidesDir, `${String(slide.index).padStart(2, "0")}.png`);
        fs.writeFileSync(slidePath, png);
        slidePaths.push(slidePath);
      }

      const outMp4 = path.join(slugDir, "short.mp4");
      const res = renderShortMp4({
        slidePaths,
        durations: bundle.slides.map((s) => s.durationSec),
        outMp4,
      });
      if (!res.ok) {
        console.error(`쇼츠 MP4 렌더링 실패 (${bundle.slug}): ${res.error}`);
        return 1;
      }
      const sizeKb = Math.round(fs.statSync(outMp4).size / 1024);
      mp4Status = `완료 (\`short.mp4\`, ${sizeKb}KB, ${res.encoder})`;
      console.log(`쇼츠 MP4 생성: dist-shorts/${bundle.slug}/short.mp4 (${sizeKb}KB, ${res.encoder})`);
    } else {
      console.log(`쇼츠 대본·메타 생성: dist-shorts/${bundle.slug}/ (슬라이드 ${bundle.slides.length}장, 약 ${bundle.totalDurationSec}초)`);
    }

    indexRows.push(
      `| [${bundle.title}](./${bundle.slug}/upload-meta.md) | \`${bundle.category}\` | 약 ${bundle.totalDurationSec}초 | ${bundle.hasReferral ? "추천인 포함" : "일반"} | ${mp4Status} |`
    );
  }

  if (all && indexRows.length > 0) {
    const indexMd = `# 쇼츠 제작 허브 (\`dist-shorts/\`)

| 영상 제목 | 카테고리 | 길이 | 고지 | MP4 상태 |
| --- | --- | --- | --- | --- |
${indexRows.join("\n")}

## 재생성 명령어

\`\`\`powershell
# 대본 · 업로드 메타데이터만 생성
npm run pipe -- shorts --all

# 1080x1920 세로형 MP4까지 렌더링
npm run pipe -- shorts --all --render
\`\`\`
`;
    fs.writeFileSync(path.join(outBase, "INDEX.md"), indexMd, "utf8");
    console.log(`쇼츠 인덱스 생성: dist-shorts/INDEX.md (${indexRows.length}편)`);
  }

  return 0;
}
