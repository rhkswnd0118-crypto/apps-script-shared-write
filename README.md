# 짜치는 시트 업데이트, 5분이면 끝

> 🤖 **메타 노트**: 이 레포(README·코드 일반화·GitHub 푸시까지)는 [Claude Code](https://claude.com/claude-code)가 작성하고 올렸습니다. 한국 기업의 비개발자 사용자가 방향성·스코프·판단을 맡았습니다.

> Apps Script `doPost`를 **소유자 권한**으로 실행시켜, 보호된 Google Sheet에 외부 시스템(Python, Node.js, IoT, 웹훅)에서 데이터를 쓰는 미니멀 패턴.
>
> 동료한테 편집권한 주지 마세요. Service account도 OAuth도 필요 없습니다. 5분이면 끝납니다.

[English version](#english) ↓

---

## 짜증나는 상황 (공감되시죠?)

- Google Sheet를 만들었다. 팀원들이 **읽기만** 했으면 좋겠다.
- 그런데 외부 시스템(파이썬 스크립트, IoT 장치, 웹훅, SMS 포워더)에서는 **써야** 한다.
- 슬랙으로 **"이 시트 좀 업데이트해줘"** 핑 주 단위로 쌓인다.
- 누군가에게 편집 권한 주면 → 다음 주에 데이터 다 날아간 채 발견된다.

기존 해결책들이 다 별로인 이유:

| 해결책 | 안 되는 이유 |
|---|---|
| 링크 있으면 누구나 편집 | 누구든 시트 통째로 날릴 수 있음 |
| Google Service Account 발급 | OAuth·키 관리·JSON 파일 — 비개발자가 다루기 부담 |
| 클라이언트마다 `gspread` | OAuth 부담 × N 명 |
| 기본 Apps Script `doPost` | **호출자** 권한으로 실행 → 결국 호출자에게 편집권한 필요 |

## 해결: **소유자 권한**으로 실행되는 `doPost`

Apps Script Web App을 **호출자가 누구든 소유자 권한으로 실행**되도록 배포합니다.

```
[클라이언트 (인증X)] ─ HTTPS ─→ [Apps Script Web App] ─ 소유자 권한 ─→ [보호된 Sheet]
                                 "Execute as: Me"
                                 "Who has access: Anyone"
```

결과:
- 시트는 다른 모두에게 **읽기 전용/보호** 상태 유지
- HTTP만 칠 수 있으면 누구든(API 키 없이) Web App URL로 POST 가능
- Web App이 **본인 권한으로** 시트에 씀
- Web App이 무엇을 받을지(검증, 토큰, rate limit)는 직접 정함

## 5분 만에 적용

1. 새 Google Sheet → 메뉴 `확장 → Apps Script`
2. [`apps-script/Code.gs`](apps-script/Code.gs) 코드 붙여넣기
3. 우상단 **Deploy → New deployment → Web app**
4. **Execute as: Me / Who has access: Anyone** ← 핵심
5. 발급된 Web App URL 복사
6. [`examples/curl_example.sh`](examples/curl_example.sh) 또는 [`examples/python_client.py`](examples/python_client.py)로 테스트
7. 시트에 보호 설정 (`데이터 → 시트와 범위 보호`) → 본인만 편집 가능

이제 동료들에게는 시트를 **공유(읽기)**만 주고, Web App URL은 외부 시스템 .env에만 넣어두면 됩니다.

## 실제 사용 사례

- **SMS 인증번호 → 팀 공유 시트**: 내 폰으로 받은 OTP를 자동 포워더로 팀 공유 시트에 기록 (편집권한 X)
- **IoT 센서 → 보호된 로그**: 매장 온도·습도 센서가 매시간 시트에 쓰고, 운영팀은 읽기만
- **CI/CD → 릴리즈 트래커**: 빌드 서버가 배포 결과를 시트에 자동 기록
- **Google Forms로 안 되는 폼 → 시트**: 폼 응답에 검증·변환 로직 넣고 보호된 시트로 저장
- **스크래퍼 → 분석가 시트**: 파이썬 스크래퍼가 결과 푸시, 분석가는 읽기만

## 보안 주의

- Web App URL은 **API 키 동급**입니다. **GitHub에 절대 커밋 금지**.
- 더 강한 보안이 필요하면 [`apps-script/Code.gs`](apps-script/Code.gs)의 `verifyToken` 예시처럼 **공유 시크릿 토큰** 검증 추가.
- 비밀은 `PropertiesService.getScriptProperties()`에 저장 — 시트 뷰어에게 안 보임.
- 일 20,000회 호출 제한 (개인 계정 기준). 그 이상 트래픽이라면 Sheets API + service account가 더 적합.
- URL 누출 시 Apps Script에서 새 배포 → 기존 URL 무효화.

## FAQ

**Q. Google Forms로 안 되나요?**
폼은 기존 행에 못 쓰고, 저장 전 로직을 못 끼워넣고, 응답 시트 구조가 빡빡합니다.

**Q. Sheets API를 직접 쓰면 안 되나요?**
클라이언트마다 OAuth 셋업·JSON 키 관리해야 하고, 결국 그 클라이언트가 **스프레드시트 자체에 편집권한**이 있어야 합니다. 본 패턴은 클라이언트는 **0 권한**, Web App만 권한을 가집니다.

**Q. URL이 알려지면 어떡하나요?**
`Code.gs`의 토큰 검증을 켜세요. 토큰 없으면 Web App이 거부합니다.

**Q. 읽기도 가능한가요?**
네. `doGet`을 추가하고 시트 데이터를 JSON으로 반환하면 됩니다. 같은 "소유자 권한" 이점.

---

## English

### Problem

- A Google Sheet that **multiple team members read** but only **a few external systems should write to**.
- Naive solutions fail: editor-link is unsafe, service accounts are overhead-heavy, default `doPost` runs as the caller (still needs caller permission).

### Solution

Deploy an Apps Script Web App with **"Execute as: Me"**. Anyone with the URL can POST data, but writes happen with the owner's permission, so the sheet stays protected for everyone else.

### 5-minute setup

1. Sheet → Extensions → Apps Script
2. Paste [`apps-script/Code.gs`](apps-script/Code.gs)
3. Deploy → New deployment → Web app → Execute as: **Me** / Who has access: **Anyone**
4. Test with [`examples/curl_example.sh`](examples/curl_example.sh) or [`examples/python_client.py`](examples/python_client.py)
5. Protect the sheet (Data → Protect sheets and ranges)

### Use cases

- SMS forwarder → shared sheet
- IoT sensor logging
- CI/CD release tracker
- Form submissions with custom validation
- Scraper output → analyst-readable sheet

### Security

- Web App URL is **secret-by-obscurity** — treat it like an API key.
- For real use, enable the `verifyToken` shared-secret check in `Code.gs`.
- Use `PropertiesService.getScriptProperties()` for secrets.
- Quota: ~20,000 URL fetches/day on consumer accounts.
- If the URL leaks: redeploy in Apps Script (URL changes), revoke the old one.

---

## Repo layout

```
.
├── apps-script/
│   └── Code.gs              # Web App 코드 (토큰 검증 포함)
├── examples/
│   ├── python_client.py     # Python POST 예시 (urllib만, 의존성 0)
│   └── curl_example.sh      # curl 한 줄 예시
└── README.md
```

## License

MIT — see [LICENSE](LICENSE)

## Contributing

PR 환영합니다. 특히:
- 다른 클라이언트 언어 예시 (Go, Rust, Ruby)
- 더 좋은 검증 패턴
- 실제 사용 사례 글
