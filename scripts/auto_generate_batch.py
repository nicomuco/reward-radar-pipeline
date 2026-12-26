"""Standalone Content Generator for Windows Task Scheduler (independent of agy session).

- Uses GEMINI_API_KEY from Windows environment (never logs or stores the key)
- Generates 3 new unique reward-radar guide posts + 8-cut SFW glossy HD shorts storyboards
- Validates with `check --target all`, `share --all`, `npm test`, `npm run build`
- Pushes verified posts to origin/main (updates web hub & Telegram queue)
- Starts reForge(7862) only if offline, generates 3 HD glossy shorts, then stops reForge if started
- Appends slugs to data/shorts-posted.yaml and writes to D:\\AI-project\\EGO_works\\자동수익활동\\content_generation_history.log
"""

from __future__ import annotations

import datetime as dt
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

WORKSPACE_ROOT = Path("D:/AI-project/EGO_works/자동수익활동")
PROJECT_ROOT = WORKSPACE_ROOT / "reward-radar-pipeline"
LOG_PATH = WORKSPACE_ROOT / "content_generation_history.log"
REFORGE_BAT = Path("D:/AI-project/이미지생성기/stable-diffusion-webui-reForge/webui-user.bat")
POSTS_DIR = PROJECT_ROOT / "src" / "content" / "posts"
TOPICS_PATH = PROJECT_ROOT / "data" / "topics.yaml"
SHORTS_STATE_PATH = PROJECT_ROOT / "data" / "shorts-posted.yaml"

sys.path.insert(0, str(PROJECT_ROOT / "scripts"))


def now_stamp() -> str:
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def append_log(line: str) -> None:
    with LOG_PATH.open("a", encoding="utf-8") as f:
        f.write(f"[{now_stamp()}] {line}\n")


def existing_slugs() -> list[str]:
    if not POSTS_DIR.exists():
        return []
    return sorted(p.stem for p in POSTS_DIR.glob("*.md"))


def run_cmd(cmd: list[str], cwd: Path = PROJECT_ROOT) -> subprocess.CompletedProcess:
    exe = cmd[0]
    if exe == "npm":
        resolved = shutil.which("npm.cmd") or shutil.which("npm") or "npm.cmd"
        cmd = [resolved, *cmd[1:]]
    elif exe == "git":
        resolved = shutil.which("git.exe") or shutil.which("git") or "git"
        cmd = [resolved, *cmd[1:]]
    return subprocess.run(cmd, cwd=str(cwd), capture_output=True, text=True, encoding="utf-8", errors="replace", shell=False)


def gemini_generate_json(api_key: str, prompt: str) -> list[dict]:
    """Call Gemini REST API directly (zero extra SDK dependency)."""
    model = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.65, "responseMimeType": "application/json"},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=120) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    return json.loads(text)


def is_reforge_ready() -> bool:
    try:
        with urllib.request.urlopen("http://127.0.0.1:7862/sdapi/v1/sd-models", timeout=4) as r:
            return r.status == 200
    except Exception:
        return False


