# Subscription & Recurring Cost Audit Lab — 배포 검증 기록 (2026-12-21)

- 라이브: https://come0100-jpg.github.io/subscription-audit-lab/ (HTTP 200, `main` /(root) GitHub Pages)
- 저장소: https://github.com/come0100-jpg/subscription-audit-lab (공개)
- 최종 자산 버전: `?v=20261221e`, Service Worker `sal-v5`
- 커밋: `a53bc03` 최초 배포 → `a45e553` 표시 통화 전환 시 금액 입력값 환산 수정 (`v=20261221b`, sal-v2) → `26facf5` 항목 행 2줄 레이아웃 수정 (`v=20261221c`, sal-v3) → `5edd11b` 모바일 통화/카테고리 열 수정 (`v=20261221d`, sal-v4) → `88ab263` 임시 미리보기 제거·증빙 추가 → `d748918` 인쇄용 항목 표 열 너비 수정 (`v=20261221e`, sal-v5, 최종)

## 배포 파일 (모두 HTTP 200, 로컬과 동일)
`index.html` · `style.css` · `app.js` · `manifest.webmanifest` · `sw.js` · `icon-192.png` · `icon-512.png` · `robots.txt` · `sitemap.xml` · `privacy.html` · `terms.html` · `contact.html`

## 계산식 및 Python 대조 검산
- **월 합계** = Σ 항목(USD 항목은 × 환율), **연 합계** = 월 × 12, **5년 합계** = 월 × 60
- **5년 투자 가정(연 5% 월 복리)** = 월 × ((1 + r)^60 − 1) ÷ r, r = 0.05 ÷ 12
- **본전 최소 이용 횟수** = ⌈월 구독료 ÷ 1회 비용⌉, **1회당 단가** = 월 구독료 ÷ 월 사용 횟수
- **판정**: 사용 ≥ 본전×1.2 → 유지 추천 / 본전 ≤ 사용 < 본전×1.2 → 경계 / 사용 < 본전 → 해지·단건 전환 고려 / 0회 → 해지 고려
- **연간 결제**: 절약액 = 월×12 − 연간, 할인율 = 절약액 ÷ (월×12)×100, 중도 해지 손익분기 = ⌈연간 ÷ 월간⌉
- **공유 요금제**: 1인당 = 공유 총액 ÷ 인원, 절약액 = 개별×인원 − 공유 총액

샘플 가계(넷플릭스 13,500 · 유튜브 프리미엄 14,900[해지] · 디즈니+ 9,900[해지] · ChatGPT Plus $20 · iCloud+ 1,100 · 쿠팡 와우 7,890[해지] · 멜론 10,900 · 헬스장 50,000, 환율 1,400):

| 항목 | Python 검산 | 라이브 화면 |
|---|---|---|
| 월 합계 | 136,190 | ₩136,190 |
| 연 합계 | 1,634,280 | ₩1,634,280 |
| 5년 합계 | 8,171,400 | ₩8,171,400 |
| 5년 투자 가정(연 5%) | 9,261,748.42 | ₩9,261,748 |
| 해지 절약(월/연) | 32,690 / 392,280 | ₩32,690 · ₩392,280 per year |
| 해지 후 월 합계 | 103,500 | ₩103,500 (3개 해지 후) |
| 카테고리 비중 | OTT 28.12% · AI 20.56% · 클라우드 0.81% · 쇼핑 5.79% · 음악 8.00% · 생활 36.71% | 28.1% · 20.6% · 0.8% · 5.8% · 8.0% · 36.7% |
| USD 표시 | 97.28 | $97.28 (전환 후 100.78 = 141,090/1400 항목 추가 시 포함) |

본전 계산:

| 월 요금 / 사용 / 1회 비용 | 1회당 단가 | 본전 횟수 | 월 절약/손해 | 판정 |
|---|---|---|---|---|
| 17,000 / 8 / 5,000 | 2,125 | 4 | +23,000 | 유지 추천 |
| 50,000 / 6 / 15,000 (헬스장 예시) | 8,333.33 | 4 | +40,000 | 유지 추천 |
| 50,000 / 2 / 15,000 | 25,000 | 4 | −20,000 | 해지 고려 |
| 17,000 / 4 / 5,000 | 4,250 | 4 | +3,000 | 경계 |
| 17,000 / 0 / 5,000 | — | 4 | −17,000 | 해지 고려 (사용 0회 문구) |
| 10,000 / 3 / 3,000 | 3,333.33 | 4 | −1,000 | 해지 고려 |

