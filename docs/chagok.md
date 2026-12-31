# 차곡차곡 사이트 (chagok.novum-lab.com)

차곡차곡 앱의 소개(랜딩) · 고객 지원 · 이용약관 · 개인정보 처리방침 사이트. 파일은 이 레포 `chagok/` 에 있다.
앱은 약관 · 처리방침(`/{terms,privacy}/`)을 앱 안 시트로 열고, 판 정보는 `versions.json` 을 읽는다. 앱은 이 주소(`https://chagok.novum-lab.com`)를 읽는다(앱 `src/policy/urls.ts`). 약관과 처리방침의 원본은 이 레포 `chagok/` 하나뿐이다.

| 경로 | 내용 | 검색 노출 |
|---|---|---|
| `/` | 랜딩(`index.html`, 스타일 `assets/landing.css`, 그림 `assets/img`, 영상 `assets/vid`, 글꼴 `assets/fonts` — Neo둥근모 원본 그대로(모든 글자), SIL OFL 1.1, `LICENSE.txt`) | 허용 |
| `/support/` | 문의, 자주 묻는 것, 운영자 정보 | 허용 |
| `/en/`, `/en/support/` | 랜딩과 고객 지원 영어판(2026-11-06, 앱 1.1.0). 그림은 `assets/img/en/` | 허용 |
| `/ja/`, `/ja/support/` | 랜딩과 고객 지원 일본어판(2026-11-14 준비, 앱 1.2.0). 바닥글과 지원에 일본어 약관 `/ja/terms/`, 처리방침 `/ja/privacy/`, 特定商取引法に基づく表記 `/ja/tokushoho/`(약관 담당이 만든다) 링크. 앱 화면 그림과 영상은 일본어 캡처 전이라 영어(`assets/img/en/`, `assets/vid/en/`)를 임시로 쓴다 | 허용 |
| `/en/delete-account/`, `/ja/delete-account/` | 계정 삭제 안내 영어판, 일본어판(2026-12-30, Google Play 등록용). 언어는 `assets/lang.js`가 고른다. 「삭제한 뒤에도 잠시 남는 정보」의 기간은 처리방침 5절, 16절과 같아야 하니 처리방침 기간을 바꾸면 세 언어를 같이 고친다. 영어와 일본어는 원어민 검수 전 | 허용 |
| `/terms/`, `/privacy/`, `/delete-account/`, `/versions.json` | 약관, 처리방침, 계정 삭제 안내, 판 목록 — **앱이 읽는 경로라 바꾸지 않는다** | 허용 (`/versions.json` 은 sitemap 에 넣지 않는다) |
| `/threads/` | SNS 프로필용 짧은 주소(2026-11-08). `/?utm_source=threads&utm_medium=social&utm_content=profile` 로 넘겨 GA 에 threads / social 로 잡히게 한다. 이 페이지에는 GA 를 넣지 않는다. 새 SNS 는 폴더를 복사해 `utm_source` 만 바꾼다(소문자, 한 번 정한 이름은 바꾸지 않는다). 영어 브라우저는 `assets/lang.js` 가 꼬리표를 그대로 들고 `/en/` 으로 옮긴다 | 차단(페이지의 `noindex`) |
| `/invite/<코드>` | 함께 목표 초대 페이지(`invite/index.html`, `assets/invite/`). 앱이 없거나 앱이 열리지 않을 때 보인다 | 차단(페이지의 `noindex`) |
| `/.well-known/apple-app-site-association` | 앱이 `/invite/*` 링크를 바로 여는 유니버설 링크 설정. 출시 앱(`com.novumlab.chagok`)과 개발 앱(`.dev`) | — |
| `/.well-known/assetlinks.json` | Android 앱이 `/invite/*` 링크를 바로 여는 App Links 설정. Play 앱 서명 키 셋의 SHA-256 지문을 모두 적는다(Play Console의 [모든 인증서 지문 복사]). 키를 바꾸면 같이 고친다 | — |

