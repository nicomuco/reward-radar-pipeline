# 리워드 레이더 (`reward-radar-pipeline`)

국내(한국어) **프리캐쉬·글로벌 앱테크·게임 미션 검증 허브** 정적 사이트와 단일 TypeScript CLI 파이프라인입니다.
유지비 0원(GitHub Pages + GitHub Actions)과 `pending_affiliate` 선(先) 콘텐츠 구축 → 후(後) 추천인 링크 일괄 전환 구조로 동작합니다.

## 주요 구성

- **웹 허브 (Astro 5 + GitHub Pages)**: 4개 카테고리(`start-guide`, `game-reviews`, `platforms`, `troubleshooting`)
- **실용 위젯 2종 (`/tools/`)**:
  - 실수익 · 시급 계산기 (`src/components/HourlyWageCalculator.astro`)
  - 게임·미션 유형 비교 필터 표 (`src/components/MissionFilterTable.astro`, 데이터: `data/offers.yaml`)
- **단일 링크 레지스트리 (`data/links.yaml`)**: 모든 추천인/제휴 링크를 중앙 관리
- **텔레그램 자동 발행 큐 (`dist-social/` + `post-telegram`)**: 매일 1편 자동 게시 준비 완료

## 빠른 시작

```powershell
npm install
npm test
npm run pipe -- check --target all
npm run pipe -- share --all
npm run build
npm run dev
```

## 나중에 프리캐쉬 추천인 링크 연결하기

1. Freecash 계정 가입 후 본인 추천인 URL을 발급받습니다.
2. `data/links.yaml`의 `freecash-official` 항목을 아래처럼 수정합니다:
   ```yaml
   status: active
   affiliate_url: "https://freecash.com/r/YOUR_CODE"
   ```
3. 아래 명령 한 번으로 사이트 고지 배너, `rel="sponsored noopener noreferrer"`, OG 카드 배지, 텔레그램/SNS 공유본의 `[추천인 링크 포함]` 표기까지 일괄 전환됩니다:
   ```powershell
   npm run pipe -- share --all
   npm run pipe -- check --target all
   npm run build
   npm run pipe -- publish
   ```

## 주요 CLI 명령어

```powershell
# 품질·고지문·금지어·우회 표현 검사
npm run pipe -- check --target all

# 공유 요약본(텔레그램/X/스레드/블로그) 일괄 생성
npm run pipe -- share --all

# 텔레그램 대기열 상태 및 다음 게시 미리보기 (토큰 불필요)
npm run pipe -- post-telegram --status
npm run pipe -- post-telegram --dry-run

# 제휴/공식 링크 HTTP 상태 점검
npm run pipe -- links list
npm run pipe -- links check
```

## 텔레그램 연결

자세한 설정 방법은 [TELEGRAM_SETUP.md](./TELEGRAM_SETUP.md)를 참고하세요.

## 2단계 확장 예정

- `yt-story-pipeline`과 연계해 게임 유형별 30~45초 검증 쇼츠 자동 생성 → 프로필/고정 댓글로 본 허브(`/tools/`) 유입 연결.
