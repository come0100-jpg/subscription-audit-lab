/* Subscription & Recurring Cost Audit Lab — app.js
 * Static, client-side calculators:
 *   #audit      Subscription & recurring bill audit (monthly / yearly / 5-year, categories, cancel savings)
 *   #breakeven  Break-even & cost-per-use calculator with keep / cancel verdict
 *   #annual     Monthly vs annual billing & family / shared plan split
 *   #summary    Subscription cleanup report (copy / print)
 * Inputs are kept only in this browser (localStorage). No data leaves the page.
 */
(function () {
  'use strict';

  var TAB_IDS = ['audit', 'breakeven', 'annual', 'summary'];
  var DEFAULT_LANG = 'en';
  var STORE_LANG = 'sal-lang';
  var STORE_THEME = 'sal-theme';
  var STORE_DATA = 'sal-data';
  var AFFILIATE_TRACKING_ID = 'utility-subscription-audit';
  var INVEST_RATE = 0.05;          // 5% annual return, compounded monthly
  var INVEST_MONTHS = 60;          // 5 years
  var MONEY_IDS = ['be-fee', 'be-alt', 'an-monthly', 'an-annual', 'sh-shared', 'sh-individual'];

  var CATS = [
    { key: 'streaming', labelKey: 'catStreaming', shortKey: 'catStreamingShort', color: '#6366f1' },
    { key: 'ai', labelKey: 'catAi', shortKey: 'catAiShort', color: '#0ea5e9' },
    { key: 'cloud', labelKey: 'catCloud', shortKey: 'catCloudShort', color: '#14b8a6' },
    { key: 'shopping', labelKey: 'catShopping', shortKey: 'catShoppingShort', color: '#f59e0b' },
    { key: 'music', labelKey: 'catMusic', shortKey: 'catMusicShort', color: '#ec4899' },
    { key: 'living', labelKey: 'catLiving', shortKey: 'catLivingShort', color: '#8b5cf6' }
  ];

  /* Typical 2026 list prices as starting points (editable per item). */
  var PRESETS = {
    netflix: { nameKey: 'presetNetflix', cat: 'streaming', price: 13500, cur: 'KRW' },
    disney: { nameKey: 'presetDisney', cat: 'streaming', price: 9900, cur: 'KRW' },
    youtube: { nameKey: 'presetYoutube', cat: 'streaming', price: 14900, cur: 'KRW' },
    prime: { nameKey: 'presetPrime', cat: 'streaming', price: 14.99, cur: 'USD' },
    chatgpt: { nameKey: 'presetChatgpt', cat: 'ai', price: 20, cur: 'USD' },
    claude: { nameKey: 'presetClaude', cat: 'ai', price: 20, cur: 'USD' },
    gemini: { nameKey: 'presetGemini', cat: 'ai', price: 19.99, cur: 'USD' },
    icloud: { nameKey: 'presetIcloud', cat: 'cloud', price: 1100, cur: 'KRW' },
    googleone: { nameKey: 'presetGoogleone', cat: 'cloud', price: 2400, cur: 'KRW' },
    coupang: { nameKey: 'presetCoupang', cat: 'shopping', price: 7890, cur: 'KRW' },
    naverplus: { nameKey: 'presetNaverplus', cat: 'shopping', price: 4900, cur: 'KRW' },
    melon: { nameKey: 'presetMelon', cat: 'music', price: 10900, cur: 'KRW' },
    spotify: { nameKey: 'presetSpotify', cat: 'music', price: 11.99, cur: 'USD' },
    gym: { nameKey: 'presetGym', cat: 'living', price: 50000, cur: 'KRW' },
    water: { nameKey: 'presetWater', cat: 'living', price: 29900, cur: 'KRW' }
  };

  var SAMPLE = [
    { preset: 'netflix', cancel: false },
    { preset: 'youtube', cancel: true },
    { preset: 'disney', cancel: true },
    { preset: 'chatgpt', cancel: false },
    { preset: 'icloud', cancel: false },
    { preset: 'coupang', cancel: true },
    { preset: 'melon', cancel: false },
    { preset: 'gym', cancel: false }
  ];

  /* Example values are stored in KRW and converted to the display currency. */
  var BE_EXAMPLES = {
    streaming: { fee: 17000, uses: 8, alt: 5000 },
    gym: { fee: 50000, uses: 6, alt: 15000 }
  };
  var AN_EXAMPLES = {
    streaming: { monthly: 17000, annual: 170000 }
  };
  var SH_EXAMPLES = {
    family: { shared: 17000, people: 4, individual: 7000 }
  };

  var state = {
    lang: DEFAULT_LANG,
    theme: 'light',
    tab: 'audit',
    initialized: false,
    calcTimer: null,
    results: {},
    items: [],
    displayCur: 'KRW',
    fx: 1400,
    audit: { total: 0, cancelSum: 0, after: 0, cancelItems: [], cancelCount: 0, n: 0 },
    be: { fee: 0, uses: 0, alt: 0, perUse: null, breakeven: null, once: 0, diff: 0, verdict: 'none' },
    an: { monthly: 0, annual: 0, saving: 0, pct: 0, effM: null, months: null, verdict: 'none' },
    sh: { shared: 0, people: 1, individual: 0, per: 0, indTotal: 0, monthSave: 0, perSave: 0, yearSave: 0, verdict: 'none' }
  };

  /* =====================================================================
   * 1. Strings (en, ko)
   * ===================================================================== */

  var STR = {
    skipLink: ['Skip to content', '본문으로 건너뛰기'],
    brand: ['Subscription & Recurring Cost Audit Lab', 'Subscription & Recurring Cost Audit Lab'],
    brandTag: ['Subscription audit · Break-even · Annual plans', '구독료 점검 · 본전 계산 · 연간 결제 비교'],
    themeDark: ['Dark', '다크'],
    themeLight: ['Light', '라이트'],

    heroKicker: ['Household budgeting reference · 2026', '가계 예산 참고용 · 2026 기준'],
    heroTitle: ['See every subscription and recurring bill in one place', '구독료와 고정비, 한곳에서 한번에 점검하세요'],
    heroSub: ['Add your OTT, AI tools, cloud storage, memberships, music, gym and other fixed costs to see monthly, yearly and 5-year totals, mark what to cancel for instant savings, calculate the break-even cost per use, and compare monthly vs annual or shared family plans.', 'OTT·AI 도구·클라우드·쇼핑 멤버십·음악·헬스장 같은 고정비를 넣으면 월·연·5년 합계와 카테고리별 비중을 보여 주고, 해지 후보를 체크하면 절약액을 바로 계산합니다. 1회당 본전 단가, 월간 vs 연간 결제, 가족·공유 요금제 분담 비교까지 한 화면에서 정리합니다.'],
    heroChip1: ['Subscription audit', '구독료·고정비 점검'],
    heroChip2: ['Break-even cost per use', '본전·1회당 단가'],
    heroChip3: ['Monthly vs annual · sharing', '연간 결제·공유 분담'],
    heroChip4: ['Cleanup report', '정리 리포트'],
    heroNotice: ['Plan prices, discounts and exchange rates change often. These results are estimates for household budgeting, not financial advice — check the current price on each service or plan page before deciding.', '요금제·할인·환율은 자주 바뀝니다. 이 결과는 가계 예산을 위한 참고용 추정치이며 재무 조언이 아닙니다. 결정하기 전에 각 서비스나 요금제 페이지에서 현재 가격을 확인하세요.'],

    tabAudit: ['Audit & bills', '구독료 점검'],
    tabAuditSub: ['Monthly · yearly · 5-year', '월·연·5년 합계'],
    tabBreakeven: ['Break-even', '본전 계산'],
    tabBreakevenSub: ['Cost per use', '1회당 단가'],
    tabAnnual: ['Annual & sharing', '연간·공유'],
    tabAnnualSub: ['Yearly plan · split', '연결제·분담'],
    tabSummary: ['Cleanup report', '정리 리포트'],
    tabSummarySub: ['Copy · print', '복사·인쇄'],

    curLabel: ['Display currency', '표시 통화'],
    curKRW: ['KRW ₩', '원 ₩'],
    curUSD: ['USD $', '달러 $'],
    fxLabel: ['1 USD =', '1달러 ='],
    fxUnit: ['KRW', '원'],

    resultBadge: ['Audit result', '계산 결과'],
    copyBtn: ['Copy result', '결과 복사'],
    printBtn: ['Print', '인쇄하기'],
    copiedMsg: ['Copied to clipboard.', '결과를 복사했어요.'],
    copyFailedMsg: ['Copy failed. Select the text and copy it manually.', '복사에 실패했어요. 텍스트를 길게 눌러 복사해 주세요.'],
    perMo: ['/mo', '/월'],
    monthsUnit: ['{n} months', '{n}개월'],
    usesUnit: ['{n}×', '{n}회'],
    summaryFooter: ['Subscription & Recurring Cost Audit Lab — estimates for household budgeting, not financial advice.', '구독료·고정비 점검 — 가계 예산 참고용 추정치이며 재무 조언이 아닙니다.']

    /* ---------- Categories ---------- */
    , catStreaming: ['OTT & video', 'OTT·영상'],
    catAi: ['AI tools', 'AI 도구'],
    catCloud: ['Cloud & storage', '클라우드·저장'],
    catShopping: ['Shopping membership', '쇼핑 멤버십'],
    catMusic: ['Music', '음악'],
    catLiving: ['Fitness & living', '헬스·생활 고정비'],
    catStreamingShort: ['OTT·video', 'OTT·영상'],
    catAiShort: ['AI tools', 'AI 도구'],
    catCloudShort: ['Cloud', '클라우드'],
    catShoppingShort: ['Shopping', '쇼핑'],
    catMusicShort: ['Music', '음악'],
    catLivingShort: ['Living', '생활'],

    /* ---------- Presets ---------- */
    presetNetflix: ['Netflix (KR)', '넷플릭스 (KR)'],
    presetDisney: ['Disney+ (KR)', '디즈니+ (KR)'],
    presetYoutube: ['YouTube Premium (KR)', '유튜브 프리미엄 (KR)'],
    presetPrime: ['Amazon Prime (US)', '아마존 프라임 (US)'],
    presetChatgpt: ['ChatGPT Plus', 'ChatGPT Plus'],
    presetClaude: ['Claude Pro', 'Claude Pro'],
    presetGemini: ['Google AI Pro', 'Google AI Pro (제미나이)'],
    presetIcloud: ['iCloud+ 50GB', 'iCloud+ 50GB'],
    presetGoogleone: ['Google One 100GB', 'Google One 100GB'],
    presetCoupang: ['Coupang Wow (KR)', '쿠팡 와우 (KR)'],
    presetNaverplus: ['Naver Plus (KR)', '네이버 플러스 (KR)'],
    presetMelon: ['Melon (KR)', '멜론 (KR)'],
    presetSpotify: ['Spotify Premium (US)', '스포티파이 프리미엄 (US)'],
    presetGym: ['Gym membership', '헬스장 이용권'],
    presetWater: ['Water purifier rental', '정수기 렌탈'],

    /* ---------- Audit ---------- */
    auditTitle: ['Subscription & recurring cost audit', '구독료·고정비 점검'],
    auditLead: ['List the subscriptions and recurring bills you pay, tick the ones you are thinking of cancelling, and see your monthly, yearly and 5-year totals with a category breakdown. Amounts can be mixed in KRW and USD — the display currency converts everything at the rate above.', '매달 나가는 구독료와 고정비를 적고 해지하려는 항목에 체크하면 월·연·5년 합계와 카테고리별 비중이 바로 계산됩니다. 원화와 달러 항목을 섞어도 위의 환율로 한 화면에서 환산됩니다.'],
    auditInputTitle: ['Your subscriptions & recurring bills', '구독료·고정비 목록'],
    presetTitle: ['Quick add a common subscription', '자주 쓰는 구독 빠르게 추가'],
    itemColName: ['Item', '항목'],
    itemColCat: ['Category', '카테고리'],
    itemColPrice: ['Monthly price', '월 요금'],
    itemColCur: ['Currency', '통화'],
    itemColCancel: ['Cancel', '해지'],
    itemNamePh: ['Item name', '항목 이름'],
    cancelLabel: ['Cancel', '해지'],
    removeAria: ['Remove item', '항목 삭제'],
    itemCatAria: ['Category', '카테고리'],
    itemPriceAria: ['Monthly price', '월 요금'],
    itemCurAria: ['Currency', '통화'],
    addItemBtn: ['+ Add an item', '+ 항목 추가'],
    loadSampleBtn: ['Load sample household', '예시 가계 불러오기'],
    clearBtn: ['Clear all', '전체 지우기'],
    itemEmpty: ['No items yet. Tap a preset above or add an item.', '아직 항목이 없어요. 위의 프리셋을 누르거나 항목을 추가해 보세요.'],
    auditStorageNote: ['Saved only in this browser (localStorage). Nothing is sent anywhere.', '이 브라우저(localStorage)에만 저장되며 어디에도 전송되지 않습니다.'],
    auditResultTitle: ['Monthly & yearly totals', '월·연 합계와 비중'],
    auditMonthlyLabel: ['Monthly total', '월 합계'],
    auditStatusCount: ['{n} items in your list', '총 {n}개 항목'],
    auditStatusCancel: ['After cancelling {n}: {after} / mo', '{n}개 해지 후: 월 {after}'],
    auditStatusEmpty: ['Add an item to see your total', '항목을 추가하면 합계가 계산됩니다'],
    auditYearly: ['Yearly total', '연 합계'],
    audit5y: ['5-year total', '5년 합계'],
    audit5yInvest: ['5-year if invested at 5%/yr', '5년 투자 가정 시 (연 5%)'],
    audit5yInvestSub: ['monthly deposits, compounded monthly', '매월 적립·월 복리 기준'],
    auditCancelSavings: ['Cancel savings / mo', '해지 시 절약 / 월'],
    auditSavingsYr: ['{val} per year', '연 {val}'],
    auditCatsTitle: ['Share by category', '카테고리별 비중'],
    auditCatsEmpty: ['Add items to see the category breakdown.', '항목을 추가하면 카테고리별 비중이 표시됩니다.'],
    auditCancelTitle: ['Cancel candidates', '해지 후보'],
    auditCancelNone: ['Nothing marked as a cancel candidate yet.', '아직 해지 후보로 체크한 항목이 없습니다.'],
    auditNote: ['The invested 5-year figure assumes the monthly total is invested every month at a 5% annual return compounded monthly (future value of an annuity) — not a guaranteed return. Plan prices and exchange rates change, so check each service\'s current price before deciding.', '5년 투자 가정 금액은 월 합계를 매달 연 5% 수익률(월 복리)로 적립했다고 가정한 미래가치이며 수익을 보장하지 않습니다. 요금제와 환율은 바뀌므로 결정 전에 각 서비스의 현재 가격을 확인하세요.'],
    auditFact1: ['A ₩20,000-a-month subscription is ₩240,000 a year and ₩1,200,000 over five years before any price rise.', '월 2만 원 구독료는 1년에 24만 원, 5년이면 120만 원입니다(가격 인상 전 기준).'],
    auditFact2: ['Tick “Cancel” on any item you are considering dropping — the savings, the yearly figure and the after-cancellation monthly total update instantly.', '해지할까 고민 중인 항목에 ‘해지’를 체크하면 절약액과 해지 후 월 합계가 즉시 바뀝니다.'],
    auditFact3: ['Mixed currencies are converted with the 1 USD rate you set above (default 1,400 KRW). Change it to match today\'s rate.', '원화와 달러 항목은 위에서 정한 1달러 환율(기본 1,400원)로 환산됩니다. 오늘 환율에 맞게 바꿔 보세요.'],
    auditFact4: ['Preset prices are typical 2026 list prices for Korea and the US; they are starting points only and can be edited per item.', '프리셋 요금은 한국·미국 기준 2026년 일반적인 정가를 시작값으로 넣은 것이며, 항목마다 직접 수정할 수 있습니다.'],
    presetExistsMsg: ['That subscription is already in your list.', '이미 목록에 있는 구독입니다.'],
    clearedMsg: ['All items cleared.', '목록을 모두 지웠어요.'],
    sampleMsg: ['Sample household loaded.', '예시 가계를 불러왔어요.'],

    /* ---------- Break-even ---------- */
    beTitle: ['Break-even & cost-per-use calculator', '본전·1회당 단가 계산기'],
    beLead: ['Enter what you pay each month, how many times you actually use it, and what a single use would cost without subscribing (a movie ticket, a single purchase, a day pass). You\'ll see the real cost per use, the minimum uses to break even, and whether to keep or cancel.', '월 구독료, 실제 월 사용 횟수, 구독하지 않을 때 1회 이용 대안 비용(영화 티켓·단건 결제·일일권)을 넣으면 1회당 실제 단가, 본전을 뽑는 최소 이용 횟수, 유지·해지 판정을 보여 드립니다.'],
    beInputTitle: ['Break-even inputs', '본전 계산 입력'],
    beFeeLabel: ['Monthly fee', '월 구독료'],
    beFeeHint: ['In the display currency selected above (KRW ₩ / USD $).', '위에서 선택한 표시 통화(원 ₩ / 달러 $) 기준으로 입력하세요.'],
    beUsesLabel: ['Uses per month', '월 사용 횟수'],
    beUsesHint: ['How many times you really used it last month.', '지난달 실제로 사용한 횟수를 적어 보세요.'],
    beAltLabel: ['One-off cost per use', '비구독 시 1회 비용'],
    beAltHint: ['e.g. a movie ticket, single purchase or day pass.', '예: 영화 티켓, 단건 결제, 일일권.'],
    bePresetLabel: ['Fill an example', '예시로 채우기'],
    bePresetStreaming: ['Streaming example', '스트리밍 예시'],
    bePresetGym: ['Gym example', '헬스장 예시'],
    beFormSub: ['One-off cost per use is what you would pay if you did not subscribe — for example a rental price or a single ticket.', '비구독 시 1회 비용은 구독하지 않고 이용할 때 내는 돈(대여료·단건 구매·일일권 등)입니다.'],
    beResultTitle: ['Cost per use & break-even', '1회당 단가와 본전'],
    bePerUseLabel: ['Actual cost per use', '1회당 실제 단가'],
    beVerdictKeep: ['Keep recommended', '유지 추천'],
    beVerdictBorderline: ['Borderline — watch your usage', '경계 — 사용량 지켜보기'],
    beVerdictCancel: ['Consider cancelling or paying per use', '해지·단건 전환 고려'],
    beVerdictNone: ['Enter the fee and a one-off cost', '요금과 1회 비용을 입력하세요'],
    beMonthlyFee: ['Monthly fee', '월 구독료'],
    beBreakevenUses: ['Minimum uses to break even', '본전 최소 이용 횟수'],
    beBreakevenSub: ['uses per month', '월 기준'],
    beUtilization: ['Usage vs break-even', '본전 대비 이용률'],
    beOneOffMonthly: ['One-off cost if paid per use', '단건 결제 시 월 비용'],
    beOneOffMonthlySub: ['per month', '월 기준'],
    beDiff: ['Subscription saves / loses per month', '월 절약 / 손해'],
    beDiffYear: ['Per year', '연 기준'],
    beExplainKeep: ['At {uses} uses a month you pay {perUse} per use — well below the {alt} one-off price. You break even at {breakeven} uses and save about {save} a month versus paying per use.', '월 {uses}회 사용하면 1회당 {perUse}으로, 1회 {alt}보다 훨씬 저렴합니다. 본전은 {breakeven}회이며 단건 결제 대비 월 약 {save}을 아낍니다.'],
    beExplainBorderline: ['You break even at {breakeven} uses a month and you are at {uses} — only just ahead. If usage slips below {breakeven} uses, cancelling or paying per use costs less.', '본전은 월 {breakeven}회이고 지금은 {uses}회로 간신히 넘습니다. 사용이 {breakeven}회 아래로 줄면 해지·단건 전환이 더 저렴합니다.'],
    beExplainCancel: ['At {uses} uses a month you pay {perUse} per use — above the {alt} one-off price. You need {breakeven} uses to break even; cancelling or paying per use saves about {loss} a month.', '월 {uses}회 사용하면 1회당 {perUse}으로 1회 {alt}보다 비쌉니다. 본전은 {breakeven}회이며, 해지·단건 전환 시 월 약 {loss}을 아낍니다.'],
    beExplainNoUse: ['You recorded no uses this month. At 0 uses the {fee} monthly fee buys nothing — cancelling would save {fee} a month.', '이번 달 사용 횟수가 0회입니다. 0회라면 월 {fee}이 그대로 나가는 돈이라 해지 시 월 {fee}을 아낄 수 있습니다.'],
    beExplainNone: ['Enter a monthly fee and a one-off cost per use to find your break-even point.', '월 구독료와 비구독 시 1회 비용을 입력하면 본전을 계산해 드립니다.'],
    beNote: ['Minimum uses to break even = monthly fee ÷ one-off cost per use, rounded up. Verdict: “Keep recommended” when monthly uses are at least 20% above break-even, “Borderline” when they only just clear it, and “Consider cancelling or paying per use” below break-even.', '본전 최소 이용 횟수 = 월 구독료 ÷ 1회 비용(올림). 월 사용 횟수가 본전의 1.2배 이상이면 ‘유지 추천’, 본전을 겨우 넘으면 ‘경계’, 본전보다 적으면 ‘해지·단건 전환 고려’로 판정합니다.'],
    beFact1: ['A ₩17,000 monthly subscription used 8 times costs ₩2,125 per use. If one-off use costs ₩5,000, the subscription saves you ₩23,000 a month.', '월 1만 7천 원 구독을 8회 쓰면 1회당 2,125원입니다. 1회 단건 비용이 5,000원이면 구독으로 월 2만 3천 원을 아낍니다.'],
    beFact2: ['Break-even uses = monthly fee ÷ one-off cost per use, rounded up. At ₩17,000 vs ₩5,000, you need 4 uses a month (₩20,000 in one-off value) to come out ahead.', '본전 횟수 = 월 요금 ÷ 1회 비용(올림). 1만 7천 원 대 5,000원이면 월 4회(단건 가치 2만 원)부터 남는 장사입니다.'],
    beFact3: ['Gym example: ₩50,000 a month with a ₩15,000 day pass breaks even at 4 visits. At 2 visits you pay ₩25,000 per visit — cancelling saves ₩20,000 a month.', '헬스장 예시: 월 5만 원, 일일권 1만 5천 원이면 본전은 4회입니다. 2회만 가면 1회당 2만 5천 원이라 해지 시 월 2만 원을 아낍니다.'],

    /* ---------- Annual & shared ---------- */
    anTitle: ['Monthly vs annual billing & shared plan comparison', '월간 vs 연간 결제 & 가족·공유 요금제 비교'],
    anLead: ['Compare paying monthly with a discounted annual lump sum — including how many months you must keep it for the annual plan to pay off — and check whether splitting a family or shared plan beats everyone paying for individual plans.', '월마다 내는 요금과 할인된 연간 일시불 요금을 비교해 할인율과 중도 해지 손익분기 개월 수를 알려 드리고, 가족·공유 요금제를 나눠 낼 때 각자 개별 요금제를 쓰는 것보다 유리한지 계산합니다.'],
    anCardTitle: ['Monthly vs annual billing', '월간 vs 연간 결제'],
    anMonthlyLabel: ['Monthly price', '월 요금'],
    anAnnualLabel: ['Annual price (paid once)', '연간 요금 (일시불)'],
    anExampleBtn: ['Streaming example', '스트리밍 예시'],
    anSaving: ['Yearly saving with annual', '연간 결제 시 연 절약액'],
    anVerdictAnnual: ['Annual plan is cheaper', '연간 결제가 유리'],
    anVerdictMonthly: ['Monthly plan is cheaper', '월간 결제가 유리'],
    anVerdictNone: ['Enter both prices', '두 요금을 입력하세요'],
    anEffMonthly: ['Effective monthly cost on annual', '연간 결제 환산 월 비용'],
    anYearMonthly: ['Yearly cost if paying monthly', '월간 결제 시 연 비용'],
    anDiscount: ['Discount vs monthly', '월간 대비 할인율'],
    anBeMonths: ['Mid-term break-even (months)', '중도 해지 손익분기'],
    anBeSub: ['keep it this long or longer and annual wins', '이 개월 이상 유지하면 연간이 유리'],
    anExplainAnnual: ['Paying {annual} once instead of {monthly} a month saves {saving} a year ({pct}%). If you would keep the service {months} months or longer, the annual plan costs the same or less than paying monthly.', '월 {monthly} 대신 연 {annual}을 한 번에 내면 1년에 {saving}({pct}%)을 아낍니다. {months}개월 이상 유지할 생각이라면 연간 결제가 월간보다 같거나 저렴합니다.'],
    anExplainMonthly: ['The annual price is not lower than paying monthly: {monthly} × 12 = {yearly}. Keep paying monthly unless the annual plan adds features you need.', '연간 요금이 월간보다 저렴하지 않습니다. 월 {monthly} × 12 = {yearly}. 추가 혜택이 없다면 월간 결제가 낫습니다.'],
    anExplainNone: ['Enter the monthly price and the annual price to compare.', '월 요금과 연간 요금을 입력하면 비교해 드립니다.'],
    anNote: ['Mid-term break-even = annual price ÷ monthly price, rounded up: keep the annual plan that many months or longer and it costs the same or less than paying monthly. If you would cancel earlier, monthly was cheaper. Annual plans are usually non-refundable, so also check the refund policy.', '중도 해지 손익분기 = 연간 요금 ÷ 월 요금(올림). 이 개월 수 이상 유지하면 연간 결제가 월간 결제보다 같거나 저렴하고, 그 전에 해지하면 월간이 더 쌌다는 뜻입니다. 연간 결제는 보통 환불이 어려우니 환불 규정도 확인하세요.'],
    shCardTitle: ['Family / shared plan split', '가족·공유 요금제 분담 비교'],
    shSharedLabel: ['Shared plan total per month', '공유 요금제 월 총액'],
    shPeopleLabel: ['People sharing', '함께 쓰는 인원'],
    shIndividualLabel: ['Individual plan per person / mo', '개별 요금제 1인당 월 요금'],
    shExampleBtn: ['Family plan example', '가족 요금제 예시'],
    shPerPerson: ['Per person on the shared plan', '공유 요금제 1인당 분담금'],
    shVerdictShared: ['Shared plan is cheaper', '공유 요금제가 유리'],
    shVerdictIndividual: ['Individual plans are cheaper', '개별 요금제가 유리'],
    shVerdictNone: ['Enter the plan prices', '요금을 입력하세요'],
    shIndTotal: ['Total if everyone pays individually', '개별 결제 시 월 총액'],
    shSaveMo: ['Monthly saving vs individual', '개별 대비 월 절약액'],
    shSavePerson: ['Saving per person / mo', '1인당 월 절약액'],
    shSaveYr: ['Yearly saving', '연 절약액'],
    shExplainShared: ['Splitting {shared} between {people} people is {per} per person. If everyone paid {individual} for an individual plan ({total} total), sharing saves {save} a month — {perSave} per person.', '월 {shared}을 {people}명이 나누면 1인당 {per}입니다. 각자 개별 요금제 {individual}(총 {total})을 내는 것보다 월 {save}, 1인당 월 {perSave}을 아낍니다.'],
    shExplainIndividual: ['Splitting {shared} between {people} people is {per} per person, which is not cheaper than {individual} individual plans. Skip the shared plan unless it adds features you need.', '월 {shared}을 {people}명이 나누면 1인당 {per}으로, 개별 요금제 {individual}보다 저렴하지 않습니다. 추가 혜택이 없다면 공유하지 않는 편이 낫습니다.'],
    shExplainNone: ['Enter the shared plan price and the individual price to compare.', '공유 요금제와 개별 요금제 가격을 입력하면 비교해 드립니다.'],
    shNote: ['Check the plan\'s terms first: many family or shared plans require everyone to live at the same address and limit how many people can join.', '가입 전에 약관을 확인하세요. 많은 가족·공유 요금제가 같은 주소에 사는 사람만 허용하거나 인원 수를 제한합니다.'],
    anFact1: ['Annual discount = (monthly × 12 − annual) ÷ (monthly × 12). ₩17,000 a month vs ₩170,000 a year is ₩34,000 saved — about 16.7%.', '연간 할인율 = (월 요금 × 12 − 연간 요금) ÷ (월 요금 × 12). 월 1만 7천 원 대 연 17만 원이면 3만 4천 원(약 16.7%)을 아낍니다.'],
    anFact2: ['Mid-term break-even for ₩17,000 monthly vs ₩170,000 annual is 10 months: quit before month 10 and paying monthly would have cost less.', '월 1만 7천 원 대 연 17만 원의 중도 해지 손익분기는 10개월입니다. 10개월 전에 그만둘 거라면 월간 결제가 더 쌌습니다.'],
    anFact3: ['A ₩17,000 family plan split 4 ways is ₩4,250 per person — against ₩7,000 each for individual plans, that saves ₩11,000 a month (₩132,000 a year) in total.', '월 1만 7천 원 가족 요금제를 4명이 나누면 1인당 4,250원입니다. 각자 7,000원짜리 개별 요금제보다 전체로 월 1만 1천 원(연 13만 2천 원)을 아낍니다.'],
    anFact4: ['Shared plans often include separate profiles but one billing owner. Agree in advance who pays and how the others reimburse each month.', '공유 요금제는 보통 프로필은 따로 쓰지만 결제자는 한 명입니다. 누가 내고 나머지가 어떻게 정산할지 미리 정해 두세요.'],

    /* ---------- Summary ---------- */
    sumTitle: ['Subscription cleanup report', '구독 정리 리포트'],
    sumLead: ['Everything from the three calculators in one card: current recurring cost, cancellation savings, break-even checks and annual or shared plan savings. Copy it into your notes or print it out.', '세 계산기의 결과를 한 장으로 모았습니다. 현재 고정비, 해지 시 절약액, 본전 계산, 연간·공유 요금제 절약액을 한눈에 보고 복사하거나 인쇄할 수 있습니다.'],
    sumReportTitle: ['Subscription cleanup report', '구독 정리 리포트'],
    sumBlock1: ['Recurring cost', '고정비 현황'],
    sumEdit1: ['Edit', '수정'],
    sumBlock2: ['Break-even check', '본전 계산 결과'],
    sumEdit2: ['Edit', '수정'],
    sumBlock3: ['Annual & sharing', '연간·공유 요금제'],
    sumEdit3: ['Edit', '수정'],
    sumItemsCount: ['{n} items', '{n}개 항목'],
    sumMonthlySub: ['per month', '월 기준'],
    sumYearly: ['Yearly total', '연 합계'],
    sum5y: ['5-year total', '5년 합계'],
    sumCancelMo: ['Cancel savings / mo', '해지 절약 / 월'],
    sumCancelYr: ['Cancel savings / yr', '해지 절약 / 연'],
    sumAfter: ['Monthly total after cancelling', '해지 후 월 합계'],
    sumCancelListTitle: ['Cancel candidates', '해지 후보'],
    sumBePerUseSub: ['actual cost per use', '1회당 실제 단가'],
    sumBeFee: ['Monthly fee', '월 구독료'],
    sumBeUses: ['Uses per month', '월 사용 횟수'],
    sumBeBreakeven: ['Minimum uses to break even', '본전 최소 이용 횟수'],
    sumBeMonthlySaving: ['Saves / loses per month', '월 절약 / 손해'],
    sumBeVerdict: ['Verdict', '판정'],
    sumAnSavingSub: ['yearly saving with annual billing', '연간 결제 시 연 절약액'],
    sumAnDiscount: ['Discount vs monthly', '월간 대비 할인율'],
    sumAnBeMonths: ['Mid-term break-even', '중도 해지 손익분기'],
    sumShPerPerson: ['Shared plan per person', '공유 요금제 1인당'],
    sumShSaveYr: ['Shared plan saving / yr', '공유 요금제 연 절약액'],
    sumShVerdict: ['Shared plan verdict', '공유 요금제 판정'],
    sumCopy: ['Copy report', '리포트 복사'],
    sumPrint: ['Print report', '리포트 인쇄'],
    gumroadKicker: ['From the same studio', '같은 스튜디오의 디지털 상품'],
    gumroadTitle: ['2027 Minimalist Budget & Expense Tracker Kit — $5.99', '2027 미니멀 예산·가계부 트래커 키트 — $5.99'],
    gumroadDesc: ['A printable budget and expense tracker (A4, Letter, iPad) to put the money you free up from cancelled subscriptions to work.', '해지로 아낀 돈을 관리하도록 만든 인쇄용 예산·가계부 트래커(A4·Letter·iPad)입니다.'],
    gumroadBtn: ['View on Gumroad ↗', 'Gumroad에서 보기 ↗'],
    gumroadStoreBtn: ['Browse the full store ↗', '스토어 전체 보기 ↗'],
    chkTitle: ['Next steps', '다음 단계 체크리스트'],
    chk1: ['Check the next renewal date for each cancel candidate and cancel before that day.', '해지 후보마다 다음 결제일을 확인하고 그 전에 해지하세요.'],
    chk2: ['Cancel directly in the service\'s own account page and keep the confirmation email.', '해지는 해당 서비스의 계정 페이지에서 직접 하고 확인 메일을 보관하세요.'],
    chk3: ['Switch to annual billing only if you will keep the service past the mid-term break-even month.', '중도 해지 손익분기 개월 수보다 오래 쓸 것 같을 때만 연간 결제로 바꾸세요.'],
    chk4: ['If you share a plan, agree who pays and how the others reimburse each month.', '공유 요금제는 누가 결제하고 매달 어떻게 정산할지 미리 정하세요.'],
    sumPrivacy: ['Privacy: everything you enter stays in this browser (localStorage) and is never sent anywhere. Only anonymous page views and button-click events are counted by Google Analytics (G-DNGVSZ3SN9). This is a household budgeting reference, not financial advice.', '개인정보 안내: 입력한 값은 모두 이 브라우저(localStorage)에만 저장되고 어디에도 전송되지 않습니다. 익명 페이지 조회와 버튼 클릭 통계만 Google Analytics(G-DNGVSZ3SN9)로 집계됩니다. 이 사이트는 가계 예산 참고용이며 재무 조언이 아닙니다.'],
    reportTitle: ['Subscription cleanup report — Subscription & Recurring Cost Audit Lab', '구독 정리 리포트 — 구독료·고정비 점검'],

    /* ---------- FAQ ---------- */
    faqTitle: ['Frequently asked questions', '자주 묻는 질문'],
    faq1Q: ['How is the 5-year opportunity cost calculated?', '5년 기회비용은 어떻게 계산하나요?'],
    faq1A: ['The 5-year total is your monthly total × 60. The “5-year if invested at 5%/yr” figure is the future value of investing that monthly amount every month for 60 months at a 5% annual return compounded monthly: monthly amount × ((1 + r)^60 − 1) ÷ r, where r = 5% ÷ 12. It is an illustration only — investment returns are not guaranteed.', '5년 합계는 월 합계 × 60입니다. ‘5년 투자 가정’ 금액은 그 월 합계를 매달 연 5%(월 복리, r = 5% ÷ 12)로 60개월 적립했을 때의 미래가치로, 월 금액 × ((1 + r)^60 − 1) ÷ r 입니다. 수익률을 보장하는 값이 아닌 예시입니다.'],
    faq2Q: ['How do KRW and USD items work together?', '원화와 달러 항목은 어떻게 함께 계산되나요?'],
    faq2A: ['Each item keeps its own currency (KRW or USD). Totals are converted with the exchange rate you set in “1 USD = … KRW” (default 1,400) and shown in the display currency you choose. Switching the display currency also converts the single-amount inputs in the break-even and annual tabs so the meaning stays the same.', '각 항목은 자기 통화(원·달러)를 그대로 유지합니다. 합계는 ‘1달러 = … 원’(기본 1,400원) 환율로 환산해 선택한 표시 통화로 보여 줍니다. 표시 통화를 바꾸면 본전·연간 탭의 단일 금액 입력값도 같은 의미가 되도록 함께 환산됩니다.'],
    faq3Q: ['How is the break-even verdict decided?', '본전 판정은 어떻게 정하나요?'],
    faq3A: ['Break-even uses per month = monthly fee ÷ one-off cost per use, rounded up. If your monthly uses are at least 20% above break-even the verdict is “Keep recommended”; if they only just clear break-even it is “Borderline”; below break-even it is “Consider cancelling or paying per use”. With zero uses the subscription is flagged for cancellation.', '본전 최소 이용 횟수 = 월 구독료 ÷ 1회 비용(올림). 월 사용 횟수가 본전의 1.2배 이상이면 ‘유지 추천’, 본전을 겨우 넘으면 ‘경계’, 본전보다 적으면 ‘해지·단건 전환 고려’입니다. 사용 횟수가 0이면 해지 후보로 표시합니다.'],
    faq4Q: ['What does “mid-term break-even months” mean?', '‘중도 해지 손익분기 개월 수’는 무슨 뜻인가요?'],
    faq4A: ['It is the number of months you need to keep an annual plan before it costs the same as or less than paying monthly: annual price ÷ monthly price, rounded up. Example: ₩170,000 a year vs ₩17,000 a month breaks even at 10 months. Cancel before that and monthly billing would have been cheaper.', '연간 결제가 월간 결제와 같거나 더 저렴해지는 최소 유지 개월 수입니다. 연간 요금 ÷ 월 요금(올림)으로 구합니다. 예를 들어 연 17만 원 대 월 1만 7천 원이면 10개월이 손익분기이며, 그 전에 해지하면 월간 결제가 더 쌌다는 뜻입니다.'],
    faq5Q: ['Are my subscription details sent anywhere?', '내 구독 정보가 어디로 전송되나요?'],
    faq5A: ['No. All calculations run inside your browser and your list is stored only in this device\'s localStorage. Only anonymous page views and button-click statistics are collected by Google Analytics (G-DNGVSZ3SN9) — never the amounts or names you enter.', '아니요. 모든 계산은 브라우저 안에서만 이루어지며 목록은 이 기기의 localStorage에만 저장됩니다. Google Analytics(G-DNGVSZ3SN9)로는 익명 페이지 조회와 버튼 클릭 통계만 수집되며, 입력한 금액이나 이름은 전송되지 않습니다.'],
    faq6Q: ['Can I install it on my phone and use it offline?', '스마트폰에 설치해서 오프라인으로 쓸 수 있나요?'],
    faq6A: ['Yes. Choose “Add to Home screen” or “Install app” in your browser and this site works as an installable web app (PWA). Pages and calculators are cached on the device so they keep working without an internet connection.', '네. 브라우저의 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택하면 PWA로 설치됩니다. 페이지와 계산기가 기기에 캐시되어 인터넷 없이도 동작합니다.'],

    /* ---------- Gear ---------- */
    gearNo: ['GEAR', 'GEAR'],
    gearTitle: ['Practical tools to audit, time and trim your recurring costs', '고정비 점검과 절약에 도움이 되는 실용 소품'],
    gearSub: ['A plug-in power meter, a rotating Pomodoro desk timer, a cable organizer box, a savings-challenge budget binder and a peel-and-stick monthly wall planner — picked on AliExpress to pair with this calculator.', '전력측정기, 회전식 뽀모도로 데스크 타이머, 케이블 정리함, 100봉투 저축 챌린지 가계부 바인더, 붙이는 월간 화이트보드 플래너 — 이 계산기와 함께 쓰기 좋은 실용 소품을 알리익스프레스에서 골랐습니다.'],
    gear1Cat: ['Power meter', '전력측정기'],
    gear1Name: ['Plug-in Power Meter (US 120V, kWh · watt · cost)', '플러그인 전력측정기 (US 120V, kWh·와트·요금)'],
    gear1Desc: ['Plugs into a US 120V outlet to show how much electricity a device really uses and what it costs per month — handy for checking always-on gadgets. Check your outlet voltage before buying.', '미국 120V 콘센트에 꽂아 기기의 실제 소비전력과 월 전기요금을 보여 주는 전력측정기입니다. 대기전력이 큰 기기를 점검할 때 유용하니 구매 전에 사용 지역의 전압을 꼭 확인하세요.'],
    gear2Cat: ['Desk timer', '데스크 타이머'],
    gear2Name: ['Rotating Pomodoro Timer (1–90 min countdown)', '회전식 뽀모도로 타이머 (1~90분 카운트다운)'],
    gear2Desc: ['A silent visual countdown timer with 1/3/5/15/30/60/90-minute presets to time focused work, study or screen-time limits.', '1·3·5·15·30·60·90분 프리셋이 있는 조용한 시각 타이머로 집중 작업·공부·화면 사용 시간을 정할 때 좋습니다.'],
    gear3Cat: ['Cable organizer', '케이블 정리함'],
    gear3Name: ['Desktop Cable Organizer Box with Lid', '뚜껑 있는 데스크톱 케이블 정리함'],
    gear3Desc: ['A lidded storage box that keeps power strips, charger bricks and headphone cords tidy and dust-free on your desk.', '멀티탭·충전기·헤드폰 케이블을 깔끔하고 먼지 없이 보관할 수 있는 뚜껑형 정리함입니다.'],
    gear4Cat: ['Budget binder', '가계부 바인더'],
    gear4Name: ['100-Envelope Savings Challenge Binder (Budget Planner)', '100봉투 저축 챌린지 바인더 (예산·가계부 플래너)'],
    gear4Desc: ['A reusable cash-envelope binder with a savings tracker to turn the money you save from cancelled subscriptions into an actual fund.', '해지로 아낀 돈을 실제 저축으로 모을 수 있도록 만든 재사용 가능한 봉투형 가계부 바인더입니다.'],
    gear5Cat: ['Wall planner', '벽걸이 플래너'],
    gear5Name: ['Electrostatic Monthly Wall Planner (5-piece set)', '정전기 부착 월간 벽걸이 플래너 (5매 세트)'],
    gear5Desc: ['Peel-and-stick dry-erase monthly planner sheets to write down renewal dates and cancellation deadlines where you will actually see them.', '붙였다 떼는 건식 지우개 월간 플래너로 결제일과 해지 마감일을 눈에 띄는 곳에 적어 둘 수 있습니다.'],
    gearCta: ['View on AliExpress ↗', '알리익스프레스에서 보기 ↗'],
    disclosure: ['Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you. 고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다.', '고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다. Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you.'],

    /* ---------- Footer ---------- */
    footerText1: ['Subscription & Recurring Cost Audit Lab — a free calculator by Everyday Smart Living', 'Subscription & Recurring Cost Audit Lab — Everyday Smart Living이 만든 무료 계산기'],
    footerShop: ['Digital downloads & templates', '디지털 상품·템플릿'],
    footerShopNote: ['Printable planners, budget trackers, 4K wallpapers and video loops made by the same studio.', '인쇄용 플래너·예산 트래커·4K 배경화면·영상 루프를 같은 스튜디오에서 만들었습니다.'],
    browseStore: ['Browse the whole store', '스토어 전체 보기'],
    footerAlso: ['Also from Everyday Smart Living', 'Everyday Smart Living의 다른 도구'],
    footerNote: ['All calculations run inside your browser and the values you enter are never sent anywhere. Store links go to Gumroad and product links are AliExpress affiliate links; your inputs are not shared with them. Only anonymous page-view and interaction statistics are collected by Google Analytics (G-DNGVSZ3SN9). This site offers general household budgeting references only.', '계산은 모두 브라우저 안에서 이루어지며 입력한 값은 어디에도 전송되지 않습니다. 상점 링크는 Gumroad, 제품 링크는 AliExpress 제휴 링크이며 입력한 값은 그들과 공유되지 않습니다. 익명 페이지 조회·상호작용 통계만 Google Analytics(G-DNGVSZ3SN9)로 수집됩니다. 이 사이트는 일반 가계 예산 참고용입니다.'],
    footerTagline: ['Audit your subscriptions, find your break-even.', '구독료를 점검하고 본전을 확인하세요.'],
    legalPrivacy: ['Privacy Policy', '개인정보처리방침'],
    legalTerms: ['Terms of Use', '이용약관'],
    legalContact: ['Contact', '문의하기'],

    /* ---------- Print ---------- */
    printInputs: ['Inputs', '입력값'],
    printResults: ['Results', '결과'],
    printItems: ['Subscriptions & recurring bills', '구독료·고정비 목록'],
    printItem: ['Item', '항목'],
    printCat: ['Category', '카테고리'],
    printPrice: ['Monthly price', '월 요금'],
    printStatus: ['Status', '상태'],
    printKeep: ['Keep', '유지'],
    printCancel: ['Cancel candidate', '해지 후보'],
    printTotalRow: ['Monthly total', '월 합계'],
    printDisclaimer: ['This document is a household budgeting estimate, not financial advice. Plan prices and exchange rates change — check each service\'s current price before deciding.', '이 문서는 가계 예산 참고용 추정치이며 재무 조언이 아닙니다. 요금제와 환율은 바뀌므로 결정 전에 각 서비스의 현재 가격을 확인하세요.']
  };

  var I18N = { en: {}, ko: {} };
  (function () {
    for (var k in STR) {
      if (Object.prototype.hasOwnProperty.call(STR, k)) {
        I18N.en[k] = STR[k][0];
        I18N.ko[k] = STR[k][1];
      }
    }
  })();

  var META_TEXT = {
    en: {
      title: 'Subscription & Recurring Cost Audit Lab — Subscription Audit, Break-even & Annual Plan Calculator',
      desc: 'List your OTT, AI, cloud, membership, music and gym subscriptions to see monthly, yearly and 5-year totals, break-even cost per use, monthly vs annual savings and a printable cleanup report. Everything runs in your browser and your inputs are never sent.'
    },
    ko: {
      title: '구독료·고정비 점검 & 본전 계산기 — Subscription & Recurring Cost Audit Lab',
      desc: 'OTT·AI·클라우드·멤버십·음악·헬스장 등 구독료와 고정비를 한곳에 정리해 월·연·5년 합계, 해지 시 절약액, 1회당 본전 계산, 월간 vs 연간 결제와 공유 요금제 분담 비교, 인쇄용 정리 리포트까지 만들어 드립니다. 모든 계산은 브라우저 안에서만 이루어지며 입력한 값은 전송되지 않습니다.'
    }
  };

  /* =====================================================================
   * 2. Small helpers
   * ===================================================================== */

  function $(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function radioVal(name, fallback) {
    var el = qs('input[name="' + name + '"]:checked');
    return el ? el.value : fallback;
  }
  function setRadio(name, value) {
    var els = qsa('input[name="' + name + '"]');
    for (var i = 0; i < els.length; i++) { els[i].checked = (els[i].value === value); }
  }
  function num(id, fallback) {
    var el = $(id);
    if (!el) { return fallback; }
    var v = parseFloat(String(el.value).replace(/,/g, ''));
    return isFinite(v) ? v : fallback;
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function tpl(key, vars) {
    var s = t(key);
    if (!vars) { return s; }
    return s.replace(/\{(\w+)\}/g, function (m, name) {
      return (vars[name] !== undefined && vars[name] !== null) ? String(vars[name]) : m;
    });
  }
  function t(key) {
    var d = I18N[state.lang] || I18N.en;
    return (d[key] !== undefined) ? d[key] : (I18N.en[key] !== undefined ? I18N.en[key] : key);
  }
  function fmtNum(v) {
    return (Math.round(v * 100) / 100).toLocaleString('en-US');
  }
  /* Format an amount that is already expressed in the display currency. */
  function fmtDisplay(v) {
    if (state.displayCur === 'USD') {
      return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return '₩' + Math.round(v).toLocaleString('en-US');
  }
  /* Format a KRW-denominated amount in the display currency. */
  function fmtKrw(krw) {
    return fmtDisplay(state.displayCur === 'USD' ? (krw / state.fx) : krw);
  }
  function signedDisplay(v) {
    if (v > 0.004) { return '+' + fmtDisplay(v); }
    if (v < -0.004) { return '−' + fmtDisplay(Math.abs(v)); }
    return fmtDisplay(0);
  }
  function futureValue(monthly, r, n) {
    if (r <= 0) { return monthly * n; }
    return monthly * (Math.pow(1 + r, n) - 1) / r;
  }
  function todayLabel() {
    var d = new Date();
    var y = d.getFullYear(), mo = d.getMonth() + 1, da = d.getDate(), wd = d.getDay();
    var enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var koDays = ['일', '월', '화', '수', '목', '금', '토'];
    var enMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (state.lang === 'ko') {
      return y + '-' + pad2(mo) + '-' + pad2(da) + ' (' + koDays[wd] + ')';
    }
    return enDays[wd] + ', ' + enMonths[d.getMonth()] + ' ' + da + ', ' + y;
  }
  var idSeq = 0;
  function nextId() {
    idSeq += 1;
    return 'it' + Date.now().toString(36) + idSeq.toString(36);
  }

  /* =====================================================================
   * 3. Audit items (render + state)
   * ===================================================================== */

  function itemName(it) {
    if (it.preset && PRESETS[it.preset]) { return t(PRESETS[it.preset].nameKey); }
    return it.name || '';
  }

  function catOptions(selected) {
    var out = '';
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      out += '<option value="' + c.key + '"' + (c.key === selected ? ' selected' : '') + '>' + esc(t(c.shortKey)) + '</option>';
    }
    return out;
  }

  function renderItems() {
    var box = $('audit-items');
    if (!box) { return; }
    var html = '';
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      html += '<div class="item-row' + (it.cancel ? ' is-cancel' : '') + '" data-id="' + esc(it.id) + '">' +
        '<input type="text" class="item-name" value="' + esc(itemName(it)) + '" placeholder="' + esc(t('itemNamePh')) + '" aria-label="' + esc(t('itemNamePh')) + '" maxlength="60">' +
        '<select class="item-cat" aria-label="' + esc(t('itemCatAria')) + '">' + catOptions(it.cat) + '</select>' +
        '<input type="number" class="item-price" inputmode="decimal" min="0" step="0.01" value="' + esc(String(it.price)) + '" aria-label="' + esc(t('itemPriceAria')) + '">' +
        '<select class="item-cur" aria-label="' + esc(t('itemCurAria')) + '">' +
          '<option value="KRW"' + (it.cur === 'KRW' ? ' selected' : '') + '>₩ KRW</option>' +
          '<option value="USD"' + (it.cur === 'USD' ? ' selected' : '') + '>$ USD</option>' +
        '</select>' +
        '<label class="item-cancel-wrap"><input type="checkbox" class="item-cancel"' + (it.cancel ? ' checked' : '') + '><span>' + esc(t('cancelLabel')) + '</span></label>' +
        '<button type="button" class="item-remove" aria-label="' + esc(t('removeAria')) + '">×</button>' +
        '</div>';
    }
    box.innerHTML = html;
    var empty = $('item-empty');
    if (empty) { empty.hidden = state.items.length > 0; }
  }

  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === id) { return state.items[i]; }
    }
    return null;
  }

  function sampleItems() {
    var out = [];
    for (var i = 0; i < SAMPLE.length; i++) {
      var p = PRESETS[SAMPLE[i].preset];
      out.push({ id: nextId(), preset: SAMPLE[i].preset, name: '', cat: p.cat, price: p.price, cur: p.cur, cancel: !!SAMPLE[i].cancel });
    }
    return out;
  }

  function loadSample(silent) {
    state.items = sampleItems();
    renderItems();
    recalcAll();
    saveData();
    if (!silent) {
      scheduleCalcEvent();
      track('example_preset_click', { preset: 'sample_household', source: 'button' });
      showToast(t('sampleMsg'));
    }
  }

  function addPreset(key) {
    var p = PRESETS[key];
    if (!p) { return; }
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].preset === key) {
        showToast(t('presetExistsMsg'));
        return;
      }
    }
    state.items.push({ id: nextId(), preset: key, name: '', cat: p.cat, price: p.price, cur: p.cur, cancel: false });
    renderItems();
    recalcAll();
    saveData();
    scheduleCalcEvent();
    track('example_preset_click', { preset: key, source: 'preset_row' });
  }

  function addBlankItem() {
    state.items.push({ id: nextId(), preset: null, name: '', cat: 'streaming', price: 0, cur: state.displayCur, cancel: false });
    renderItems();
    recalcAll();
    saveData();
    var rows = qsa('#audit-items .item-row');
    var last = rows[rows.length - 1];
    if (last) {
      var inp = last.querySelector('.item-name');
      if (inp) { inp.focus(); }
    }
    track('item_add', { source: 'button' });
  }

  function clearItems() {
    state.items = [];
    renderItems();
    recalcAll();
    saveData();
    scheduleCalcEvent();
    track('audit_clear', {});
    showToast(t('clearedMsg'));
  }

  /* =====================================================================
   * 4. Audit calculator
   * ===================================================================== */

  function calcAudit() {
    var rate = state.fx;
    var total = 0, cancelSum = 0;
    var byCat = {};
    var i;
    for (i = 0; i < CATS.length; i++) { byCat[CATS[i].key] = 0; }
    var cancelItems = [];
    for (i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      var price = Math.max(0, Number(it.price) || 0);
      var krw = it.cur === 'USD' ? price * rate : price;
      total += krw;
      if (byCat[it.cat] === undefined) { byCat[it.cat] = 0; }
      byCat[it.cat] += krw;
      if (it.cancel) { cancelSum += krw; cancelItems.push(it); }
    }
    var after = Math.max(0, total - cancelSum);
    var n = state.items.length;
    var cancelCount = cancelItems.length;

    $('audit-monthly').textContent = fmtKrw(total);
    var status;
    if (cancelCount > 0) { status = tpl('auditStatusCancel', { n: cancelCount, after: fmtKrw(after) }); }
    else if (n > 0) { status = tpl('auditStatusCount', { n: n }); }
    else { status = t('auditStatusEmpty'); }
    $('audit-status').textContent = status;
    $('audit-yearly').textContent = fmtKrw(total * 12);
    $('audit-5y').textContent = fmtKrw(total * 60);
    $('audit-5y-invest').textContent = fmtKrw(futureValue(total, INVEST_RATE / 12, INVEST_MONTHS));
    $('audit-savings-mo').textContent = fmtKrw(cancelSum);
    $('audit-savings-yr').textContent = tpl('auditSavingsYr', { val: fmtKrw(cancelSum * 12) });

    var catsHtml = '';
    for (i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      var v = byCat[c.key] || 0;
      if (v <= 0) { continue; }
      var pct = total > 0 ? (v / total * 100) : 0;
      catsHtml += '<div class="cat-bar">' +
        '<div class="cat-bar-top"><span class="cat-bar-name"><span class="cat-dot" style="background:' + c.color + '"></span>' + esc(t(c.labelKey)) + '</span>' +
        '<span class="cat-bar-val">' + esc(fmtKrw(v)) + ' · ' + pct.toFixed(1) + '%</span></div>' +
        '<div class="cat-bar-track"><div class="cat-bar-fill" style="width:' + Math.max(1, Math.min(100, pct)).toFixed(1) + '%;background:' + c.color + '"></div></div>' +
        '</div>';
    }
    $('audit-cats').innerHTML = catsHtml || ('<p class="small-note">' + esc(t('auditCatsEmpty')) + '</p>');

    var list = $('audit-cancel-list');
    if (!cancelItems.length) {
      list.innerHTML = '<li><span class="c-name">' + esc(t('auditCancelNone')) + '</span></li>';
    } else {
      list.innerHTML = cancelItems.map(function (it2) {
        var price2 = Math.max(0, Number(it2.price) || 0);
        var krw2 = it2.cur === 'USD' ? price2 * rate : price2;
        return '<li><span class="c-name">' + esc(itemName(it2) || t('itemNamePh')) + '</span><span class="c-val">−' + esc(fmtKrw(krw2)) + ' ' + esc(t('perMo')) + '</span></li>';
      }).join('');
    }

    state.audit = { total: total, cancelSum: cancelSum, after: after, cancelItems: cancelItems, cancelCount: cancelCount, n: n };
    state.results.audit = {
      event: {
        items: n,
        cancel_items: cancelCount,
        monthly_total_krw: Math.round(total),
        cancel_savings_krw: Math.round(cancelSum),
        display_currency: state.displayCur
      }
    };
  }

  /* =====================================================================
   * 5. Break-even calculator
   * ===================================================================== */

  function setVerdictPill(el, cls) {
    if (!el) { return; }
    el.className = 'verdict-pill verdict-' + cls;
  }

  function calcBreakeven() {
    var fee = Math.max(0, num('be-fee', 0));
    var uses = Math.max(0, num('be-uses', 0));
    var alt = Math.max(0, num('be-alt', 0));
    var hasInputs = fee > 0 && alt > 0;
    var perUse = uses > 0 ? (fee / uses) : null;
    var breakeven = hasInputs ? Math.ceil(fee / alt - 1e-9) : null;
    var once = uses * alt;
    var diff = once - fee;
    var verdict = 'none';
    if (hasInputs) {
      if (uses <= 0) { verdict = 'cancel'; }
      else if (uses >= breakeven * 1.2 - 1e-9) { verdict = 'keep'; }
      else if (uses >= breakeven - 1e-9) { verdict = 'borderline'; }
      else { verdict = 'cancel'; }
    }

    $('be-per-use').textContent = perUse !== null ? fmtDisplay(perUse) : '—';
    var pill = $('be-verdict');
    if (verdict === 'keep') { pill.textContent = t('beVerdictKeep'); setVerdictPill(pill, 'keep'); }
    else if (verdict === 'borderline') { pill.textContent = t('beVerdictBorderline'); setVerdictPill(pill, 'borderline'); }
    else if (verdict === 'cancel') { pill.textContent = t('beVerdictCancel'); setVerdictPill(pill, 'cancel'); }
    else { pill.textContent = t('beVerdictNone'); setVerdictPill(pill, 'none'); }

    $('be-out-fee').textContent = fmtDisplay(fee);
    $('be-breakeven').textContent = breakeven !== null ? String(breakeven) : '—';
    $('be-utilization').textContent = (breakeven && breakeven > 0 && uses > 0) ? (Math.round(uses / breakeven * 100) + '%') : '—';
    $('be-once').textContent = fmtDisplay(once);
    $('be-diff').textContent = hasInputs ? signedDisplay(diff) : '—';
    $('be-diff-year').textContent = hasInputs ? signedDisplay(diff * 12) : '—';

    var explain = '';
    if (verdict === 'none') {
      explain = t('beExplainNone');
    } else if (verdict === 'keep') {
      explain = tpl('beExplainKeep', { uses: fmtNum(uses), perUse: fmtDisplay(perUse), alt: fmtDisplay(alt), breakeven: breakeven, save: fmtDisplay(diff) });
    } else if (verdict === 'borderline') {
      explain = tpl('beExplainBorderline', { uses: fmtNum(uses), breakeven: breakeven });
    } else if (uses <= 0) {
      explain = tpl('beExplainNoUse', { fee: fmtDisplay(fee) });
    } else {
      explain = tpl('beExplainCancel', { uses: fmtNum(uses), perUse: fmtDisplay(perUse), alt: fmtDisplay(alt), breakeven: breakeven, loss: fmtDisplay(Math.abs(diff)) });
    }
    $('be-explain').innerHTML = esc(explain);

    state.be = { fee: fee, uses: uses, alt: alt, perUse: perUse, breakeven: breakeven, once: once, diff: diff, verdict: verdict };
    state.results.breakeven = {
      event: {
        monthly_fee: Math.round(fee * 100) / 100,
        uses: uses,
        alt_cost: Math.round(alt * 100) / 100,
        breakeven_uses: breakeven,
        cost_per_use: perUse !== null ? Math.round(perUse * 100) / 100 : null,
        verdict: verdict,
        currency: state.displayCur
      }
    };
  }

  /* =====================================================================
   * 6. Annual billing & shared plan calculators
   * ===================================================================== */

  function calcAnnual() {
    var m = Math.max(0, num('an-monthly', 0));
    var a = Math.max(0, num('an-annual', 0));
    var valid = m > 0 && a > 0;
    var yearM = m * 12;
    var saving = yearM - a;
    var pct = yearM > 0 ? (saving / yearM * 100) : 0;
    var effM = valid ? (a / 12) : null;
    var months = valid ? Math.ceil(a / m - 1e-9) : null;
    var verdict = 'none';
    if (valid) { verdict = saving > 0.004 ? 'annual' : 'monthly'; }

    $('an-saving').textContent = valid ? signedDisplay(saving) : '—';
    var pill = $('an-verdict');
    if (verdict === 'annual') { pill.textContent = t('anVerdictAnnual'); setVerdictPill(pill, 'keep'); }
    else if (verdict === 'monthly') { pill.textContent = t('anVerdictMonthly'); setVerdictPill(pill, 'borderline'); }
    else { pill.textContent = t('anVerdictNone'); setVerdictPill(pill, 'none'); }
    $('an-eff-monthly').textContent = effM !== null ? fmtDisplay(effM) : '—';
    $('an-year-monthly').textContent = valid ? fmtDisplay(yearM) : '—';
    $('an-discount').textContent = valid ? (Math.max(0, pct)).toFixed(1) + '%' : '—';
    $('an-breakeven').textContent = months !== null ? tpl('monthsUnit', { n: months }) : '—';

    var explain;
    if (verdict === 'annual') {
      explain = tpl('anExplainAnnual', { annual: fmtDisplay(a), monthly: fmtDisplay(m), saving: fmtDisplay(saving), pct: pct.toFixed(1), months: months });
    } else if (verdict === 'monthly') {
      explain = tpl('anExplainMonthly', { monthly: fmtDisplay(m), yearly: fmtDisplay(yearM) });
    } else {
      explain = t('anExplainNone');
    }
    $('an-explain').innerHTML = esc(explain);

    state.an = { monthly: m, annual: a, saving: saving, pct: pct, effM: effM, months: months, verdict: verdict };
    state.results.annual = {
      event: {
        monthly_price: Math.round(m * 100) / 100,
        annual_price: Math.round(a * 100) / 100,
        yearly_saving: Math.round(saving * 100) / 100,
        discount_pct: Math.round(pct * 10) / 10,
        breakeven_months: months,
        verdict: verdict,
        currency: state.displayCur
      }
    };
  }

  function calcShared() {
    var s = Math.max(0, num('sh-shared', 0));
    var n = clamp(Math.round(num('sh-people', 1)), 1, 20);
    var ind = Math.max(0, num('sh-individual', 0));
    var valid = s > 0 && ind > 0;
    var per = s / n;
    var indTotal = ind * n;
    var monthSave = indTotal - s;
    var perSave = ind - per;
    var yearSave = monthSave * 12;
    var verdict = 'none';
    if (valid) { verdict = monthSave > 0.004 ? 'shared' : 'individual'; }

    $('sh-per-person').textContent = valid ? fmtDisplay(per) : '—';
    var pill = $('sh-verdict');
    if (verdict === 'shared') { pill.textContent = t('shVerdictShared'); setVerdictPill(pill, 'keep'); }
    else if (verdict === 'individual') { pill.textContent = t('shVerdictIndividual'); setVerdictPill(pill, 'borderline'); }
    else { pill.textContent = t('shVerdictNone'); setVerdictPill(pill, 'none'); }
    $('sh-ind-total').textContent = valid ? fmtDisplay(indTotal) : '—';
    $('sh-save-mo').textContent = valid ? signedDisplay(monthSave) : '—';
    $('sh-save-person').textContent = valid ? signedDisplay(perSave) : '—';
    $('sh-save-yr').textContent = valid ? signedDisplay(yearSave) : '—';

    var explain;
    if (verdict === 'shared') {
      explain = tpl('shExplainShared', { shared: fmtDisplay(s), people: n, per: fmtDisplay(per), individual: fmtDisplay(ind), total: fmtDisplay(indTotal), save: fmtDisplay(monthSave), perSave: fmtDisplay(perSave) });
    } else if (verdict === 'individual') {
      explain = tpl('shExplainIndividual', { shared: fmtDisplay(s), people: n, per: fmtDisplay(per), individual: fmtDisplay(ind) });
    } else {
      explain = t('shExplainNone');
    }
    $('sh-explain').innerHTML = esc(explain);

    state.sh = { shared: s, people: n, individual: ind, per: per, indTotal: indTotal, monthSave: monthSave, perSave: perSave, yearSave: yearSave, verdict: verdict };
    state.results.shared = {
      event: {
        shared_price: Math.round(s * 100) / 100,
        people: n,
        individual_price: Math.round(ind * 100) / 100,
        monthly_saving: Math.round(monthSave * 100) / 100,
        verdict: verdict,
        currency: state.displayCur
      }
    };
  }

  /* =====================================================================
   * 7. Summary report (DOM, copy text, print)
   * ===================================================================== */

  function verdictBeText(v) {
    if (v === 'keep') { return t('beVerdictKeep'); }
    if (v === 'borderline') { return t('beVerdictBorderline'); }
    if (v === 'cancel') { return t('beVerdictCancel'); }
    return t('beVerdictNone');
  }
  function verdictShText(v) {
    if (v === 'shared') { return t('shVerdictShared'); }
    if (v === 'individual') { return t('shVerdictIndividual'); }
    return t('shVerdictNone');
  }
  function verdictAnText(v) {
    if (v === 'annual') { return t('anVerdictAnnual'); }
    if (v === 'monthly') { return t('anVerdictMonthly'); }
    return t('anVerdictNone');
  }

  function calcSummary() {
    var a = state.audit, be = state.be, an = state.an, sh = state.sh;
    if ($('sum-date')) { $('sum-date').textContent = todayLabel(); }
    $('sum-monthly').textContent = fmtKrw(a.total);
    $('sum-items-count').textContent = tpl('sumItemsCount', { n: a.n });
    $('sum-yearly').textContent = fmtKrw(a.total * 12);
    $('sum-5y').textContent = fmtKrw(a.total * 60);
    $('sum-cancel-mo').textContent = fmtKrw(a.cancelSum);
    $('sum-cancel-yr').textContent = fmtKrw(a.cancelSum * 12);
    $('sum-after').textContent = fmtKrw(a.after);

    var cl = $('sum-cancel-list');
    if (!a.cancelItems.length) {
      cl.innerHTML = '<li><span class="c-name">' + esc(t('auditCancelNone')) + '</span></li>';
    } else {
      cl.innerHTML = a.cancelItems.map(function (it) {
        var price = Math.max(0, Number(it.price) || 0);
        var krw = it.cur === 'USD' ? price * state.fx : price;
        return '<li><span class="c-name">' + esc(itemName(it) || t('itemNamePh')) + '</span><span class="c-val">−' + esc(fmtKrw(krw)) + ' ' + esc(t('perMo')) + '</span></li>';
      }).join('');
    }

    $('sum-be-per-use').textContent = be.perUse !== null ? fmtDisplay(be.perUse) : '—';
    $('sum-be-fee').textContent = fmtDisplay(be.fee);
    $('sum-be-uses').textContent = fmtNum(be.uses);
    $('sum-be-breakeven').textContent = be.breakeven !== null ? String(be.breakeven) : '—';
    $('sum-be-diff').textContent = be.verdict !== 'none' ? signedDisplay(be.diff) : '—';
    $('sum-be-verdict').textContent = verdictBeText(be.verdict);

    $('sum-an-saving').textContent = an.verdict !== 'none' ? signedDisplay(an.saving) : '—';
    $('sum-an-discount').textContent = an.verdict !== 'none' ? (Math.max(0, an.pct)).toFixed(1) + '%' : '—';
    $('sum-an-breakeven').textContent = an.months !== null ? tpl('monthsUnit', { n: an.months }) : '—';
    $('sum-sh-per-person').textContent = sh.verdict !== 'none' ? fmtDisplay(sh.per) : '—';
    $('sum-sh-save-yr').textContent = sh.verdict !== 'none' ? signedDisplay(sh.yearSave) : '—';
    $('sum-sh-verdict').textContent = verdictShText(sh.verdict);
  }

  function summaryText() {
    var a = state.audit, be = state.be, an = state.an, sh = state.sh;
    var lines = [];
    lines.push(t('reportTitle'));
    lines.push(todayLabel());
    lines.push('');
    lines.push('[' + t('sumBlock1') + ']');
    lines.push(t('auditMonthlyLabel') + ': ' + fmtKrw(a.total) + ' (' + tpl('sumItemsCount', { n: a.n }) + ')');
    lines.push(t('sumYearly') + ': ' + fmtKrw(a.total * 12));
    lines.push(t('sum5y') + ': ' + fmtKrw(a.total * 60));
    lines.push(t('audit5yInvest') + ': ' + fmtKrw(futureValue(a.total, INVEST_RATE / 12, INVEST_MONTHS)));
    lines.push(t('sumCancelMo') + ': ' + fmtKrw(a.cancelSum));
    lines.push(t('sumCancelYr') + ': ' + fmtKrw(a.cancelSum * 12));
    lines.push(t('sumAfter') + ': ' + fmtKrw(a.after));
    if (a.cancelItems.length) {
      lines.push(t('sumCancelListTitle') + ': ' + a.cancelItems.map(function (it) { return itemName(it) || t('itemNamePh'); }).join(', '));
    }
    lines.push('');
    lines.push('[' + t('sumBlock2') + ']');
    lines.push(t('sumBeFee') + ': ' + fmtDisplay(be.fee));
    lines.push(t('sumBeUses') + ': ' + fmtNum(be.uses));
    lines.push(t('bePerUseLabel') + ': ' + (be.perUse !== null ? fmtDisplay(be.perUse) : '—'));
    lines.push(t('sumBeBreakeven') + ': ' + (be.breakeven !== null ? be.breakeven : '—'));
    lines.push(t('sumBeMonthlySaving') + ': ' + (be.verdict !== 'none' ? signedDisplay(be.diff) : '—'));
    lines.push(t('sumBeVerdict') + ': ' + verdictBeText(be.verdict));
    lines.push('');
    lines.push('[' + t('sumBlock3') + ']');
    lines.push(t('anMonthlyLabel') + ': ' + fmtDisplay(an.monthly) + ' / ' + t('anAnnualLabel') + ': ' + fmtDisplay(an.annual));
    lines.push(t('anSaving') + ': ' + (an.verdict !== 'none' ? signedDisplay(an.saving) : '—') + ' (' + t('anDiscount') + ' ' + (an.verdict !== 'none' ? Math.max(0, an.pct).toFixed(1) + '%' : '—') + ')');
    lines.push(t('anBeMonths') + ': ' + (an.months !== null ? tpl('monthsUnit', { n: an.months }) : '—'));
    lines.push(t('shPerPerson') + ': ' + (sh.verdict !== 'none' ? fmtDisplay(sh.per) : '—') + ' (' + tpl('sumItemsCount', { n: sh.people }) + ')');
    lines.push(t('shSaveMo') + ': ' + (sh.verdict !== 'none' ? signedDisplay(sh.monthSave) : '—') + ' · ' + t('shSaveYr') + ': ' + (sh.verdict !== 'none' ? signedDisplay(sh.yearSave) : '—'));
    lines.push(t('sumShVerdict') + ': ' + verdictShText(sh.verdict));
    lines.push('');
    lines.push(t('summaryFooter'));
    return lines.join('\n');
  }

  function printHTML() {
    var a = state.audit, be = state.be, an = state.an, sh = state.sh;
    var rows = '';
    for (var i = 0; i < state.items.length; i++) {
      var it = state.items[i];
      var price = Math.max(0, Number(it.price) || 0);
      var name = itemName(it) || t('itemNamePh');
      var priceLabel = (it.cur === 'USD' ? '$' + fmtNum(price) : '₩' + Math.round(price).toLocaleString('en-US')) + ' / ' + t('perMo');
      var catLabel = '';
      for (var j = 0; j < CATS.length; j++) { if (CATS[j].key === it.cat) { catLabel = t(CATS[j].labelKey); } }
      rows += '<tr><td>' + esc(name) + '</td><td>' + esc(catLabel) + '</td><td>' + esc(priceLabel) + '</td><td>' + esc(it.cancel ? t('printCancel') : t('printKeep')) + '</td></tr>';
    }
    if (!rows) { rows = '<tr><td colspan="4">' + esc(t('itemEmpty')) + '</td></tr>'; }

    var html = '<div class="print-sheet">';
    html += '<h1>' + esc(t('sumReportTitle')) + '</h1>';
    html += '<p class="print-meta">' + esc(todayLabel()) + ' · Subscription &amp; Recurring Cost Audit Lab</p>';

    html += '<h2>' + esc(t('sumBlock1')) + '</h2>';
    html += '<table class="items-table"><colgroup><col style="width:34%"><col style="width:22%"><col style="width:24%"><col style="width:20%"></colgroup><thead><tr><th>' + esc(t('printItem')) + '</th><th>' + esc(t('printCat')) + '</th><th>' + esc(t('printPrice')) + '</th><th>' + esc(t('printStatus')) + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
    html += '<p class="print-total">' + esc(t('auditMonthlyLabel')) + ': ' + esc(fmtKrw(a.total)) + ' · ' + esc(t('sumYearly')) + ': ' + esc(fmtKrw(a.total * 12)) + ' · ' + esc(t('sum5y')) + ': ' + esc(fmtKrw(a.total * 60)) + '</p>';
    html += '<table><tbody>';
    html += '<tr><th>' + esc(t('audit5yInvest')) + '</th><td>' + esc(fmtKrw(futureValue(a.total, INVEST_RATE / 12, INVEST_MONTHS))) + '</td></tr>';
    html += '<tr><th>' + esc(t('sumCancelMo')) + '</th><td>' + esc(fmtKrw(a.cancelSum)) + ' (' + esc(t('sumCancelYr')) + ' ' + esc(fmtKrw(a.cancelSum * 12)) + ')</td></tr>';
    html += '<tr><th>' + esc(t('sumAfter')) + '</th><td>' + esc(fmtKrw(a.after)) + '</td></tr>';
    if (a.cancelItems.length) {
      html += '<tr><th>' + esc(t('sumCancelListTitle')) + '</th><td>' + esc(a.cancelItems.map(function (x) { return itemName(x) || t('itemNamePh'); }).join(', ')) + '</td></tr>';
    }
    html += '</tbody></table>';

    html += '<h2>' + esc(t('sumBlock2')) + '</h2>';
    html += '<table><tbody>';
    html += '<tr><th>' + esc(t('beMonthlyFee')) + '</th><td>' + esc(fmtDisplay(be.fee)) + '</td></tr>';
    html += '<tr><th>' + esc(t('beUsesLabel')) + '</th><td>' + esc(fmtNum(be.uses)) + '</td></tr>';
    html += '<tr><th>' + esc(t('bePerUseLabel')) + '</th><td>' + esc(be.perUse !== null ? fmtDisplay(be.perUse) : '—') + '</td></tr>';
    html += '<tr><th>' + esc(t('beBreakevenUses')) + '</th><td>' + esc(be.breakeven !== null ? String(be.breakeven) : '—') + '</td></tr>';
    html += '<tr><th>' + esc(t('sumBeMonthlySaving')) + '</th><td>' + esc(be.verdict !== 'none' ? signedDisplay(be.diff) : '—') + '</td></tr>';
    html += '<tr><th>' + esc(t('sumBeVerdict')) + '</th><td>' + esc(verdictBeText(be.verdict)) + '</td></tr>';
    html += '</tbody></table>';

    html += '<h2>' + esc(t('sumBlock3')) + '</h2>';
    html += '<table><tbody>';
    html += '<tr><th>' + esc(t('anMonthlyLabel')) + ' / ' + esc(t('anAnnualLabel')) + '</th><td>' + esc(fmtDisplay(an.monthly)) + ' / ' + esc(fmtDisplay(an.annual)) + '</td></tr>';
    html += '<tr><th>' + esc(t('anSaving')) + '</th><td>' + esc(an.verdict !== 'none' ? signedDisplay(an.saving) : '—') + '</td></tr>';
    html += '<tr><th>' + esc(t('anDiscount')) + '</th><td>' + esc(an.verdict !== 'none' ? Math.max(0, an.pct).toFixed(1) + '%' : '—') + '</td></tr>';
    html += '<tr><th>' + esc(t('anBeMonths')) + '</th><td>' + esc(an.months !== null ? tpl('monthsUnit', { n: an.months }) : '—') + '</td></tr>';
    html += '<tr><th>' + esc(t('shPerPerson')) + '</th><td>' + esc(sh.verdict !== 'none' ? fmtDisplay(sh.per) : '—') + ' (' + esc(tpl('sumItemsCount', { n: sh.people })) + ')</td></tr>';
    html += '<tr><th>' + esc(t('shSaveMo')) + ' / ' + esc(t('shSaveYr')) + '</th><td>' + esc(sh.verdict !== 'none' ? signedDisplay(sh.monthSave) : '—') + ' / ' + esc(sh.verdict !== 'none' ? signedDisplay(sh.yearSave) : '—') + '</td></tr>';
    html += '<tr><th>' + esc(t('sumShVerdict')) + '</th><td>' + esc(verdictShText(sh.verdict)) + '</td></tr>';
    html += '</tbody></table>';

    html += '<p class="print-fine">' + esc(t('printDisclaimer')) + '</p>';
    html += '</div>';
    return html;
  }

  /* =====================================================================
   * 8. Recalc, GA4 events, toast, copy, print
   * ===================================================================== */

  function recalcAll() {
    var curEl = qs('input[name="cur-display"]:checked');
    state.displayCur = (curEl && curEl.value === 'USD') ? 'USD' : 'KRW';
    state.fx = clamp(num('fx-rate', 1400), 1, 100000);
    try { calcAudit(); } catch (e1) { if (window.console) { console.error('audit', e1); } }
    try { calcBreakeven(); } catch (e2) { if (window.console) { console.error('breakeven', e2); } }
    try { calcAnnual(); } catch (e3) { if (window.console) { console.error('annual', e3); } }
    try { calcShared(); } catch (e4) { if (window.console) { console.error('shared', e4); } }
    try { calcSummary(); } catch (e5) { if (window.console) { console.error('summary', e5); } }
  }

  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') { window.gtag('event', name, params || {}); }
    } catch (e) { /* ignore */ }
  }

  function scheduleCalcEvent() {
    clearTimeout(state.calcTimer);
    state.calcTimer = setTimeout(function () {
      if (!state.initialized) { return; }
      var names = { audit: 'subscription_audit', breakeven: 'breakeven_calculate', annual: 'annual_calculate' };
      var r = state.results[state.tab];
      if (!r || !r.event) { return; }
      track(names[state.tab] || 'calculate', r.event);
    }, 700);
  }

  var toastTimer = null;
  function showToast(msg) {
    var el = qs('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function copyText(text, toastMsg) {
    if (!text) { return; }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? (toastMsg || t('copiedMsg')) : t('copyFailedMsg'));
      } catch (e) { showToast(t('copyFailedMsg')); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { showToast(toastMsg || t('copiedMsg')); }, fallback);
    } else {
      fallback();
    }
  }

  function copySummary(tab) {
    var text = summaryText();
    if (!text) { return; }
    track('copy_summary', { tab: tab || 'summary' });
    copyText(text, t('copiedMsg'));
  }

  function printTab(tab) {
    $('print-summary').innerHTML = printHTML();
    track('print_summary', { tab: tab || 'summary' });
    window.print();
  }

  /* =====================================================================
   * 9. Data persistence (localStorage)
   * ===================================================================== */

  function collectData() {
    return {
      v: 1,
      items: state.items.map(function (it) {
        return { id: it.id, preset: it.preset || null, name: it.name || '', cat: it.cat, price: it.price, cur: it.cur, cancel: !!it.cancel };
      }),
      displayCur: state.displayCur,
      fx: state.fx,
      beFee: $('be-fee') ? $('be-fee').value : '',
      beUses: $('be-uses') ? $('be-uses').value : '',
      beAlt: $('be-alt') ? $('be-alt').value : '',
      anMonthly: $('an-monthly') ? $('an-monthly').value : '',
      anAnnual: $('an-annual') ? $('an-annual').value : '',
      shShared: $('sh-shared') ? $('sh-shared').value : '',
      shPeople: $('sh-people') ? $('sh-people').value : '',
      shIndividual: $('sh-individual') ? $('sh-individual').value : ''
    };
  }

  function saveData() {
    try { localStorage.setItem(STORE_DATA, JSON.stringify(collectData())); } catch (e) { /* ignore */ }
  }

  var RESTORE_IDS = ['be-fee', 'be-uses', 'be-alt', 'an-monthly', 'an-annual', 'sh-shared', 'sh-people', 'sh-individual'];
  var RESTORE_KEYS = ['beFee', 'beUses', 'beAlt', 'anMonthly', 'anAnnual', 'shShared', 'shPeople', 'shIndividual'];

  function restoreData() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_DATA); } catch (e) { raw = null; }
    if (!raw) { return false; }
    var data = null;
    try { data = JSON.parse(raw); } catch (e2) { data = null; }
    if (!data || typeof data !== 'object') { return false; }

    if (Array.isArray(data.items)) {
      var clean = [];
      for (var i = 0; i < data.items.length; i++) {
        var it = data.items[i];
        if (!it || typeof it !== 'object') { continue; }
        var cat = 'living';
        for (var c = 0; c < CATS.length; c++) { if (CATS[c].key === it.cat) { cat = it.cat; } }
        clean.push({
          id: String(it.id || nextId()),
          preset: (it.preset && PRESETS[it.preset]) ? it.preset : null,
          name: String(it.name || ''),
          cat: cat,
          price: isFinite(Number(it.price)) ? Math.max(0, Number(it.price)) : 0,
          cur: it.cur === 'USD' ? 'USD' : 'KRW',
          cancel: !!it.cancel
        });
      }
      state.items = clean;
    }
    if (data.displayCur === 'USD' || data.displayCur === 'KRW') { setRadio('cur-display', data.displayCur); }
    if (data.fx !== undefined && data.fx !== null && data.fx !== '') { $('fx-rate').value = data.fx; }
    for (var k = 0; k < RESTORE_IDS.length; k++) {
      var v = data[RESTORE_KEYS[k]];
      if (v !== undefined && v !== null && v !== '') {
        var el = $(RESTORE_IDS[k]);
        if (el) { el.value = v; }
      }
    }
    return true;
  }

  /* Convert the money inputs when the display currency changes. */
  function roundForCur(v, cur) {
    if (cur === 'USD') { return Math.round(v * 100) / 100; }
    return Math.round(v / 10) * 10;
  }

  function onCurrencyChange(newCur) {
    if (newCur !== 'KRW' && newCur !== 'USD') { return; }
    var old = state.displayCur;
    if (old === newCur) { return; }
    var rate = clamp(num('fx-rate', 1400), 1, 100000);
    for (var i = 0; i < MONEY_IDS.length; i++) {
      var el = $(MONEY_IDS[i]);
      if (!el) { continue; }
      var v = parseFloat(String(el.value).replace(/,/g, ''));
      if (!isFinite(v)) { continue; }
      var nv = (old === 'KRW' && newCur === 'USD') ? (v / rate) : (v * rate);
      el.value = String(roundForCur(nv, newCur));
    }
    state.displayCur = newCur;
    recalcAll();
    saveData();
    scheduleCalcEvent();
    track('currency_switch', { currency: newCur });
  }

  function krwToDisplayInput(krw) {
    return state.displayCur === 'USD' ? roundForCur(krw / state.fx, 'USD') : krw;
  }

  function applyBeExample(key) {
    var ex = BE_EXAMPLES[key];
    if (!ex) { return; }
    $('be-fee').value = String(krwToDisplayInput(ex.fee));
    $('be-uses').value = String(ex.uses);
    $('be-alt').value = String(krwToDisplayInput(ex.alt));
    recalcAll();
    saveData();
    scheduleCalcEvent();
    track('example_preset_click', { preset: 'breakeven_' + key, source: 'breakeven_example' });
  }

  function applyAnExample(key) {
    var ex = AN_EXAMPLES[key];
    if (!ex) { return; }
    $('an-monthly').value = String(krwToDisplayInput(ex.monthly));
    $('an-annual').value = String(krwToDisplayInput(ex.annual));
    recalcAll();
    saveData();
    scheduleCalcEvent();
    track('example_preset_click', { preset: 'annual_' + key, source: 'annual_example' });
  }

  function applyShExample(key) {
    var ex = SH_EXAMPLES[key];
    if (!ex) { return; }
    $('sh-shared').value = String(krwToDisplayInput(ex.shared));
    $('sh-people').value = String(ex.people);
    $('sh-individual').value = String(krwToDisplayInput(ex.individual));
    recalcAll();
    saveData();
    scheduleCalcEvent();
    track('example_preset_click', { preset: 'shared_' + key, source: 'shared_example' });
  }

  /* =====================================================================
   * 10. Language, theme, tabs
   * ===================================================================== */

  function updateThemeLabel() {
    var label = $('theme-label');
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (label) { label.textContent = isDark ? t('themeLight') : t('themeDark'); }
    var btn = $('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', isDark
        ? (state.lang === 'ko' ? '라이트 테마로 전환' : 'Switch to light theme')
        : (state.lang === 'ko' ? '다크 테마로 전환' : 'Switch to dark theme'));
    }
  }

  function applyLang(lang) {
    state.lang = (lang === 'ko') ? 'ko' : 'en';
    document.documentElement.lang = state.lang;
    var els = qsa('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      var val = (I18N[state.lang] && I18N[state.lang][key] !== undefined) ? I18N[state.lang][key] : I18N.en[key];
      if (val !== undefined) { els[i].textContent = val; }
    }
    document.title = META_TEXT[state.lang].title;
    var md = qs('meta[name="description"]');
    if (md) { md.setAttribute('content', META_TEXT[state.lang].desc); }
    var ogt = qs('meta[property="og:title"]');
    if (ogt) { ogt.setAttribute('content', META_TEXT[state.lang].title); }
    var ogd = qs('meta[property="og:description"]');
    if (ogd) { ogd.setAttribute('content', META_TEXT[state.lang].desc); }
    var langLabel = $('lang-label');
    if (langLabel) { langLabel.textContent = state.lang === 'ko' ? 'EN' : '한국어'; }
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.setAttribute('aria-label', state.lang === 'ko' ? 'Switch to English' : '한국어로 전환');
      langBtn.setAttribute('title', state.lang === 'ko' ? 'English' : '한국어');
    }
    updateThemeLabel();
    renderItems();
    recalcAll();
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    if (state.theme === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    updateThemeLabel();
  }

  function tabFromLocation() {
    var h = (location.hash || '').replace(/^#/, '').toLowerCase();
    if (TAB_IDS.indexOf(h) !== -1) { return h; }
    try {
      var p = new URLSearchParams(location.search).get('tab');
      if (p && TAB_IDS.indexOf(p.toLowerCase()) !== -1) { return p.toLowerCase(); }
    } catch (e) { /* ignore */ }
    return null;
  }

  function activateTab(tab, opts) {
    if (TAB_IDS.indexOf(tab) === -1) { tab = 'audit'; }
    state.tab = tab;
    var btns = qsa('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === tab;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      btns[i].tabIndex = on ? 0 : -1;
      if (on) { btns[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    }
    var panels = qsa('.tab-panel');
    for (var j = 0; j < panels.length; j++) {
      var isOn = panels[j].getAttribute('data-panel') === tab;
      panels[j].hidden = !isOn;
      panels[j].classList.toggle('active', isOn);
    }
    var o = opts || {};
    if (!o.silent) {
      try { history.replaceState(null, '', '#' + tab); } catch (e) { location.hash = tab; }
    }
    if (!o.noTrack && state.initialized) { track('tab_switch', { tab: tab }); }
    scheduleCalcEvent();
  }

  /* =====================================================================
   * 11. Events & init
   * ===================================================================== */

  function bindEvents() {
    // tabs
    qsa('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { activateTab(btn.getAttribute('data-tab')); });
      btn.addEventListener('keydown', function (e) {
        var idx = TAB_IDS.indexOf(state.tab);
        var next = null;
        if (e.key === 'ArrowRight') { next = TAB_IDS[(idx + 1) % TAB_IDS.length]; }
        else if (e.key === 'ArrowLeft') { next = TAB_IDS[(idx - 1 + TAB_IDS.length) % TAB_IDS.length]; }
        else if (e.key === 'Home') { next = TAB_IDS[0]; }
        else if (e.key === 'End') { next = TAB_IDS[TAB_IDS.length - 1]; }
        if (next) {
          e.preventDefault();
          activateTab(next);
          var nb = qs('.tab-btn[data-tab="' + next + '"]');
          if (nb) { nb.focus(); }
        }
      });
    });

    window.addEventListener('hashchange', function () {
      var tab = tabFromLocation();
      if (tab && tab !== state.tab) { activateTab(tab, { silent: true }); }
    });

    // lang / theme
    $('lang-toggle').addEventListener('click', function () {
      var next = state.lang === 'ko' ? 'en' : 'ko';
      try { localStorage.setItem(STORE_LANG, next); } catch (e) { /* ignore */ }
      applyLang(next);
      track('lang_switch', { lang: next });
    });
    $('theme-toggle').addEventListener('click', function () {
      var next = state.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(STORE_THEME, next); } catch (e) { /* ignore */ }
      applyTheme(next);
      track('theme_switch', { theme: next });
    });

    // display currency radio
    qsa('input[name="cur-display"]').forEach(function (r) {
      r.addEventListener('change', function () { onCurrencyChange(r.value); });
    });

    // preset add buttons
    qsa('.preset-add').forEach(function (btn) {
      btn.addEventListener('click', function () { addPreset(btn.getAttribute('data-preset')); });
    });

    // audit item list (delegated)
    var itemsBox = $('audit-items');
    if (itemsBox) {
      itemsBox.addEventListener('input', function (e) {
        var tgt = e.target;
        if (!tgt || !tgt.closest) { return; }
        var row = tgt.closest('.item-row');
        if (!row) { return; }
        var it = findItem(row.getAttribute('data-id'));
        if (!it) { return; }
        if (tgt.classList.contains('item-name')) {
          it.preset = null;
          it.name = tgt.value;
        } else if (tgt.classList.contains('item-price')) {
          var pv = parseFloat(String(tgt.value).replace(/,/g, ''));
          it.price = isFinite(pv) ? Math.max(0, pv) : 0;
        }
      });
      itemsBox.addEventListener('change', function (e) {
        var tgt = e.target;
        if (!tgt || !tgt.closest) { return; }
        var row = tgt.closest('.item-row');
        if (!row) { return; }
        var it = findItem(row.getAttribute('data-id'));
        if (!it) { return; }
        if (tgt.classList.contains('item-cat')) {
          it.cat = tgt.value;
        } else if (tgt.classList.contains('item-cur')) {
          it.cur = tgt.value === 'USD' ? 'USD' : 'KRW';
        } else if (tgt.classList.contains('item-cancel')) {
          it.cancel = !!tgt.checked;
          row.classList.toggle('is-cancel', it.cancel);
          track('item_cancel_toggle', { cancel: it.cancel });
        }
      });
      itemsBox.addEventListener('click', function (e) {
        var tgt = e.target;
        if (!tgt || !tgt.closest) { return; }
        var rm = tgt.closest('.item-remove');
        if (!rm) { return; }
        var row = rm.closest('.item-row');
        if (!row) { return; }
        var id = row.getAttribute('data-id');
        state.items = state.items.filter(function (x) { return x.id !== id; });
        renderItems();
        recalcAll();
        saveData();
        scheduleCalcEvent();
        track('item_remove', {});
      });
    }

    if ($('add-item')) { $('add-item').addEventListener('click', addBlankItem); }
    if ($('load-sample')) { $('load-sample').addEventListener('click', function () { loadSample(false); }); }
    if ($('clear-items')) { $('clear-items').addEventListener('click', clearItems); }

    // example buttons
    qsa('.example-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.getAttribute('data-be-example')) { applyBeExample(btn.getAttribute('data-be-example')); }
        else if (btn.getAttribute('data-an-example')) { applyAnExample(btn.getAttribute('data-an-example')); }
        else if (btn.getAttribute('data-sh-example')) { applyShExample(btn.getAttribute('data-sh-example')); }
      });
    });

    // recalc on any input/change inside a tab panel or the currency bar
    function onFormChange(e) {
      if (!e.target) { return; }
      // A radio fires "input" before "change": let onCurrencyChange convert the money
      // inputs first instead of recalculating with the new currency prematurely.
      if (e.type === 'input' && e.target.name === 'cur-display') { return; }
      if (e.target.closest && (e.target.closest('.tab-panel') || e.target.closest('.currency-bar'))) {
        recalcAll();
        saveData();
        scheduleCalcEvent();
      }
    }
    document.addEventListener('input', onFormChange);
    document.addEventListener('change', onFormChange);

    // prevent implicit form submission
    qsa('form').forEach(function (f) {
      f.addEventListener('submit', function (ev) { ev.preventDefault(); });
    });

    // delegated clicks: copy / print / affiliate / gumroad
    document.addEventListener('click', function (e) {
      if (!e.target.closest) { return; }
      var copyBtn = e.target.closest('.copy-btn');
      if (copyBtn) { copySummary(copyBtn.getAttribute('data-tab')); return; }
      var printBtn = e.target.closest('.print-btn');
      if (printBtn) { printTab(printBtn.getAttribute('data-tab')); return; }
      var gear = e.target.closest('.gear-card[data-affiliate]');
      if (gear) {
        track('affiliate_click', {
          item: gear.getAttribute('data-affiliate'),
          network: 'aliexpress',
          affiliate_tracking_id: AFFILIATE_TRACKING_ID
        });
        return;
      }
      var gum = e.target.closest('[data-gumroad]');
      if (gum) { track('gumroad_click', { item: gum.getAttribute('data-gumroad') }); return; }
    });

    window.addEventListener('beforeprint', function () {
      $('print-summary').innerHTML = printHTML();
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
      });
    }
  }

  function init() {
    // language: URL ?lang= > localStorage > default en
    var lang = null;
    try { lang = new URLSearchParams(location.search).get('lang'); } catch (e) { lang = null; }
    if (lang !== 'ko' && lang !== 'en') {
      try { lang = localStorage.getItem(STORE_LANG); } catch (e2) { lang = null; }
    }
    if (lang !== 'ko' && lang !== 'en') { lang = DEFAULT_LANG; }
    state.lang = lang;

    // theme
    var theme = null;
    try { theme = localStorage.getItem(STORE_THEME); } catch (e3) { theme = null; }
    applyTheme(theme === 'dark' ? 'dark' : 'light');

    var restored = restoreData();
    if (!restored) { state.items = sampleItems(); }
    renderItems();
    bindEvents();
    applyLang(lang);
    var y = $('year'); if (y) { y.textContent = String(new Date().getFullYear()); }

    var initialTab = tabFromLocation() || 'audit';
    state.initialized = true;
    activateTab(initialTab, { silent: true, noTrack: true });

    registerServiceWorker();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