**언어(2026-11-06, 일본어 2026-11-14):** 랜딩과 고객 지원은 `assets/lang.js`가 약관(`assets/policy.js`)과 같은 규칙으로 언어를 고른다: `?lang=ko|en|ja` → 이 브라우저에 기억한 값(`chagok-policy-lang`, 약관과 같은 이름) → 브라우저 첫 언어(한국어면 한국어, 일본어면 일본어, 나머지는 영어). 짝 페이지는 `<html data-alt-ko data-alt-en data-alt-ja>`(자기 언어는 빼고)의 상대 주소라 개발 사이트에서도 같은 사이트 안으로 옮긴다. 고른 언어의 짝이 없는 페이지는 옮기지 않는다. 고른 적 없는 검색엔진과 미리보기 로봇은 옮기지 않는다. 각 페이지에 `hreflang`(ko, en, ja, x-default=en)을 두고 `sitemap.xml`에도 짝을 적는다. 위 막대와 바닥글의 언어 링크는 자기 말을 뺀 두 언어다. 영어 문구는 앱 `src/i18n/en.ts`(slots, Tally board, Calendar board, Finished, Own boards, One board)와 영어 스토어 스크린샷 문구에 맞춘다. 영어판 App Store 링크는 지역 없는 `https://apps.apple.com/app/id6824725721`, 배지는 Apple 공식 US-UK 검은색(`assets/img/app-store-badge-en.svg`, developer.apple.com 원본 그대로). 영어판 운영자 주소는 약관 영어판과 같은 영문 표기다. 영어판의 워치와 위젯은 영상 대신 영어 캡처 그림이고, 첫 화면 휴대폰도 영상 대신 목표 탭 캡처다(스플래시 영상 끝에 한국어 화면이 나와서). **랜딩 문구를 고치면 영어판(`en/index.html`)과 일본어판(`ja/index.html`)도 같이 고친다.**

**일본어판(2026-11-14):** `ja/index.html`은 영어판을 바탕으로 만들었다. 용어는 앱 `src/i18n/ja.ts`와 같다(앱 이름과 차곡이 모두 チャゴク, 스티커 シール, 판 台紙, 칸 マス, 적립판 回数の台紙, 달력판 カレンダーの台紙). 원어민 검수 전이다. 글꼴은 앱 일본어 화면과 같은 DotGothic16(SIL OFL 1.1, `assets/fonts/dotgothic16/LICENSE.txt`)이고, 페이지가 쓰는 글자와 가나만 남긴 부분 집합이라 **일본어 문구(랜딩, 초대, 미리보기 그림)를 고치면 `python3 deploy/build-chagok-ja-font.py <앱 저장소>/src/design-system/assets/dotgothic16-jis.ttf`로 다시 만든다**(fonttools, brotli 필요). 일본어는 낱말 사이 빈칸이 없어 `:lang(ja)`에서 `word-break: keep-all`을 풀었다. App Store 배지는 Apple 공식 일본어판 `assets/img/app-store-badge-ja.svg`(toolbox.marketingtools.apple.com 원본 그대로, 한국어 배지와 같은 출처), 링크는 영어판과 같은 지역 없는 주소다. 공유 그림 `assets/img/ja/og.jpg`는 `node deploy/build-chagok-landing-og.mjs`로 만든다(한국어와 영어 og.jpg 는 만든 스크립트가 없어 영어 그림 가운데만 덮어 다시 그린다). 운영자 줄에는 주소와 전화를 쓰지 않고 약관 일본어판과 같이 「청구하면 알린다」와 特商法 표기 링크를 둔다(아래 「일본어 약관」). 영어 지원 페이지 전화는 일본의 050 번호와 헷갈리지 않게 `+82-50-6994-4416`으로 바꿨다(2026-11-14). **일본어판에는 Google 애널리틱스를 넣지 않았다**(처리방침 15절이 한국어와 영어 두 주소만 적는다. 넣으려면 처리방침도 같이 고친다).

랜딩 한국어(`/`)와 영어(`/en/`) 첫 화면에만 Google 애널리틱스(측정 ID `G-DR15LTP1EW`, 속성 「차곡차곡 랜딩」)를 넣는다. 해외 접근을 보려고 영어판에도 넣었고(2026-11-07 사용자), 처리방침 2판 15절도 두 주소를 적는다. 영어 지원 페이지 등 다른 페이지에는 넣지 않는다. 언어를 옮기는 중이면(`window.chagokLangRedirect`) 태그를 부르지 않는다. 처리방침 1판 15절이 이 설정을 설명하므로, 아래를 바꾸면 15절도 같이 고친다. 페이지 소스는 누구나 보므로 GA 코드에 주석을 달지 않고 이유는 여기에 적는다.
- 동의 기본값은 태그를 읽기 전에 정한다. EEA 30개국과 영국은 `analytics_storage: 'denied'`(쿠키 없이 측정), 광고 항목 셋은 모든 지역에서 `denied`.
- `cookie_domain` 을 `chagok.novum-lab.com` 으로 고정한다. 기본값 `auto` 는 쿠키를 `.novum-lab.com` 에 저장해 다른 서비스 주소까지 보낸다.
- `allow_google_signals`, `allow_ad_personalization_signals` 는 `false`. 콘솔의 데이터 보관은 2개월(2026-11-04 확인).

