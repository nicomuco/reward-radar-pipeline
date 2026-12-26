# 2단계 쇼츠 자동 생성 가이드 (`reward-radar-pipeline`)

`src/content/posts/`의 검증 가이드 글을 **유튜브 쇼츠 · 인스타 릴스 · 틱톡용 9:16 세로형(1080×1920) 카드 영상(한국어 AI 내레이션 포함)**과 **업로드 메타데이터(제목·설명·고정 댓글·내레이션 대본)**로 자동 변환합니다.

## 기본 명령어

```powershell
# MVP 전체 6편의 쇼츠 대본 + 업로드 메타데이터 생성
npm run pipe -- shorts --all

# 한국어 AI 내레이션(edge-tts, -14 LUFS 정규화) 포함 1080x1920 MP4 렌더링
npm run pipe -- shorts --all --render

# 남성 목소리로 변경 (기본: ko-KR-SunHiNeural 여성)
npm run pipe -- shorts --all --render --voice ko-KR-InJoonNeural

# 특정 글 1편만 생성·렌더링 / 무음 베이스 렌더링
npm run pipe -- shorts --slug f2p-vs-payback-hourly-wage --render
npm run pipe -- shorts --slug f2p-vs-payback-hourly-wage --render --no-tts
```

## 생성 결과물 (`dist-shorts/<slug>/`)

- `script.json` — 슬라이드 5장 구조, 내레이션 대본, 실제 음성 기반 길이, 메타데이터 JSON
- `upload-meta.md` — 복붙용 제목, 설명, 해시태그(`#Shorts`, `#광고`), 고정 댓글 URL, 더빙 대본
- `slides/01.png` ~ `05.png` — 1080×1920 세로형 고가독성 카드 이미지
- `audio/01.mp3` ~ `05.mp3` — 슬라이드별 한국어 AI 내레이션 음성 파일
- `short.mp4` — 즉시 업로드 가능한 30fps H.264/AAC MP4 (RTX 4070 Ti `h264_nvenc` 우선, `-14 LUFS` 음량 정규화)

## 유입 깔때기 운영 팁

1. 업로드 시 `upload-meta.md`의 **제목·설명**을 그대로 사용합니다(`active` 추천인 링크 포함 시 `[추천인 링크 포함]`, `#광고` 자동 포함).
2. **고정 댓글**과 채널 프로필 링크에 `https://nicomuco.github.io/reward-radar-pipeline/tools/`(시급 계산기·미션 필터)를 연결해 웹 허브로 유입시킵니다.
3. `dist-shorts/`와 `.venv/`는 `.gitignore`로 저장소에서 제외됩니다.