연간·공유:

| 입력 | 결과 |
|---|---|
| 월 17,000 / 연 170,000 | 연 절약 +34,000 · 할인 16.7% · 환산 월 14,166.67 · 손익분기 10개월 → 연간 유리 |
| 월 17,000 / 연 210,000 | 절약 −6,000 · 할인 0.0% · 손익분기 13개월 → 월간 유리 |
| 공유 17,000 / 4명 / 개별 7,000 | 1인당 4,250 · 개별 총 28,000 · 월 절약 +11,000 · 1인당 +2,750 · 연 +132,000 → 공유 유리 |
| 공유 17,000 / 4명 / 개별 3,000 | 1인당 4,250 · 개별 총 12,000 · 월 절약 −5,000 → 개별 유리 |

JavaScipt 문법은 `esprima 4.0.1`로 검증, HTML `data-i18n` 키 208개와 JS `t()/tpl()` 키 모두 `STR`에 존재(누락 0), `tpl` 변수 자리표시자 불일치 0.

## 라이브 Chrome 검증 결과
- **기본 언어 EN** · 언어 토글 한국어 왕복 확인(제목·탭·프리셋 이름 `넷플릭스 (KR)` 등 번역 확인) · `?lang=en`이 `localStorage=ko`보다 우선함 확인
- **표시 통화 전환**: USD로 바꾸면 합계 `$100.78`, 연간·공유 탭의 금액 입력값도 함께 환산(첫 배포에서 환산되지 않는 버그 발견 → `a45e553` 수정 후 재검증: $12.14 → ₩17,000 복귀 확인). `currency_switch` 이벤트 전송 확인
- **항목 편집**: 항목 추가(이름·가격 입력 → 월 합계 148,190 즉시 반영) · 카테고리 변경 · 통화 변경(USD $12,000 → ×1,400 반영) · 해지 체크(해지 절약 +16,832,690, 4개 해지 후 103,500) · 삭제(136,190 복귀) · 프리셋 추가(네이버 플러스 4,900 → 141,090) · 전체 지우기 · 예시 가계 불러오기 확인
- **레이아웃 수정 2건**: 초기 2열 배치에서 항목 이름·카테고리가 잘리는 문제 → 항목 행을 2줄(`name / cat·price·cur·cancel`)로 수정(`26facf5`); 390px에서 통화 선택 상자 잘림 → 열 너비 78/80px·짧은 카테고리 라벨(`5edd11b`)
- **390px 모바일**: 임시 `_preview390*.html` iframe(390×844)으로 4탭 모두 `scrollWidth 375 = clientWidth 375`, 화면 밖 요소 0건 확인 후 임시 파일 삭제·라이브 404 확인. 산출물 `downloads/subscription-audit-lab-mobile.png`(390×844)
- **다크 모드** 전환·라이트 복귀 확인. `downloads/subscription-audit-lab-desktop.png`(1920×945)
- **PWA**: manifest 200, Service Worker `activated`(scope `…/subscription-audit-lab/`), Cache Storage `sal-v5` 11개 항목 확인
- **복사/인쇄**: `Copy report` → 토스트 "Copied to clipboard." 확인. `Print report` → 2페이지 PDF 생성(`evidence/print-report-sample.pdf`), 항목 표 4열 깨끗하게 출력(첫 버전 3페이지에서 열 너비 수정 `d748918`)
- **GA4 `G-DNGVSZ3SN9`**: `/g/collect` 요청 29건 확인, dataLayer 이벤트 실측 — `subscription_audit`(monthly_total_krw 136190·148190·141090 등), `breakeven_calculate`, `annual_calculate`, `tab_switch`, `example_preset_click`(breakeven_gym·breakeven_streaming·annual_streaming·shared_family·naverplus·sample_household), `item_add`, `item_cancel_toggle`, `item_remove`, `audit_clear`, `currency_switch`, `copy_summary`, `print_summary`, `affiliate_click`(`item: power-meter-plug`, `network: aliexpress`, `affiliate_tracking_id: utility-subscription-audit`), `lang_switch`, `theme_switch`
- **제휴 카드 클릭**: `#gear-1` 클릭 → 새 탭 `ko.aliexpress.com/item/1005012240721533.html?...aff_fsk=_c4nrIxS9&sk=_c4nrIxS9` 열림 확인