랜딩의 App Store 배지 세 곳(위 막대, 첫 화면, 맨 아래)은 2026-11-04부터 한국 App Store 앱 페이지로 연결한다(앱 1.0 출시 2026-11-03). 배지는 Apple 공식 자산 `assets/img/app-store-badge-ko.svg`(검은색, 한국어) 그대로이고, 화면 높이 40px 이상으로 둔다(App Store 마케팅 지침). 휴대폰 화면에는 첫 화면 배지가 없고 위 막대와 맨 아래 두 곳이다. 배지 그림은 고치지 않고, 도트 글꼴 느낌은 배지 위 「무료로 받을 수 있어요」 한 줄(`.store-cap`)로 낸다. 배지에 Apple 로고를 따로 넣은 버튼을 직접 만들지 않는다(같은 지침: Apple 로고 단독 사용 금지).

**배지 추적(2026-11-09):** 배지 4곳(위 막대 `nav`, 첫 화면 `hero`, 휴대폰 끝 `mobile_end`, 맨 아래 `bottom` — 영어판도 같다)에 `data-position` 과 App Store 캠페인 꼬리표 `?pt=129642498&ct=landing&mt=8` 이 붙어 있다. `assets/store-links.js` 가 들어온 `utm_source` 로 `ct` 를 `landing_threads` 처럼 바꾸고(App Store Connect 분석의 캠페인에서 다운로드 수), 누르면 GA 이벤트 `app_store_click`(position, store_campaign — `campaign` 은 GA 유입 경로 예약 이름이라 쓰지 않는다)을 보낸다. Apple 은 캠페인 하나에 서로 다른 Apple 계정 5개 이상이 설치해야 숫자를 보여 주므로 캠페인은 SNS 단위로만 나누고 위치는 GA 로 본다. `pt` 는 App Store Connect 캠페인 링크 만들기에서 확인한 제공자 ID 다. 배지를 더하면 `data-position` 과 같은 꼬리표를 붙인다.

휴대폰 폭(560px 이하)에서는 컴퓨터용 구역을 숨기고 `index.html` 의 `<main id="m" class="m-only">` 를 보여 준다(2026-11-04). 휴대폰 한 화면을 한 섹션으로 짠 별도 구성이라, **랜딩 문구를 고치면 컴퓨터용 구역과 `#m` 두 곳을 같이 고친다.**

**새해판(2026-12-24, 앱 1.6.0 새해 열기구):** `landing.css` 맨 끝 「새해」 덩어리(밤하늘, 깃발 줄, 색종이), 첫 화면 스티커, 폰 영상(`assets/vid/newyear-*`), 「열기구」 칸(`#newyear`, 폰은 `.m-newyear`), 파비콘 `assets/img/icon.png`, 공유 그림 여섯 장(`NEWYEAR=1 [KIND=landing] [LANG_CODE=en|ja] node deploy/build-chagok-og.mjs`)이 시즌 그림이다. 다음 시즌에는 이것들을 같이 바꾼다. 겨울판은 git 기록에 있다.
- 첫 화면(`.m-hero2`)은 기기 화면 높이(위 막대 62px 제외)를 채운다. 차곡이는 앱 스플래시(앱 `src/design-system/splash.tsx`)의 판 받기 장면을 `assets/hero-splash.js` 가 같은 도트 그림(앱 `docs/design/character/character-data.json` 의 `splashLayers`)과 타이밍으로 한 번 그린다(색 채우기와 글자 치기는 뺐다). 스크립트가 없어도 판 세 장을 인 마지막 장면이 HTML에 들어 있다.
- 첫 화면 둘레의 스티커(`assets/img/st-*.png`, 앱 `assets/widget-art/color-*.png` 원본)은 컴퓨터와 휴대폰 첫 화면에 모두 있다. 두 화면 모두 첫 화면 전체 폭에 흩뿌려 모서리와 가장자리에 반쯤 걸치게 놓는다. 컴퓨터는 1181px 이상에서 글 오른쪽에 두 장(`.wide-only`)을 더하고, 첫 화면이 세로로 쌓이는 561~900px에서는 글을 가리지 않게 자리를 따로 정한다. 첫 화면이 열리면 한 장씩 붙고(앱 `StickMotion` 과 같은 느낌), 그 뒤 첫 화면이 보이는 동안 4.5초마다 한 장만 다시 톡 붙는다(`assets/hero-splash.js`). 동작 줄이기 설정이면 움직이지 않는다.
- 「하나씩 채워 가는 재미」의 붙이는 재미와 완성하는 재미 그림은 앱 화면 캡처가 아니라 앱 스티커 원본과 차곡이 그림(`mascot-excited.png`)으로 HTML에서 그린 작은 판(`.mini`)이다. 붙이는 재미 판은 빈칸 두 곳에 스티커가 차례로 붙는 장면을 반복한다.
- 앱의 스플래시나 붙이기 모션을 바꾸면 여기도 맞춘다.

