# SNS 초기 유입 배포 허브 (`dist-social/`)

총 **6편** (수익형 **0편** · 일반 정보 **6편**)

> 각 문서는 **텔레그램 / X(트위터) / 스레드·인스타 / 네이버 블로그·카페·브런치** 4개 채널별로 바로 복사·붙여넣기 할 수 있는 평문 요약본을 포함합니다.

## 게시 전 필수 체크리스트

- [ ] **쿠팡 파트너스 채널 등록**: 쿠팡 파트너스 글을 올릴 **실제 SNS/블로그/채널 URL**을 쿠팡 파트너스 마이페이지에 먼저 등록했는지 확인
- [ ] **제휴 고지 유지**: 수익형 글의 `[추천인 링크 포함]` / `[제휴 링크 포함]`, `#광고`, 쿠팡 공식 문구를 삭제하지 않고 그대로 게시
- [ ] **과장 문구 금지**: 본문에 개인 체험을 꾸며내는 문장("직접 써보니" 등)을 임의로 덧붙이지 않기
- [ ] **링크 동작 확인**: 원문 URL 클릭 시 200 응답 및 제휴 카드 표시 확인

## 추천 초기 배포 순서 (수익형 2 : 정보형 1 교차 편성)

| 일정 | 요약본 파일 | 카테고리 | 구분 | 라이브 글 |
| --- | --- | --- | --- | --- |
| Day 1 | [무과금 게임 미션 vs 소과금 페이백 미션: 시급 기준으로 거르는 법](./f2p-vs-payback-hourly-wage.md) | `game-reviews` | 일반 정보 (유입·신뢰용) | [원문](https://nicomuco.github.io/reward-radar-pipeline/posts/f2p-vs-payback-hourly-wage/) |
| Day 2 | [프리캐쉬 계정 정지·몰수 피하는 법 (네트워크·중복계정·KYC 주의)](./freecash-account-ban-prevention.md) | `troubleshooting` | 일반 정보 (유입·신뢰용) | [원문](https://nicomuco.github.io/reward-radar-pipeline/posts/freecash-account-ban-prevention/) |
| Day 3 | [프리캐쉬(Freecash) 수익 구조와 현실적인 기대 수익 정리](./freecash-revenue-model-reality.md) | `start-guide` | 일반 정보 (유입·신뢰용) | [원문](https://nicomuco.github.io/reward-radar-pipeline/posts/freecash-revenue-model-reality/) |
| Day 4 | [프리캐쉬 트래킹 누락 안 나게 하는 안드로이드 필수 설정 체크리스트](./freecash-tracking-checklist-android.md) | `troubleshooting` | 일반 정보 (유입·신뢰용) | [원문](https://nicomuco.github.io/reward-radar-pipeline/posts/freecash-tracking-checklist-android/) |
| Day 5 | [프리캐쉬 출금 방법·최소 금액·수수료 비교 (PayPal·기프트카드·코인)](./freecash-withdrawal-methods-fees.md) | `start-guide` | 일반 정보 (유입·신뢰용) | [원문](https://nicomuco.github.io/reward-radar-pipeline/posts/freecash-withdrawal-methods-fees/) |
| Day 6 | [프리캐쉬 vs 글로벌 리워드·설문 플랫폼 비교 (Swagbucks·ySense)](./reward-platforms-comparison-guide.md) | `platforms` | 일반 정보 (유입·신뢰용) | [원문](https://nicomuco.github.io/reward-radar-pipeline/posts/reward-platforms-comparison-guide/) |

## 갱신 명령어

```bash
npm run pipe -- share --all
```
