# Lookatrium — 배포용 통합 사이트

랜딩페이지와 인터랙티브 데모를 한 폴더로 묶은 **정적 사이트**입니다. 빌드 과정이 없고, 이 폴더를 그대로 Vercel(또는 어떤 정적 호스팅)에 올리면 됩니다.

```
deploy/
├── index.html                     랜딩 (기존 landing/index.html 기반)
├── demo/
│   ├── index.html                 인터랙티브 스튜디오 데모
│   └── assets/                    데모 이미지 24장 (webp 표시용 + png 다운로드용)
├── assets/
│   ├── request-renders.css        "3 free renders" 신청 폼 공용 스타일
│   └── request-renders.js         폼 동작 + 엔드포인트 설정 (여기만 고치면 됨)
├── vercel.json                    cleanUrls·캐시·보안 헤더
└── README.md
```

## 페이지와 라우팅

| 경로 | 내용 |
|---|---|
| `/` | 랜딩. Hero 기본 CTA와 내비게이션의 **Try demo** 가 `/demo/` 로 바로 이동 |
| `/demo` (=`/demo/`) | 스튜디오 데모. 제품 선택 → 스타일 → 생성 → 비교·다운로드 |

`vercel.json`에 `cleanUrls: true`, `trailingSlash: false` 를 두었습니다. `/demo/index.html`로 들어와도 `/demo` 로 308 리다이렉트됩니다. 루트(`/`)는 `index.html`, `/demo`는 `demo/index.html`(디렉터리 인덱스)로 서빙됩니다. 만약 호스팅이 `/demo`를 디렉터리 인덱스로 못 찾으면 `trailingSlash`를 `true`로 바꾸면 `/demo/`로 바로 서빙됩니다(랜딩 링크는 `/demo/` 기준).

## "실물 퀄리티 선검증" 폼 (Send 1 product photo → get 3 free custom renders)

세 곳에 붙어 있고, 모두 같은 스크립트·같은 규칙으로 동작합니다.

1. **랜딩 모달** — 3번째 탭 `3 free renders`. 히어로의 "Free quality check … Send a photo" 링크로도 바로 열립니다.
2. **데모 상단 배너** — `Send a photo` 버튼이 폼 모달을 엽니다.
3. **데모 결과 영역** — 결과가 나오면 스테이지 아래에 폼 카드가 나타납니다. `3 free renders of this look` 버튼(다운로드 옆)으로도 열립니다.

입력 항목은 **이메일(필수) + 상품 사진 링크 + 상품 설명(둘 중 하나는 필수)** 입니다. 업로드 없이 링크만 받는 구조라 서버 스토리지가 필요 없습니다.

### 지금 동작 방식 (mailto 폴백)

백엔드가 아직 없으므로 **방문자의 메일 앱을 열어 요청 내용을 미리 채워 주고, 방문자가 직접 전송**합니다. 받는 주소는 `a01029714948@gmail.com` 입니다. 폼 안내 문구에도 이 사실이 그대로 적혀 있어, 사이트가 데이터를 저장하는 것처럼 보이지 않습니다.

### Formspree로 바꾸는 방법 (한 줄)

`assets/request-renders.js` 맨 위:

```js
var CONFIG = {
  formEndpoint: '',                          // ← 여기에 'https://formspree.io/f/xxxxxxxx'
  fallbackEmail: 'a01029714948@gmail.com',
  ...
};
```

`formEndpoint`를 채우면 그 순간부터 mailto 대신 JSON POST로 전송하고, 실패하면 방문자에게 이메일 주소를 안내합니다. HTML은 손대지 않아도 됩니다.

## 로컬 확인

```bash
cd work/saas/deploy
python3 -m http.server 8000
# http://localhost:8000/        → 랜딩
# http://localhost:8000/demo/   → 데모
```

`file://`로 열어도 화면은 뜨지만, 루트 기준 경로(`/demo/`)와 데모 다운로드(canvas)가 브라우저 정책에 막히므로 **http로 확인**하세요.

## 배포 (아직 하지 않음)

```bash
cd work/saas/deploy
npx vercel deploy --prod      # 또는 Vercel 대시보드에서 이 폴더를 프로젝트 루트로 지정
```

빌드 명령·출력 폴더 설정은 비워 두면 됩니다(정적 파일 그대로 배포).

## 배포 전 체크리스트

- [ ] 폼을 Formspree 등으로 연결할지 결정 (`formEndpoint`)
- [ ] 받는 메일 주소가 `a01029714948@gmail.com` 으로 맞는지
- [ ] 도메인 연결 후 랜딩 OG 이미지(`og:image`) 추가 — 현재 메타태그에 이미지 없음
- [ ] 데모 상단 "Prototype demo" 고지 문구 유지 (미리 생성된 이미지임을 숨기지 않음)

## 검증 결과

`work/saas/deploy/`에서 `python3 -m http.server` 를 띄우고 Playwright(Chromium headless)로 확인했습니다. **57개 항목 전부 통과** (`work/saas/_deploy_check.py`).

- `/`, `/demo/`, 공용 CSS·JS, 데모 이미지 모두 200
- 깨진 이미지 0 (랜딩 7장 인라인, 데모 11장), 콘솔 에러 0, 실패 요청 0 — 데스크톱 1440×900 / 모바일 390×844
- 랜딩: 내비 `Try demo`·힌어 CTA 모두 `/demo/` 로 이동, 모달 3탭 전환, 폼 검증(이메일·링크/설명)·성공 상태·되돌리기 동작
- 데모: 상단 배너 → 폼 모달, 결과 카드(결과 없을 땐 숨김), 스테이지 버튼 프리필, 결과 카드 폼 전송 성공
- Formspree 전환 경로: 엔드포인트를 넣으면 JSON POST로 전송되고 성공 문구가 바뀌는 것까지 확인
- 모바일: 가로 스크롤 0(줌아웃 없음), 배너 한 줄, 모달 정상

스크린샷: `work/saas/preview-deploy/`

## 이 폴더를 다시 만드는 방법 (소스 수정 후)

```bash
python3 work/saas/_deploy_build.py     # landing/ + demo/ + deploy_src/ → deploy/
python3 work/saas/_deploy_check.py     # Playwright 검증 (LD_LIBRARY_PATH 필요)
```

원본 `landing/`, `demo/` 는 건드리지 않고, 공용 폼 자산의 원본은 `work/saas/deploy_src/` 에 있습니다. `deploy/` 폴더는 항상 위 스크립트로 통째로 다시 생성되므로 직접 고치면 다음번 빌드에서 덮어쓰입니다.