def main() -> int:
    dry_run = "--dry-run" in sys.argv
    slugs_now = existing_slugs()
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()

    if dry_run:
        msg = f"DRY_RUN | existing_posts={len(slugs_now)} | gemini_key_set={bool(api_key)} | reforge_ready={is_reforge_ready()}"
        print(msg)
        append_log(msg)
        return 0

    if not api_key:
        append_log("NEED_KEY | GEMINI_API_KEY 미설정 — 환경변수 등록 필요")
        return 1

    today = dt.date.today().isoformat()
    prompt = f"""당신은 한국어 리워드·앱테크 검증 사이트 '리워드 레이더'의 편집자입니다.
기존 발행된 슬러그 목록(절대 중복 금지): {slugs_now}

아래 규칙을 100% 지켜서 신규 가이드 글 3편을 JSON 배열로 반환하세요.
규칙:
- 각 항목 필드: slug(영문 소문자·하이픈), title, description, category("start-guide"|"game-reviews"|"platforms"|"troubleshooting"), tags(문자열 4~5개), markdown(frontmatter 제외 본문), accent_hex("0x38BDF8" 형식), badge_color("&H00F8BD38&" 형식), character_en(영문 SFW 오리지널 애니 여성 캐릭터 묘사, 평범한 무지 이너·높은 네크라인 필수), scenes(8개 배열: id 1..8, badge, headline, subtag, narration(한국어 짧은 구어체), highlights(1~2개), prompt(영문 장면·표정·제스처·배경), motion("zoom_in"|"zoom_out"|"pan_right"|"pan_left"))
- 본문 markdown 필수 헤딩: "## 핵심 요약"(불릿 3개), "## 비교표"(마크다운 표), "## 장단점", "## 추천 대상"(하위 "### 이런 분께 추천" 불릿 포함), "## 출처"
- 링크는 반드시 단독 토큰 {{{{link:freecash-official|Freecash}}}}, {{{{link:swagbucks-official|Swagbucks}}}}, {{{{link:ysense-official|ySense}}}}, {{{{link:paypal-kr|PayPal}}}} 만 사용 (절대 [텍스트]({{{{link:...}}}}) 금지)
- 절대 금지어: "직접 써보니", "제가 직접 구매해", "내가 직접 써본", "100% 보장", "무조건 수익", "확정 수익", "하루 10만원 보장", "기적의", "자동 매크로", "VPN 우회", "다계정 방법"
- 3편의 character_en은 서로 다른 머리색·스타일·의상 컨셉으로 완전히 다르게 구성하세요.
"""
    try:
        items = gemini_generate_json(api_key, prompt)
        if not isinstance(items, list) or len(items) < 1:
            raise ValueError("Empty generation result")
    except Exception as exc:
        append_log(f"FAILED | Gemini 생성 오류: {exc}")
        return 1

    created_files: list[Path] = []
    created_slugs: list[str] = []
    try:
        for item in items[:3]:
            slug = re.sub(r"[^a-z0-9-]+", "-", str(item["slug"]).lower()).strip("-")
            if not slug or slug in slugs_now or slug in created_slugs:
                continue
            category = item["category"] if item["category"] in ("start-guide", "game-reviews", "platforms", "troubleshooting") else "start-guide"
            tags_json = json.dumps(item.get("tags", ["앱테크", "리워드"]), ensure_ascii=False)
            fm = f"""---
title: {json.dumps(str(item['title']), ensure_ascii=False)}
description: {json.dumps(str(item['description']), ensure_ascii=False)}
slug: {json.dumps(slug, ensure_ascii=False)}
pubDate: "{today}"
updatedDate: "{today}"
category: "{category}"
tags: {tags_json}
sources:
  - "https://freecash.com/"
links:
  - "freecash-official"
status: "published"
---

{item['markdown'].strip()}
"""
            out_md = POSTS_DIR / f"{slug}.md"
            out_md.write_text(fm, encoding="utf-8")
            created_files.append(out_md)
            created_slugs.append(slug)

        if not created_slugs:
            append_log("FAILED | 유효한 신규 슬러그 0건")
            return 1

        # 검증 단계 (실패 시 방금 만든 파일 롤백!)
        for cmd in (["npm", "run", "pipe", "--", "check", "--target", "all"], ["npm", "run", "pipe", "--", "share", "--all"], ["npm", "test"], ["npm", "run", "build"]):
            res = run_cmd(cmd)
            if res.returncode != 0:
                for f in created_files:
                    f.unlink(missing_ok=True)
                append_log(f"FAILED | 검증 실패({' '.join(cmd)}): {res.stderr[-200:].replace(chr(10),' ')}")
                return 1

        # GitHub 푸시 (웹 허브 & 텔레그램 자동 반영)
        run_cmd(["git", "add", "--", "src/content/posts", "data/topics.yaml", "data/links.yaml", "dist-social", "public/og"])
        run_cmd(["git", "commit", "-m", f"publish(auto): add {len(created_slugs)} reward guides ({','.join(created_slugs)})"])
        push = run_cmd(["git", "push", "origin", "main"])
        if push.returncode != 0:
            append_log(f"WARN | Git push 실패: {push.stderr[-160:].replace(chr(10),' ')}")

        # reForge 자동 기동 (필요 시) -> 쇼츠 3편 생성 -> 종료
        started_proc = None
        if not is_reforge_ready() and REFORGE_BAT.exists():
            cmd_line = f'cmd.exe /c ""{REFORGE_BAT}" --skip-torch-cuda-test --no-half-vae"'
            started_proc = subprocess.Popen(
                cmd_line,
                cwd=str(REFORGE_BAT.parent),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                shell=False,
            )
            for _ in range(40):
                if is_reforge_ready():
                    break
                time.sleep(3)

        shorts_done = []
        try:
            if is_reforge_ready():
                import build_shorts_hd_batch as hd
                hd.ensure_sd_model()
                vig = PROJECT_ROOT / "dist-shorts" / "f2p-vs-payback-hourly-wage" / "pro_hd" / "vignette.png"
                hd.make_vignette_overlay(vig)
                bgm = PROJECT_ROOT / "cli" / "assets" / "audio" / "bgm_lofi_tech.wav"
                sfx = PROJECT_ROOT / "cli" / "assets" / "audio" / "sfx_whoosh.wav"
                for idx, item in enumerate(items[:3]):
                    slug = re.sub(r"[^a-z0-9-]+", "-", str(item["slug"]).lower()).strip("-")
                    if slug not in created_slugs:
                        continue
                    ep = {
                        "slug": slug,
                        "accent_hex": item.get("accent_hex", "0x38BDF8"),
                        "badge_color": item.get("badge_color", "&H00F8BD38&"),
                        "character": item["character_en"],
                        "seed_base": int(time.time()) % 900000 + idx * 1000,
                        "scenes": item["scenes"],
                    }
                    hd.build_episode(ep, vig, bgm, sfx)
                    # upload-meta.md 생성을 위해 기존 shorts 명령도 호출(메타만)
                    run_cmd(["npm", "run", "pipe", "--", "shorts", "--slug", slug])
                    shorts_done.append(slug)
        finally:
            if started_proc is not None:
                subprocess.run(["taskkill", "/F", "/T", "/PID", str(started_proc.pid)], capture_output=True)

        # shorts-posted.yaml 대기열 추가
        if shorts_done and SHORTS_STATE_PATH.exists():
            txt = SHORTS_STATE_PATH.read_text(encoding="utf-8")
            add_lines = "".join(f"  - {s}\n" for s in shorts_done)
            SHORTS_STATE_PATH.write_text(txt.rstrip() + "\n" + add_lines, encoding="utf-8")

        append_log(f"GENERATED | 신규글={len(created_slugs)}편({','.join(created_slugs)}) | HD쇼츠={len(shorts_done)}편")
        return 0
    except Exception as exc:
        append_log(f"FAILED | 예외: {exc}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
