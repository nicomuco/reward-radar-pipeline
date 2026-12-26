# 2단계 쇼츠 자동 생성 가이드 (`reward-radar-pipeline`)

`src/content/posts/`의 검증 가이드 글을 **유튜브 쇼츠 · 인스타 릴스 · 틱톡용 9:16 세로형(1080×1920) 카드 영상**과 **업로드 메타데이터(제목·설명·고정 댓글·내레이션 대본)**로 자동 변환합니다.

## 기본 명령어

```powershell
# MVP 전체 6편의 쇼츠 대본 + 업로드 메타데이터 생성
npm run pipe -- shorts --all

# 전체 6편을 1080x1920 MP4(30fps, H.264/AAC, 부드러운 페이드 전환)로 렌더링
npm run pipe -- shorts --all --render

# 특정 글 1편만 생성·렌더링
npm run pipe -- shorts --slug f2p-vs-payback-hourly-wage --render
```

## 생성 결과물 (`dist-shorts/<slug>/`)

- `script.json` — 슬라이드 5장 구조, 내레이션, 예상 길이, 메타데이터 JSON
- `upload-meta.md` — 복붙용 제목, 설명, 해시태그(`#Shorts`, `#광고`), 고정 댓글 URL, 더빙 대본
- `slides/01.png` ~ `05.png` — 1080×1920 세로형 고가독성 카드 이미지
- `short.mp4` — 즉시 업로드 가능한 30fps H.264/AAC MP4 (RTX 4070 Ti `h264_nvenc` 우선, 실패 시 `libx264` 자동 폴백)

## 유입 깔때기 운영 팁

1. 업로드 시 `upload-meta.md`의 **제목·설명**을 그대로 사용합니다(`active` 추천인 링크 포함 시 `[추천인 링크 포함]`, `#광고` 자동 포함).
2. **고정 댓글**과 채널 프로필 링크에 `https://nicomuco.github.io/reward-radar-pipeline/tools/`(시급 계산기·미션 필터)를 연결해 웹 허브로 유입시킵니다.
3. 기본 MP4는 플랫폼 호환 무음 스테레오 트랙이 포함되어 있으므로, YouTube/TikTok 앱 내 인기 BGM이나 `upload-meta.md`의 대본으로 AI 보이스(예: 캡컷/일레븐랩스/무료 TTS)를 얹어 업로드하면 반응률이 훨씬 좋습니다.
4. `dist-shorts/`는 MP4 대용량 파일이 쌓이므로 `.gitignore`로 저장소에서 제외됩니다.
