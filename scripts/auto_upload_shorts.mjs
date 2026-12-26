// Standalone Shorts Auto-Uploader for Windows Task Scheduler (independent of agy session)
// Usage: ego-browser nodejs -e "await import('file:///D:/AI-project/EGO_works/자동수익활동/reward-radar-pipeline/scripts/auto_upload_shorts.mjs')"
// Optional dry-run flag via file: scripts/.upload-dry-run (or env DRY_RUN not inherited by ego-browser)

const fs = await import("node:fs/promises");

const WORKSPACE_ROOT = "D:/AI-project/EGO_works/자동수익활동";
const PROJECT_ROOT = `${WORKSPACE_ROOT}/reward-radar-pipeline`;
const STATE_PATH = `${PROJECT_ROOT}/data/shorts-posted.yaml`;
const LOG_PATH = `${WORKSPACE_ROOT}/shorts_upload_history.log`;
const DRY_RUN_FLAG = `${PROJECT_ROOT}/scripts/.upload-dry-run`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

async function appendLog(line) {
  await fs.appendFile(LOG_PATH, `[${nowStamp()}] ${line}\n`, "utf8");
}

function parseShortsState(yamlText) {
  const posted = [];
  const queue = [];
  let section = "";
  let current = null;
  for (const rawLine of yamlText.replace(/\r\n/g, "\n").split("\n")) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (trimmed === "posted:") {
      if (current) { posted.push(current); current = null; }
      section = "posted";
      continue;
    }
    if (trimmed === "queue:") {
      if (current) { posted.push(current); current = null; }
      section = "queue";
      continue;
    }
    if (section === "queue" && trimmed.startsWith("- ")) {
      queue.push(trimmed.slice(2).trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    if (section === "posted") {
      if (trimmed.startsWith("- slug:")) {
        if (current) posted.push(current);
        current = { slug: trimmed.slice("- slug:".length).trim().replace(/^["']|["']$/g, "") };
      } else if (current && trimmed.includes(":")) {
        const idx = trimmed.indexOf(":");
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
        current[k] = v;
      }
    }
  }
  if (current) posted.push(current);
  return { posted, queue };
}

function serializeShortsState(state) {
  const lines = ["# 3개 플랫폼(YouTube Shorts, Instagram Reels, TikTok) HD 쇼츠 게시 이력 및 대기열", "posted:"];
  for (const item of state.posted) {
    lines.push(`  - slug: ${item.slug}`);
    for (const [k, v] of Object.entries(item)) {
      if (k === "slug") continue;
      lines.push(`    ${k}: "${String(v).replace(/"/g, '\\"')}"`);
    }
  }
  lines.push("queue:");
  for (const q of state.queue) {
    lines.push(`  - ${q}`);
  }
  return lines.join("\n") + "\n";
}

function extractMetaBlock(md, heading) {
  const re = new RegExp(`##\\s*${heading}[\\s\\S]*?\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``);
  const m = md.replace(/\r\n/g, "\n").match(re);
  return m ? m[1].trim() : "";
}

async function exists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

async function main() {
  const isDryRun = await exists(DRY_RUN_FLAG);
  const rawState = await fs.readFile(STATE_PATH, "utf8");
  const state = parseShortsState(rawState);
  const postedSlugs = new Set(state.posted.map((p) => p.slug));
  const nextSlug = state.queue.find((s) => !postedSlugs.has(s));

  if (!nextSlug) {
    await appendLog("SKIP | 대기열 비어있음");
    console.log("Queue is empty.");
    return;
  }

  const mp4 = `${PROJECT_ROOT}/dist-shorts/${nextSlug}/pro_hd/short_pro_hd.mp4`;
  const metaPath = `${PROJECT_ROOT}/dist-shorts/${nextSlug}/upload-meta.md`;
  if (!(await exists(mp4)) || !(await exists(metaPath))) {
    await appendLog(`FAILED | slug=${nextSlug} | 사유=MP4 또는 upload-meta.md 누락`);
    console.error(`Missing files for ${nextSlug}`);
    return;
  }

  const metaMd = await fs.readFile(metaPath, "utf8");
  const rawTitle = extractMetaBlock(metaMd, "제목 \\(복사용\\)");
  const ytTitle = (rawTitle.includes("#Shorts") ? rawTitle : `${rawTitle} #Shorts`).slice(0, 100);
  const ytDesc = extractMetaBlock(metaMd, "설명 \\(복사용\\)");
  const pinComment = extractMetaBlock(metaMd, "고정 댓글 \\(복사용\\)");
  const igTtCaption = `${rawTitle}\n\n${ytDesc.split("\n").slice(0, 9).join("\n")}\n\n#Shorts #무과금게임 #게임리워드 #광고`.slice(0, 2100);

  if (isDryRun) {
    console.log("[DRY-RUN] Next slug:", nextSlug);
    console.log("[DRY-RUN] MP4:", mp4);
    console.log("[DRY-RUN] YT Title:", ytTitle);
    console.log("[DRY-RUN] Remaining queue:", state.queue.length);
    await appendLog(`DRY_RUN | slug=${nextSlug} | 대기=${state.queue.length}편`);
    return;
  }

  const spaceName = `rr-auto-upload-${Date.now()}`;
  const task = await createTaskSpace(spaceName);
  let ytUrl = "SKIP";
  let igUrl = "SKIP";
  let ttUrl = "SKIP";
  const blocked = [];

  try {
    // 1) YouTube Shorts
    const p1 = task.page("p1");
    await p1.goto("https://studio.youtube.com/");
    await new Promise((r) => setTimeout(r, 2500));
    const ytLoggedOut = await p1.evaluate(() =>
      location.href.includes("accounts.google.com") || document.body.innerText.includes("현재 로그아웃 상태임")
    );
    if (ytLoggedOut) {
      blocked.push("YouTube(로그인필요)");
    } else {
      await p1.evaluate(() => {
        [...document.querySelectorAll("ytcp-button, button")].filter((b) => ["계속", "닫기"].includes(b.textContent?.trim() ?? "")).forEach((b) => b.click());
      });
      await sleep(600);
      await p1.keyboard.press("Escape");
      await sleep(300);
      await p1.evaluate(() => document.querySelector("ytcp-button#create-icon, button[aria-label='만들기']")?.click());
      await sleep(600);
      await p1.evaluate(() => {
        const item = [...document.querySelectorAll("tp-yt-paper-item, [role='menuitem']")].find((e) => e.textContent?.includes("동영상 업로드"));
        item?.click();
      });
      await p1.waitForSelector("input[type='file']", { timeout: 10_000 });
      await p1.setInputFiles("input[type='file']", [mp4]);
      await p1.waitForFunction(() => document.body.innerText.includes("세부정보") && document.body.innerText.includes("아동용"), undefined, { timeout: 30_000 });
      await sleep(1000);

      ytUrl = await p1.evaluate(() => {
        const a = [...document.querySelectorAll("a[href*='youtube.com/shorts/'], a[href*='youtu.be/']")][0];
        return a ? a.href : "PENDING";
      });

      await p1.evaluate(() => document.querySelector("#title-textarea #textbox")?.focus());
      await p1.keyboard.press("Control+a");
      await p1.keyboard.press("Backspace");
      await p1.keyboard.insertText(ytTitle);
      await sleep(300);
      await p1.evaluate(() => document.querySelector("#description-textarea #textbox")?.focus());
      await p1.keyboard.press("Control+a");
      await p1.keyboard.press("Backspace");
      await p1.keyboard.insertText(ytDesc);
      await sleep(400);
      await p1.evaluate(() => document.querySelector("tp-yt-paper-radio-button[name='VIDEO_MADE_FOR_KIDS_NOT_MFK']")?.click());
      await sleep(400);
      for (let i = 0; i < 3; i++) {
        await p1.evaluate(() => document.querySelector("ytcp-uploads-dialog #next-button")?.click());
        await sleep(900);
      }
      await p1.evaluate(() => document.querySelector("tp-yt-paper-radio-button[name='PUBLIC']")?.click());
      await sleep(500);
      await p1.evaluate(() => document.querySelector("ytcp-uploads-dialog #done-button")?.click());
      await p1.waitForFunction(() => Boolean(document.querySelector("ytcp-video-share-dialog")) || document.body.innerText.includes("게시된 동영상"), undefined, { timeout: 25_000 }).catch(() => {});

      const shortIdMatch = ytUrl.match(/shorts\/([A-Za-z0-9_-]+)/);
      if (shortIdMatch && pinComment) {
        await p1.goto(`https://www.youtube.com/watch?v=${shortIdMatch[1]}`);
        await sleep(2500);
        await p1.evaluate(() => window.scrollBy(0, 500));
        await sleep(1000);
        await p1.click("loc=css:#simplebox-placeholder").catch(() => {});
        await p1.waitForSelector("loc=css:#contenteditable-root", { timeout: 5_000 }).catch(() => {});
        await p1.click("loc=css:#contenteditable-root").catch(() => {});
        await p1.keyboard.insertText(pinComment);
        await sleep(400);
        await p1.evaluate(() => document.querySelector("#submit-button button")?.click());
        await sleep(1800);
      }
    }

    // 2) Instagram Reels
    const p2 = await task.newPage();
    await p2.goto("https://www.instagram.com/");
    await sleep(2000);
    const igLoggedOut = await p2.evaluate(() => Boolean(document.querySelector("input[name='email'], input[name='username']")));
    if (igLoggedOut) {
      blocked.push("Instagram(로그인필요)");
    } else {
      await p2.evaluate(() => {
        const el = [...document.querySelectorAll("a, div[role='button'], svg[aria-label='새로운 게시물']")].find((x) =>
          x.getAttribute("aria-label") === "새로운 게시물" || x.textContent?.trim() === "게시물" || x.querySelector?.("svg[aria-label='새로운 게시물']")
        );
        el?.click();
      });
      await sleep(1000);
      const hasIgFile = await p2.evaluate(() => Boolean(document.querySelector("input[type='file']")));
      if (hasIgFile) {
        await p2.setInputFiles("input[type='file']", [mp4]);
        await sleep(2000);
        for (let i = 0; i < 2; i++) {
          await p2.evaluate(() => {
            const dlg = document.querySelector("[role='dialog']");
            const btn = [...(dlg?.querySelectorAll("div[role='button'], button") ?? [])].find((b) => b.textContent?.trim() === "다음");
            btn?.click();
          });
          await sleep(1200);
        }
        const igFocus = await p2.evaluate(() => {
          const el = document.querySelector("[role='dialog'] div[contenteditable='true']");
          if (el) { el.focus(); el.click(); return true; }
          return false;
        });
        if (igFocus) {
          await p2.keyboard.insertText(igTtCaption);
          await sleep(500);
          await p2.evaluate(() => {
            const dlg = document.querySelector("[role='dialog']");
            const btn = [...(dlg?.querySelectorAll("div[role='button'], button") ?? [])].find((b) => b.textContent?.trim() === "공유하기");
            btn?.click();
          });
          for (let i = 0; i < 12; i++) {
            const txt = await p2.evaluate(() => document.querySelector("[role='dialog']")?.innerText ?? "");
            if (txt.includes("공유되었습니다")) { igUrl = "https://www.instagram.com/nicom_uco/reels/"; break; }
            await sleep(4000);
          }
        }
      } else {
        blocked.push("Instagram(업로드버튼미발견)");
      }
    }

    // 3) TikTok Studio
    const p3 = await task.newPage();
    await p3.goto("https://www.tiktok.com/tiktokstudio/upload");
    await sleep(2500);
    const ttLoggedOut = await p3.evaluate(() => location.href.includes("/login") || document.body.innerText.includes("로그인"));
    const hasTtFile = await p3.evaluate(() => Boolean(document.querySelector("input[type='file']")));
    if (ttLoggedOut || !hasTtFile) {
      blocked.push("TikTok(로그인필요)");
    } else {
      await p3.setInputFiles("input[type='file']", [mp4]);
      await p3.waitForFunction(() => document.body.innerText.includes("업로드됨") || document.body.innerText.includes("1080P"), undefined, { timeout: 30_000 }).catch(() => {});
      await sleep(1000);
      await p3.evaluate(() => {
        [...document.querySelectorAll("button")].filter((b) => ["확인", "취소"].includes(b.textContent?.trim() ?? "")).forEach((b) => b.click());
      });
      await sleep(400);
      const ttFocus = await p3.evaluate(() => {
        const el = document.querySelector("div[contenteditable='true']");
        if (el) { el.focus(); return true; }
        return false;
      });
      if (ttFocus) {
        await p3.keyboard.press("Control+a");
        await p3.keyboard.press("Backspace");
        await p3.keyboard.insertText(igTtCaption);
        await sleep(600);
        await p3.evaluate(() => {
          const btns = [...document.querySelectorAll("button")].filter((b) => b.textContent?.trim() === "게시" && !b.disabled);
          btns[btns.length - 1]?.click();
        });
        await sleep(3000);
        ttUrl = "https://www.tiktok.com/@boygam06";
      }
    }

    if (blocked.length === 3) {
      await appendLog(`BLOCKED | slug=${nextSlug} | 사유=${blocked.join(",")}`);
      return;
    }

    const newPosted = {
      slug: nextSlug,
      posted_at: new Date().toISOString(),
      youtube_url: ytUrl,
      instagram_url: igUrl,
      tiktok_url: ttUrl,
      ...(blocked.length > 0 ? { note: `partial:${blocked.join(",")}` } : {}),
    };
    state.posted.push(newPosted);
    state.queue = state.queue.filter((s) => s !== nextSlug);
    await fs.writeFile(STATE_PATH, serializeShortsState(state), "utf8");

    const statusTag = blocked.length > 0 ? `PARTIAL(${blocked.join(",")})` : "UPLOADED";
    await appendLog(`${statusTag} | slug=${nextSlug} | YT=${ytUrl} | IG=${igUrl} | TT=${ttUrl} | 잔여대기=${state.queue.length}편`);
  } finally {
    await task.finish({ keep: [] }).catch(() => {});
  }
}

main().catch(async (err) => {
  await appendLog(`ERROR | ${err?.message || String(err)}`).catch(() => {});
  console.error(err);
  process.exitCode = 1;
});