판 본문(`terms/v1` 등)의 사이트 안 링크는 `/delete-account/` 처럼 **사이트 기준 절대 경로**로 쓴다 — 같은 본문이 `/privacy/v1/` 과 `/privacy/`(끼워 넣기) 두 주소에서 보여 상대 경로는 한쪽에서 깨진다.
문의 메일 링크(랜딩 footer `index.html` · `terms/v1` · `privacy/v1` · `support` · `delete-account` 5곳)는 앱 설정 「문의하기」와 같은 제목 · 본문 틀을 `encodeURIComponent` 로 미리 인코딩해 `href` 에 넣었다(앱 `src/support/contactMail.ts` 의 `SUBJECT.question` · `BODY.question` — 사이트는 앱 버전 · OS 를 모르니 `---` 아래 앱 정보 줄은 뺀다). 앱 틀을 바꾸면 5곳도 같이 바꾼다.

## 초대 페이지 (2026-11-06)

- 모양은 앱 디자인 시스템과 같다(앱 저장소 `docs/design/proposals-2026-10/invite-web-v2` C안). 계단 테두리는 `assets/invite/invite.js`가 앱 `PixelFrame`과 같은 계산으로 그린다.
- 페이지가 운영 서버 초대 미리보기(`preview_invite`, 로그인 없이)를 불러 목표 이름, 초대한 사람, 함께하는 사람 스티커를 넣는다. 공개 키(anon)는 앱에 들어 있는 것과 같다. 운영 서버 주소나 키가 바뀌면 `invite.js` 맨 위 두 줄을 바꾼다. 서버에 닿지 못하면 목표 이름 없이 기본 안내가 남는다.
- 서버가 돌려주는 `closed`, `full`, `rate_limited`(없는 코드를 한 곳에서 1시간 30번, 앱 저장소 `supabase/migrations/20261106000001~3`)마다 차곡이 카드를 보여 준다.
- 차곡이 그림과 스티커는 앱 저장소에서 만든다: `node deploy/build-chagok-invite-assets.mjs <chagok-app 경로>`.
- 초대 링크 미리보기 그림(`assets/invite/og.png`, 1200×630)은 `node deploy/build-chagok-og.mjs`로 만든다(맥 Chrome 헤드리스). 카카오톡이 양옆을 잘라서 스티커 타일은 글과 차곡이에서 40px, 양옆 끝에서 60px 넘게 떨어뜨리고, 스크립트가 이 간격을 재서 어기면 멈춘다.
- **영어 초대(2026-11-12):** 앱 1.1.1부터 앱 언어가 영어면 초대 링크에 `?lang=en`을 붙인다. Caddy가 `lang=en`인 `/invite/*`를 `invite/en.html`로 보낸다(링크 미리보기 og 메타가 영어). 그림은 `LANG_CODE=en node deploy/build-chagok-og.mjs`로 만든 `assets/invite/og-en.png`. 본문은 `index.html`과 같으니 한쪽을 고치면 다른 쪽도 고친다. og 그림 주소의 `?v=`는 카카오톡 캐시를 넘기려고 그림을 바꿀 때마다 올린다.
- **일본어 초대(2026-11-14 준비, 앱 1.2.0):** 앱 언어가 일본어면 초대 링크에 `?lang=ja`가 붙는다. 영어와 같이 Caddy가 `lang=ja`인 `/invite/*`를 `invite/ja.html`로 보내야 한다(**운영 Caddy에 아직 넣지 않았다**, 파일이 운영에 올라간 뒤 넣는다). 그림은 `LANG_CODE=ja node deploy/build-chagok-og.mjs`로 만든 `assets/invite/og-ja.png`(DotGothic16, 글과 차곡이 묶음 0.85배). 본문 글은 `index.html`, `en.html`, `ja.html`의 `data-ja`와 `invite.js`의 `JA` 문구다. 글꼴은 `:lang(ja)`일 때 DotGothic16(부분 집합에 없는 한자가 든 목표 이름은 그 글자만 시스템 글꼴로 그려진다).
- **미리보기 그림 간격(2026-11-12):** 카카오톡은 카드를 2:1로 크게 채우며 양옆을 100px 안팎 자른다. 40px 간격에서는 오른쪽 물방울 타일이 「채워요」에 붙어 보였다. 지금 검사는 글 줄마다 80px, 글과 차곡이 묶음은 한국어 0.9배, 영어 0.85배다.
- **서버(Caddy) 설정은 끝났다(2026-11-06, 운영 서버):** `/invite/*`를 `/invite/index.html`로 보내고, `/.well-known/apple-app-site-association`을 `Content-Type: application/json`으로 낸다. 이 설정이 빠지면 `/invite/<코드>`가 404다.

