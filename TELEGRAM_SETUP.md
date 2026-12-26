# 텔레그램 채널 자동 발행 연결 가이드 (`reward-radar-pipeline`)

현재 `dist-social/` 요약본과 `post-telegram` 명령어, GitHub Actions 워크플로우(`.github/workflows/social-telegram.yml`)가 준비되어 있습니다.
실제 발행을 켜려면 아래 순서대로 새 텔레그램 채널과 봇을 연결하세요.

> **주의**: 기존 `ai-desk-pipeline` 채널(`@aidesklab_kr`)과 주제가 다르므로 **별도 채널**을 만드는 것을 권장합니다.

## 1. 텔레그램 봇 생성 및 채널 관리자 등록

1. 텔레그램에서 `@BotFather` 검색 → `/newbot` 입력 → 봇 이름·아이디 생성 후 **Bot Token** 저장
2. 리워드 레이더 전용 **공개 또는 비공개 채널** 생성 (예: `@rewardradar_kr`)
3. 채널 설정 → 관리자 → 방금 만든 봇 추가 (**메시지 게시 권한** 부여)
4. 채널 ID 확인:
   - 공개 채널이면 `@채널아이디` 형식 사용 가능 (예: `@rewardradar_kr`)
   - 비공개 채널이면 `-100...` 형식의 숫자 ID 사용

## 2. 로컬 미리보기 테스트 (토큰 불필요)

```powershell
npm run pipe -- post-telegram --status
npm run pipe -- post-telegram --dry-run
```

## 3. GitHub 저장소 Secrets 등록

새 GitHub 저장소 `nicomuco/reward-radar-pipeline` → **Settings → Secrets and variables → Actions → New repository secret**에서 아래 2개를 등록합니다.

- `TELEGRAM_BOT_TOKEN`: `@BotFather`에서 받은 토큰
- `TELEGRAM_CHAT_ID`: 채널 ID (예: `@rewardradar_kr`)

## 4. 동작 확인

1. GitHub 저장소 **Actions** 탭 → **Social Auto-Post (Telegram)** → **Run workflow** 수동 실행
2. 채널에 OG 대표 카드 + HTML 요약 + `[검증 요약 · 혜택 확인]` / `[전체 가이드 보기]` 버튼이 정상 발송되는지 확인
3. 정상 확인 후에는 스케줄에 따라 대기열(`dist-social/INDEX.md`) 순서대로 매일 1편씩 자동 게시되고, 게시 이력은 `data/social-posted.yaml`에 자동 커밋됩니다.
