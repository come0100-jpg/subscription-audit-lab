# Subscription & Recurring Cost Audit Lab — 구독료·고정비 점검 & 본전 계산기 (유틸리티 12호)

구독료(OTT·AI 도구·클라우드·쇼핑 멤버십·음악·헬스장/생활 고정비)를 한곳에 정리해 월·연·5년 합계와 카테고리별 비중, 해지 후보 절약액을 보여 주고, 1회당 실제 단가와 본전 이용 횟수, 월간 vs 연간 결제와 가족·공유 요금제 분담 비교, 인쇄·복사용 정리 리포트를 제공하는 무료 정적 웹앱(PWA)입니다. 모든 계산은 브라우저 안에서만 이루어지며 입력한 값은 어디에도 전송되지 않습니다.

- 라이브: https://come0100-jpg.github.io/subscription-audit-lab/
- 저장소: https://github.com/come0100-jpg/subscription-audit-lab (공개, `main` 브랜치 `/(root)` GitHub Pages)
- 최종 자산 버전 `?v=20261221e`, Service Worker `sal-v5` (커밋 `d748918`) — 상세 검증 기록은 `evidence/verification-2026-12-21.md`

## 탭 구성

| # | 탭 | 해시 | 내용 |
|---|---|---|---|
| 01 | 구독료 점검 | `#audit` | 대표 프리셋 15종(넷플릭스·디즈니+·유튜브 프리미엄·아마존 프라임·ChatGPT Plus·Claude Pro·Google AI Pro·iCloud+ 50GB·Google One 100GB·쿠팡 와우·네이버 플러스·멜론·스포티파이·헬스장·정수기 렌탈) 빠른 추가, 직접 항목 추가/수정/삭제, 해지 체크, KRW/USD 항목 혼합 + 표시 통화(원/달러) 전환(환율 기본 1,400원, 수정 가능). 월 합계·연 합계·5년 합계·5년 투자 가정(연 5% 월 복리)·해지 시 절약액(월/연)·해지 후 월 합계, 카테고리별 비중 바, 해지 후보 목록. 예시 가계 8개 항목 기본 로드 |
| 02 | 본전 계산 | `#breakeven` | 월 구독료·월 사용 횟수·비구독 시 1회 대안 비용 → 1회당 실제 단가, 본전 최소 이용 횟수(올림), 본전 대비 이용률, 단건 결제 시 월 비용, 월/연 절약·손해액, 판정(유지 추천 / 경계 / 해지·단건 전환 고려). 예시 버튼 2종(스트리밍·헬스장) |
| 03 | 연간·공유 | `#annual` | A. 월간 vs 연간 결제: 연간 환산 월 비용, 월간 결제 시 연 비용, 연 절약액, 할인율, 중도 해지 손익분기 개월 수(연간÷월간 올림), 판정. B. 가족·공유 요금제: 1인당 분담금, 개별 결제 시 총액, 월/1인당/연 절약액, 판정 |
| 04 | 정리 리포트 | `#summary` | 고정비 현황·본전 계산·연간/공유 요금제 결과 통합 카드, 해지 후보 목록, 복사·인쇄, 다음 단계 체크리스트, Gumroad 2027 예산·가계부 트래커 카드, 개인정보 안내 |

해시 딥링크 `#audit`, `#breakeven`, `#annual`, `#summary`, `?lang=ko` / `?lang=en`(URL 파라미터가 `localStorage` 저장값보다 우선, **기본 EN**), `?tab=breakeven`을 지원합니다. 최근 입력값은 `localStorage`(`sal-data`)에 저장됩니다.

## 계산 기준

- **월 합계**: 각 항목을 `KRW` 또는 `USD` 통화 그대로 두고 `1 USD = 환율(기본 1,400) KRW`로 환산해 더합니다. 표시 통화가 USD면 합계를 환율로 나눠 `$`로 표시합니다.
- **연 합계** = 월 합계 × 12, **5년 합계** = 월 합계 × 60
- **5년 투자 가정(연 5%, 월 복리)** = 월 합계 × ((1 + r)^60 − 1) ÷ r, r = 0.05 ÷ 12 (적립식 연금 미래가치, 수익 보장 아님)
- **카테고리 비중** = 카테고리 월 합계 ÷ 전체 월 합계 × 100
- **해지 절약액** = 해지 체크한 항목의 월 합계(및 ×12)
- **1회당 실제 단가** = 월 구독료 ÷ 월 사용 횟수 (0회면 표시하지 않음)
- **본전 최소 이용 횟수** = ⌈월 구독료 ÷ 1회 비용⌉ (부동소수 오차 보정 후 올림)
- **판정**: 0회 → 해지 고려. 사용 횟수 ≥ 본전×1.2 → 유지 추천. 본전 ≤ 사용 < 본전×1.2 → 경계. 사용 < 본전 → 해지·단건 전환 고려
- **연간 결제**: 연간 환산 월 비용 = 연간 요금 ÷ 12, 월간 결제 시 연 비용 = 월 요금 × 12, 연 절약액 = 월×12 − 연간, 할인율 = 절약액 ÷ (월×12) × 100, 중도 해지 손익분기 개월 수 = ⌈연간 ÷ 월간⌉ (이 개월 이상 유지하면 연간이 같거나 유리)
- **공유 요금제**: 1인당 = 공유 월 총액 ÷ 인원, 개별 총액 = 1인당 개별 요금 × 인원, 월 절약 = 개별 총액 − 공유 총액, 1인당 월 절약 = 개별 − 1인당, 연 절약 = 월 절약 × 12
- 표시 통화를 바꾸면 본전·연간·공유 탭의 금액 입력값도 같은 의미가 되도록 환산됩니다(원화는 10원 단위, 달러는 소수 둘째 자리).