## 개정하는 방법

**정식 출시 전에는 새 판을 만들지 않고 1판(`terms/v1`, `privacy/v1`)을 고친다** (2026-10-14 결정). 아래는 출시 뒤 개정할 때다.

1. `chagok/terms/v2/index.html` 처럼 새 판 폴더를 만든다. 이미 시행된 판의 본문은 고치지 않는다(오탈자만).
2. `chagok/versions.json` 에 판을 추가한다. `postedAt`(게시일)과 `effectiveAt`(시행일)은 로컬 날짜 `YYYY-MM-DD`.
   - 사전 고지: 시행일 7일 전, 이용자에게 불리하면 30일 전에 게시한다.
   - `requiresConsent`: 다시 동의를 받을 개정이면 `true` 로 적어 두지만 **앱은 이 값을 읽지 않는다** — 2026-10-01 설계 변경으로 재동의 화면이 없다(앱 `src/policy/versions.ts` 주석). 바꿔도 앱 동작은 그대로다.
3. 시행일 전까지 `terms/` 는 이전 판을 보여주고 위에 "M월 D일부터 바뀌어요"를 띄운다.
   **시행 중인 판**(시행일이 지난 판 중 번호가 가장 큰 것)은 사이트와 앱이 같게 고르지만, **시행 예정 판**은 다르게 고른다.
   - 사이트(`assets/policy.js`): 시행일이 오늘보다 뒤인 판 중 **시행일이 가장 이른 것**(게시일은 안 본다)
   - 앱(`src/policy/versions.ts` `upcomingChange`): 게시일 ≤ 오늘 < 시행일인 판 중 **번호가 가장 큰 것**(이미 알린 판 · 시행 중인 판이 없는 처음 게시는 빼고)

   그래서 **예정 판은 하나만 두고, 게시일을 미래로 두지 않는다**(게시하는 날 넣는다). 둘 이상이거나 게시일이 미래면 사이트 안내와 앱 안내가 달라진다. 판 선택 규칙을 고치면 사이트와 앱을 같이 고친다.

> **`versions.json` 이 깨지거나, 약관 · 처리방침 중 하나라도 시행 중인 판이 없으면 앱이 계정 연결을 멈춘다**(앱 `src/policy/manifest.ts` · `app/account/connect.tsx` — 어느 판에 동의했는지 모른 채 연결하지 않는다). 새 판만 미래 시행일로 넣고 기존 판을 지우면 안 된다. 날짜는 `YYYY-MM-DD` 문자열로 비교하므로 0 을 채운다(`2026-9-30` ✕).

고친 뒤 `node deploy/check-chagok.mjs` 로 검사한다(Actions 도 같은 검사를 돌린다 — `versions.json` 형식 · 판 파일 · `policy.js` 문법 · 페이지가 부르는 사이트 안 파일).

## 게시 때 채운 것

판 날짜는 앱 1.0 출시일(2026-11-03)로 맞췄다(`versions.json`, 약관 · 처리방침 1판 맨 위). 판 번호는 그대로라 앱 동의 기록에는 영향이 없다. 최종 문안은 법률 검토를 받는다.