## 알리익스프레스 제휴 (`utility-subscription-audit`, Link Generator Ship to Korea + United States 경고 없음)
| # | 상품 | item | 링크 (302 → item/`aff_fsk`·`sk` 일치, 상품 페이지 200) |
|---|---|---|---|
| 1 | US 120V Backlight Power Meter Socket 15A (전력측정기) | 1005012240721533 | https://s.click.aliexpress.com/e/_c4nrIxS9 |
| 2 | Digital Productivity Timer, Rotating Pomodoro Timer (1–90 min) | 1005013829601575 | https://s.click.aliexpress.com/e/_c3qBZmCV |
| 3 | Desktop Cable Organizer Box With Lid | 1005013673412199 | https://s.click.aliexpress.com/e/_c44bCYlP |
| 4 | Savings Book 100 Cash Envelopes Challenges Tracker Budget Planner | 1005013194485501 | https://s.click.aliexpress.com/e/_c4ejHeUz |
| 5 | 5Pcs/Set Electrostatic Wall Planner — Magnetic Whiteboard Stickers | 1005009348078201 | https://s.click.aliexpress.com/e/_c4okPu1f |

- 제외(Link Generator "cannot be sold or promoted in United States"): Wi-Fi 스마트 플러그 8종(1005012791469945·1005007286805820·1005013831376484·1005009186159607·1005013395453571·1005008244827495·1005007044169141·1005010799013132), 미니 라벨 프린터 3종(1005013221887049·1005010312987725·1005013252649410)
- 1번은 미국 120V 전용 상품 → 카드 설명에 "US 120V · 사용 지역 전압 확인" 안내 문구 삽입
- 모든 카드 `rel="sponsored nofollow noopener"` + EN/KR 병기 고지문

## Search Console (come0100@gmail.com)
- 속성 `https://come0100-jpg.github.io/subscription-audit-lab/` 추가 → **소유권 자동 확인**(HTML 태그, Google 애널리틱스)
- `sitemap.xml` 제출 — 첫 수집 상태 "가져올 수 없음"(0페이지), 기존 11곳처럼 다음 날 "성공" 전환 재확인 필요
- URL 검사 → 홈 URL **색인 생성 요청 완료**("우선순위 크롤링 대기열에 추가되었습니다")
- 증빙: `evidence/search-console-verified.png`·`search-console-sitemap.png`·`search-console-index-requested.png`

## 상호 링크 (기존 11곳 푸터에 12호 링크 추가·재배포, 라이브 반영 확인)
everyday-smart-tools `20dfa63` · creator-text-tools `5bf63ff` · quick-file-converter `ed4fc48` · marathon-pace-lab `5dc9bbb` · qr-share-kit `36768da` · global-size-unit-converter `9badc0a` · runlog-shoe-mileage `fe40eb9` · global-trip-cost-planner `d9de59b` · kr-benefit-calculator `c13e1cc` · pay-loan-lab `671abb7` · calorie-fasting-lab `d5de29c`

## 스크린샷·증빙 파일
- `evidence/desktop-audit-en.png` (1920×945, EN 라이트 상단) · `desktop-audit-panel-en.png` (항목 표·결과 카드) · `dark-mode-en.png`
- `evidence/mobile-390-audit.png` · `mobile-390-breakeven.png` · `mobile-390-annual.png` · `mobile-390-summary.png`
- `downloads/subscription-audit-lab-desktop.png` · `downloads/subscription-audit-lab-mobile.png`
- `evidence/print-report-sample.pdf` (2페이지)

## 미확인 / 후속
- Search Console 사이트맵 "가져올 수 없음" → "성공" 전환은 다음 날 재확인 필요
- GitHub Pages CDN `max-age=600`으로 배포 직후 최대 10분간 이전 자산이 보일 수 있음
- 저장소 생성과 Pages 활성화는 GitHub App 토큰이 아닌 브라우저 `@come0100-jpg` 세션으로 수행(기존 방식과 동일)