## 주요 기능

- English(기본) / 한국어 전환, 다크 모드, 390px 모바일 반응형
- 결과 복사, 인쇄용 리포트(`#print-summary`, `@media print`)
- PWA: `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `sw.js`(same-origin network-first + 오프라인 캐시 fallback, 외부 요청 비캐시)
- GA4(`G-DNGVSZ3SN9`): `subscription_audit`, `breakeven_calculate`, `annual_calculate`, `tab_switch`, `example_preset_click`, `item_add`, `item_remove`, `item_cancel_toggle`, `audit_clear`, `currency_switch`, `copy_summary`, `print_summary`, `affiliate_click`(파라미터 `affiliate_tracking_id: utility-subscription-audit`), `gumroad_click`, `lang_switch`, `theme_switch`
- Search Console 메타 인증 태그, `sitemap.xml`, `robots.txt`, `privacy.html`, `terms.html`, `contact.html`
- 알리익스프레스 어필리에이트 트래킹 ID `utility-subscription-audit` — 절약·생산성 소품 5종, `rel="sponsored nofollow noopener"` + EN/KR 고지문
- 푸터·정리 리포트에 Gumroad(`https://comealive8.gumroad.com`)와 4호 `2027 Minimalist Budget & Expense Tracker Kit`(`https://comealive8.gumroad.com/l/2027-budget-expense-tracker-kit`) 연결
- 푸터에 기존 유틸리티 11곳 + 네이버·영문 블로그 링크

## 제휴 상품 (알리익스프레스, Link Generator Ship to Korea + United States 경고 없음 확인)

| # | 상품 | item | 제휴 링크 |
|---|---|---|---|
| 1 | US 120V Backlight Power Meter Socket 15A (전력측정기) | 1005012240721533 | https://s.click.aliexpress.com/e/_c4nrIxS9 |
| 2 | Digital Productivity Timer, Rotating Pomodoro Timer (1–90 min) | 1005013829601575 | https://s.click.aliexpress.com/e/_c3qBZmCV |
| 3 | Desktop Cable Organizer Box With Lid | 1005013673412199 | https://s.click.aliexpress.com/e/_c44bCYlP |
| 4 | Savings Book 100 Cash Envelopes Challenges Tracker Budget Planner | 1005013194485501 | https://s.click.aliexpress.com/e/_c4ejHeUz |
| 5 | 5Pcs/Set Electrostatic Wall Planner — Magnetic Whiteboard Stickers | 1005009348078201 | https://s.click.aliexpress.com/e/_c4okPu1f |

- 스마트 플러그(전력 모니터링 Wi-Fi 소켓) 후보 6종(1005012791469945, 1005007286805820, 1005013831376484, 1005009186159607, 1005013395453571, 1005008244827495, 1005007044169141, 1005010799013132)은 Link Generator에서 "cannot be sold or promoted in United States" 경고가 떠 제외하고, 배송·판매가 모두 가능한 **플러그인 전력측정기**로 대체했습니다. 미니 라벨 프린터 후보 3종(1005013221887049, 1005010312987725, 1005013252649410)도 같은 미국 판매 불가 경고로 제외했습니다.
- 1번 전력측정기는 미국 120V 전용 상품이라 카드 설명에 사용 지역 전압 확인 안내를 넣었습니다.

## 파일

- `index.html` · `style.css` · `app.js` — 사이트 본체 (빌드 도구 없음)
- `privacy.html` · `terms.html` · `contact.html` — 정책·문의 페이지 (KR/EN)
- `manifest.webmanifest` · `sw.js` · `icon-192.png` · `icon-512.png` — PWA
- `robots.txt` · `sitemap.xml` · `.nojekyll`
- `deploy-preview.png` · `evidence/` — 배포 검증 스크린샷·기록

## 캐시 메모

자산을 수정하면 `index.html`의 `?v=`와 `sw.js`의 `CACHE_NAME`·`APP_SHELL` 버전을 함께 올려 배포합니다. GitHub Pages의 `max-age=600` 때문에 배포 직후 최대 10분간 이전 자산이 보일 수 있습니다(PWA는 network-first라 다음 로드에 최신 반영).