사업장 주소(2026-10-29 사업자등록증 사업장소재지 그대로)와 전화번호(050-6994-4416 · 2026-10-29 은주)는 약관 끝 · 지원 페이지 운영자 줄에 넣었다(전자상거래법 10조 · 13조 표시 · 랜딩은 짧게 — 푸터의 「고객 지원」 링크로 이어진다). 영어판 랜딩 하단도 한국어와 같은 항목(운영자, 대표, 사업자등록번호, 메일)만 둔다.

통신판매업 신고번호는 **면제 조건이 맞는 동안은 칸을 두지 않는다** — 직전년도 거래 50회 미만이거나 간이과세자면 신고 면제다(공정위 「통신판매업 신고 면제 기준에 대한 고시」 2조 · 앱 레포 `docs/LEGAL-REVIEW.md`). 지금은 면제 기간이라 신고하지 않았다(2026-10-28 은주). **조건이 바뀌면 신고한 뒤 번호를 넣는다** — 법률 점검(`docs/LEGAL-REVIEW.md` 2절)에서 조건이 아직 맞는지 본다.

## 게시

athena.novum-lab.com 과 같은 길이다. **`main` 에 합치는 순간 운영 반영**이다.

- 레포 공용 배포다(2026-10-29 은주 · minsoon 합의 — 서비스 폴더 단위). `deploy/sites.txt` 에 `chagok /var/www/chagok-site` 가 있다
- `main` 에 push(머지)되면 `.github/workflows/deploy.yml` 이 검사(`deploy/check-*.mjs` 전부) 뒤 서버에 SSH → 서버 고정 명령(`deploy/remote.sh` 복사본)이 GitHub `main` 을 받아 그 커밋의 `deploy/site.sh --all` 을 돌린다. 마지막 배포 뒤로 `chagok/` 나 `deploy/site.sh` · `deploy/sites.txt` 가 바뀌었으면 `chagok/` 를 `/var/www/chagok-site` 에 맞춘다(rsync `--delete` · 기록 서버 레포 `.git/deploy-chagok.log` · 마지막 배포 커밋 `.git/deploy-chagok.last`). 다른 서비스가 실패해도 chagok 은 따로 반영된다
- 손으로 다시 맞출 때(서버): `sh deploy/site.sh chagok main`
- 서버 레포 안에서 `main` 이 움직여도 hook(`deploy/hooks/reference-transaction`)이 같은 실행기(`site.sh --all`)를 돈다
- Caddy 블록 `chagok.novum-lab.com` 이 그 폴더를 낸다. 서버 · Caddy 는 서버 창 일이다

2026-11-03 앱 1.0 출시로 공식 게시했다. 모든 경로를 검색에 연다. 출시 전에는 서버 Caddy 블록이 `/` 를 뺀 모든 경로에 `X-Robots-Tag: noindex` 헤더를 붙였다(`@noindex` · 레포에는 없다). 이 규칙은 2026-11-04 서버 Caddyfile 에서 지웠다(백업 `/etc/caddy/Caddyfile.bak-chagok-noindex-20261104`).
검색용 파일: `chagok/robots.txt`(모두 허용, sitemap 주소), `chagok/sitemap.xml`(랜딩, 지원, 약관, 처리방침의 한국어와 영어, 계정 삭제). 각 페이지 `<head>` 에 canonical 주소를 두고, 랜딩에는 iPhone Safari 앱 배너(`apple-itunes-app`, 앱 id 6824725721)를 둔다. 페이지를 더하거나 주소를 바꾸면 sitemap 도 고친다.

`chagok/app-ads.txt` 는 AdMob 광고 판매자 확인용 한 줄이다(2026-10-29 출시 전에 미리 · `https://chagok.novum-lab.com/app-ads.txt`). 게시자 ID `pub-3557389923784580` 은 앱 `app.json` 의 iOS AdMob 앱 ID 앞부분이다(Android 쪽 `3940256099942544` 는 Google 테스트 ID 라 아니다). 앱 ID 나 AdMob 계정이 바뀌면 이 줄도 바꾼다. 검색 차단(noindex 헤더)과 상관없이 광고 크롤러가 읽는다.
## 개발 사이트 (2026-11-06)

`https://chagok-dev.novum-lab.com`은 개발 앱(`com.novumlab.chagok.dev`)과 개발 서버(Supabase chagok-dev)용이다. main 머지로 올라가지 않고, 손으로 올린다.

```sh
CHAGOK_DEPLOY_HOST=<서버 주소> sh deploy/chagok-dev.sh <chagok-app 저장소 경로>
```

- 지금 체크아웃의 `chagok/`를 올린다. 어느 브랜치든 공개 전에 미리 볼 수 있다.
- 초대 페이지는 개발 서버를 읽고, [차곡차곡에서 열기]는 개발 앱(`chagok-dev://`)을 연다. 검색엔진은 막는다.
- 개발 앱은 `.env.local`의 `EXPO_PUBLIC_INVITE_BASE`로 이 주소의 초대 링크를 만들고, 이 주소의 앱 링크만 받는다(앱 저장소 `app.config.js`).
- 서버: `/var/www/chagok-site-dev`(chagok 계정), Caddy 블록 `chagok-dev.novum-lab.com`(백업 `/etc/caddy/Caddyfile.bak-20261106-chagok-dev`).

## 약관과 처리방침 2판 게시 (앱 1.1.0)

(2판은 2026-11-07 게시로 끝났다. 아래 명령의 날짜 스크립트는 2026-11에 약관 3판과 처리방침 4판용으로 바뀌었다. 아래 「일본어 약관」 절을 본다.)

PR #64 하나에 2판(한국어, 영어), 해외 조항, 언어 자동 전환(`assets/policy.js`, `versions.json`의 `languages`), 초대 페이지 영어판, 개발 사이트 배포 스크립트가 모두 들어 있다. 머지하면 운영에 바로 반영된다.

**게시 순서 (앱 1.1.0 심사가 끝난 날)**

```sh
node deploy/set-chagok-policy-date.mjs <심사 끝난 날 YYYY-MM-DD>
node deploy/check-chagok.mjs
git commit -am "chagok: post policy v2 on <날짜>"
git push   # 그다음 PR #64를 main에 합친다
```

- 날짜는 게시일과 시행일이 같다(1.0 이용자가 사실상 없어 미리 알릴 대상이 없다, 2026-11-06 결정).
- 날짜를 바꾸지 않고 합치면 PR에 적힌 날짜(지금 2026-11-06)로 게시된다.
- 시행일을 미래 날짜로 두고 합치면 그날까지 1판이 보이고 「바뀌어요」 안내가 붙는다.

## 일본어 약관, 처리방침, 特定商取引法に基づく表記 (앱 1.2.0, 2026-11 초안)

- 경로: 일본어 이용약관 `/ja/terms/`(본문 `ja/terms/v3/`), 처리방침 `/ja/privacy/`(본문 `ja/privacy/v4/`), 표기 `/ja/tokushoho/`(판 없이 한 장). 랜딩 `/ja/`와 `assets/lang.js`는 랜딩 담당이 따로 한다.
- 판: 약관 3판(제15조 일본 이용자 조항)과 처리방침 4판(19절 일본 이용자)을 한국어, 영어, 일본어로 함께 낸다. `versions.json`의 `languages`에 `ja`가 있다. 일본어판도 번역이고 한국어판이 우선한다(영어판과 같은 문장).
- 날짜: 약관 3판과 처리방침 4판은 **2026-11-18 게시, 2026-11-25 시행**이다(2026-11-18 사용자 결정). 약관 3조와 처리방침 17절의 「시행 7일 전부터 알림」에 맞춘 날짜다. 처리방침 3판(2026-11-19 시행)이 아직 시행 전이라 하루 동안 예정 판이 둘이며, 웹 배너는 가장 가까운 예정 판(3판)부터 보여 준다. 일본어 페이지는 시행 중인 판에 일본어가 없으면 영어로 보내므로 2026-11-25 전에는 영어가 보인다. 일본 판매는 2026-11-25 이후에 켠다.
- 처리방침 4판 같은 날 고침(2026-11-18, 사용자 결정, 「게시한 판은 고치지 않는다」의 예외): 시행 전이고 게시한 날이라 새 판 대신 4판을 고쳤다. 19.3에서 Google(Gmail)을 데이터 처리 계약 표에서 빼고 본인 동의로 제공한다고 바꿈(무료 Gmail에는 DPA가 없다, 일본 개인정보보호위원회 Q&A A7-53, A12-3, 외국 제3자 제공 지침 4-1). 동의 전 알림은 법 28조 2항, 시행규칙 17조 2항. 8절 문의 메일 표와 5절 14항에서 신고 알림 메일의 개인정보를 뺐다. **앱 쪽 할 일: 신고 알림 메일(chagok-app `supabase/functions/report-notify`)에서 이름, 계정 식별자, 사유를 빼는 변경을 2026-11-25 시행 전에 운영에 올린다.** 다음 판을 낼 때 이 결정을 다시 쓰지 않는다
- 언어 고르기(`assets/policy.js`): `?lang=ko|en|ja` → 기억한 값(`chagok-policy-lang`) → 브라우저 첫 언어(ko, ja, 나머지 en). 시행 중인 판에 일본어판이 없으면 영어판으로 보낸다. 언어 바꾸기 링크는 시행 중인 판에 있는 다른 언어를 모두 보인다. `lang.js`가 같은 저장 이름을 쓰므로, 랜딩이 `ja`를 고르게 되면 두 파일의 규칙을 같이 맞춘다.
- 일본어 문서(약관, 처리방침, 표기, 지원 페이지)에는 사업장 주소와 전화번호를 쓰지 않는다. 사업장 주소가 자택이라 새로 공개하는 곳에는 넣지 않는다. 표기와 처리방침 13절, 19.1은 「청구하면 지체 없이 메일로 알린다」로 둔다(특정상거래법 11조 단서와 시행규칙 25조 2항, 개인정보보호법 32조 1항 괄호). 청구가 오면 지체 없이 답한다. 한국어판과 영어판에는 한국 법 표시 때문에 주소와 전화가 그대로 있다.
- 일본어 문의 메일 링크는 앱 일본어 틀(`contact.subjectQuestion`, `contact.bodyQuestion`)과 같다. 앱 틀을 바꾸면 일본어 세 곳(약관 최신 판, 처리방침 최신 판 13절, 표기)도 바꾼다(2026-12-03부터 약관 4판, 처리방침 5판).
- 표기의 가격은 금액을 적지 않고 「구매 화면과 App Store에 표시하는 가격(소비세 포함)」으로 둔다. 동작 환경(iOS 16.4 이상)은 앱 최소 버전이 바뀌면 고친다.
- 근거와 남은 위험은 앱 저장소 `docs/LEGAL-REVIEW.md`에 옮긴다.

## 랜딩 캡처 (앱 1.1.0)

- 판 화면 두 장 `assets/img/shot-tally.jpg`(적립판, 자기 전 책 10쪽 15칸 중 11칸)와 `shot-mood.jpg`, 함께 목표 두 장 `shot-together-each.jpg`, `shot-together-one.jpg`는 앱 저장소 `docs/design/proposals-2026-10/store-shots/raw8/`(1320×2868)을 너비 540으로 줄인 것이다. 영어판은 같은 폴더의 `raw8-en/`에서 만든다(`assets/img/en/`).
- 2단계 톡 붙는 칸(`.tap-cell`)은 원본의 12번째 칸(855~1148 × 1623~1844)이고, 붙는 그림 `tap-book.png`는 11번째 칸 안쪽을 자른 것이다. 휴대폰 화면의 판 자르기(`--ar`, `--mt`)는 판 테두리 둘레 여백 20px(540 기준) 그대로다. 캡처를 바꾸면 이 값들을 다시 잰다.
- 함께 목표 캡처는 상태 막대와 아래 빈 바탕을 잘라(`.phone.crop`, 휴대폰은 `--ar:540/690`) 판이 있는 부분만 보인다.
- 영어판 홈(`en/shot-home.jpg`)은 「Read 10 pages」가 66%라 판(73%)과 한 칸 어긋난다. 스토어 사진을 다시 찍으면 같이 바꾼다. 한국어 `shot-home.jpg`도 같다.

## 약관 4판, 처리방침 5판 (2026-12-03 게시, 2026-12-10 시행)

- 앱 1.4.0 「함께 목표 기록 나누기」: 함께 목표에 1.4.0으로 새로 남긴 기록(메모와 사진)이 함께하는 사람에게 보이고, 기록 신고와 운영자의 가리기, 메모 금칙어, 일본 App Store 계정은 끔. 앱 설계는 앱 저장소 `docs/superpowers/specs/2026-12-02-together-records-sharing-design.md`.
- 시행은 게시 7일 뒤다. 이전 판이 「메모와 사진은 보이지 않습니다」라고 적었지만, 업데이트 전 기록은 그대로이고 보이는 사람이 이용자가 고른 사람뿐이라 이용자에게 불리한 변경으로 보지 않았다(2026-12-03 사용자 결정. 처음 초안은 30일).
- 한국어, 영어, 일본어를 함께 낸다. 영어와 일본어는 Claude 번역이고 원어민 검수 전이다.
