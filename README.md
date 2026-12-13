# GapFuzz

> 퍼저가 확인할 수 있는 코드 범위를 넓힙니다

정보보호프로젝트2 (2026년 가을) 팀 프로젝트 · 정태영, 김지윤, 허원제, 이지현

[프로젝트 구조](#프로젝트-구조) · [작동 방식](#작동-방식) · [빠른 시작](#빠른-시작) · [결과](#결과) · [참고 논문](#참고-논문)

---

## 프로젝트 구조

주요 디렉터리와 파일은 다음과 같습니다.

```text
Gapfuzz/
├── gapfuzz/                  핵심 분석·수정·검증 패키지
│   ├── __main__.py           CLI 진입점 (python3 -m gapfuzz)
│   ├── ast_index.py          clang AST에서 함수·호출·조건식 추출
│   ├── analyze.py            커버리지 기반 API·분기 분석
│   ├── causes.py             막힌 분기의 원인을 하네스까지 추적
│   ├── llmfix.py             Claude API로 기존 하네스 수정·검사
│   ├── llmops.py             미호출 API의 호출 추가·검사
│   ├── verify.py             하네스 수정 후 분기 개방 검증
│   ├── triage.py             크래시 원인 귀속
│   └── report.py             HTML·Markdown 분석 리포트 생성
├── harnesses/                라이브러리별 기준·수정·API 확장 하네스
├── targets/                  라이브러리 저장소·고정 커밋·빌드·하네스 설정 (JSON)
├── dicts/                    XML·JSON·YAML 퍼징 딕셔너리
├── scripts/                  빌드·퍼징·분석 및 평가 실행기
│   ├── tgt.py                라이브러리별 빌드·퍼징·커버리지 수집·분석
│   ├── exp.py                소스 받기·환경 점검·장시간 실험·결과 집계
│   └── export_site.py        분석·실험 결과를 사이트 데이터로 변환
├── tests/                    핵심 기능과 크래시 귀속 테스트·시험 자료
├── docs/                     상세 문서와 이미지
│   └── DETAILS.md            전체 사용법·설계·세부 결과
├── site/                     분석 결과 웹 뷰어와 정적 페이지 빌드
├── evaluation/               연구 평가와 재현 자료
│   ├── README.md             평가 절차와 재현 방법
│   ├── experiments/          장시간 실험의 제안·대조군 설정
│   ├── results/              회차별 결과 JSON과 종합 보고서
│   ├── artifacts/            검증·통계·LLM 수정 diff와 실행 기록
│   ├── labeling/             독립 라벨링 안내·항목·기록표
│   └── presentation/         발표 원본·생성 스크립트·발표 자료
├── .github/workflows/        GitHub Pages 배포 워크플로
├── Dockerfile                실험 환경 (Ubuntu 24.04 + clang 18.1.3)
└── README.md                 프로젝트 소개와 빠른 시작
```

라이브러리 소스(`third_party/`)와 실행 중 생성되는 빌드·퍼징·분석 산출물(`out/`)은 Git에 포함하지 않습니다. 라이브러리 소스는 `python3 scripts/exp.py fetch <라이브러리 이름>`으로 `targets/`에 지정된 고정 커밋을 받습니다. 공유할 평가 결과와 검증 기록은 `evaluation/`에 보관합니다.

### 아키텍처

GapFuzz는 **정적 분석의 호출 관계**와 **퍼징의 실행 커버리지**를 결합해 하네스의 사각지대를 찾습니다. 진단 결과를 바탕으로 하네스를 개선하고, 다시 실행해 효과를 검증합니다.

**① 분석·진단**

대상 설정(`targets/`)에 따라 라이브러리 소스와 하네스를 분석합니다. 정적 분석은 호출 관계를 추출하고, 퍼징으로 모은 코퍼스를 다시 실행해 커버리지를 측정합니다.

```mermaid
flowchart LR
    SRC["소스·하네스"] --> AST["정적 분석"]
    SRC --> COV["퍼징·커버리지"]
    AST --> DIAG["원인 진단"]
    COV --> DIAG
```

**② 하네스 개선·검증**

Claude API에 기존 하네스 수정 또는 미호출 API 추가를 요청합니다. 생성된 후보를 빌드·퍼징·재분석하고, 오류나 미충족 항목은 재시도 한도 내에서 피드백합니다.

```mermaid
flowchart LR
    LLM["후보 생성"] --> CHECK["실행·검증"]
    CHECK -->|통과| CANDIDATE["채택 후보"]
    CHECK -.->|재시도| LLM
```

| 구성 요소 | 담당 모듈 | 역할 |
|---|---|---|
| 정적 분석 | `ast_index.py` | clang AST에서 함수·호출·조건식 추출 |
| 퍼징·커버리지 | `scripts/tgt.py` | 빌드·libFuzzer 실행, 코퍼스 재실행 후 llvm-cov로 커버리지 수집 |
| 원인 진단 | `analyze.py`, `causes.py` | API 실행 상태 분류, 막힌 분기에서 하네스의 줄·인자까지 원인 추적 |
| 하네스 개선 | `llmfix.py`, `llmops.py` | Claude API로 기존 하네스 수정 또는 미호출 API 호출 추가 |
| 실행·검증 | `verify.py`, `llmops.py`, `triage.py` | 분기 개방·API 실행 확인, 크래시 발생 시 원인 귀속 |
| 결과 출력 | `report.py`, `scripts/export_site.py` | 진단 리포트 생성, 분석·평가 결과를 웹 뷰어(`site/`)로 내보내기 |

검사 중 크래시가 발생한 후보는 채택하지 않습니다. 통과한 후보도 모든 목표를 충족한 것은 아닐 수 있으므로, 사용자가 결과를 검토·반영한 뒤 `scripts/exp.py`로 장시간 비교를 수행합니다. 평가 결과는 `evaluation/results/`에 저장합니다.

## 작동 방식

| 단계 | 도구 | 결과 |
|---:|---|---|
| 1. 진단 | `analyze` | 막힌 분기와 그 원인이 된 하네스의 줄·인자를 찾습니다. |
| 2. 수정 | `llmfix`, `llmops` | 진단 결과를 바탕으로 Claude가 하네스를 수정하거나, 호출하지 않던 공개 API를 추가합니다. |
| 3. 검증 | `verify`, `triage` | 수정한 하네스를 다시 퍼징해 분기가 열렸는지 확인하고, 크래시 원인을 하네스와 라이브러리 중 하나로 분류합니다. |
| 4. 비교 | `scripts/exp.py` | OSS-Fuzz 원본 하네스와 수정 하네스를 1시간 × 10회 및 24시간 조건으로 비교합니다. |

컴파일·퍼징·검증에 실패하면 실패 이유를 Claude에게 돌려주고 다시 수정하도록 합니다.

### 주요 기능

| 기능 | 명령 | 하는 일 |
|---|---|---|
| 진단 | `analyze` | 공개 API마다 한 번도 안 불렸는지, 일부 분기만 실행됐는지, 끝까지 실행됐는지 분류 |
| 원인 추적 | `analyze` | 한쪽으로만 간 조건이 읽는 값을 매개변수·필드·라이브러리 내부 호출로 거슬러 올라가 하네스의 호출 지점까지 연결하고, "하네스에서 고칠 곳"을 제안 |
| LLM 수정 | `llmfix` | 고칠 곳을 Claude API가 하네스 코드로 옮김. 제안 하나씩(`--fix 1`) 또는 여러 개를 한 하네스에(`--fix 1,3,4`). 도구가 컴파일 → 퍼징 → 검증 → 크래시 귀속으로 검사하고, 실패하면 이유를 돌려주고 다시 고치게 함 |
| API 추가 | `llmops` | 하네스가 한 번도 부르지 않는 공개 API에 우선순위를 매기고(새로 실행될 수 있는 코드 양), 상위 API의 호출을 Claude API가 하네스에 추가. 도구가 컴파일 → 퍼징 → 그 API가 실제로 실행됐나 → 원래 호출이 유지됐나 → 크래시 귀속으로 검사. 라이브러리별 규칙 없이 모든 대상에 사용 |
| 검증 | `verify` | 고친 하네스로 같은 조건의 퍼징을 반복해, 막혀 있던 분기가 열렸는지 셈. 일부러 안 고친 제안은 대조군 |
| 크래시 귀속 | `triage` | ASan 리포트의 해제·할당·접근 위치로 하네스 실수인지 라이브러리 결함인지 가려 잘못된 버그 보고를 막음 |
| 장시간 실험 | `scripts/exp.py` | OSS-Fuzz 하네스와 고친 하네스를 1시간 × 10회(통계 검정), 24시간(시간에 따른 곡선)으로 비교 |

원인 판정 가운데 앞의 네 가지가 "하네스에서 고칠 곳"이 됩니다.

| 판정 | 뜻 | 예 |
|---|---|---|
| 인자를 고정 | 기본값·상수·항상 같은 객체를 넘김 | `ShallowClone(&doc)` |
| 설정 API를 안 부름 | 값을 바꾸는 API를 호출하지 않음 | `SetBOM` 미호출 → `HasBOM()` 항상 거짓 |
| 값의 범위를 좁힘 | 몇 개 값 중에서만 고르거나 null을 넘긴 적이 없음 | 공백 모드 2가지만 → PEDANTIC 분기 |
| 공개 API를 직접 안 부름 | 라이브러리 내부에서만 한 가지 방식으로 불림 | zlib `inflate`의 `flush` |
| 할당 실패 처리 | 메모리 할당이 실패해야 열리는 분기 (하네스로 못 엶) | `if (!ptr) return NULL` |
| 라이브러리 내부 | 입력 내용·내부 상태로 정해짐 (딕셔너리·시드로 열어야 함) | 큰 문자 참조 값 |

## 빠른 시작

실험 수치는 **Ubuntu 24.04 + clang 18.1.3**에서 냈습니다. 같은 숫자를 보려면 Docker를 쓰세요(Windows는 WSL + Docker, 자세한 순서는 [평가·재현 문서](evaluation/README.md)).

```bash
git clone https://github.com/gapfuzz/Gapfuzz.git gapfuzz
cd gapfuzz
docker build -t gapfuzz .
docker run --rm -it --cap-add SYS_PTRACE -v "$PWD":/work gapfuzz bash
python3 scripts/exp.py doctor          # 환경 점검 (컨테이너 안)
```

라이브러리 하나를 받아 OSS-Fuzz 하네스를 2분 돌리고, 하네스에서 고칠 곳을 보기:

```bash
python3 scripts/exp.py fetch zlib
python3 scripts/tgt.py build zlib official
python3 scripts/tgt.py repeat zlib official --trials 1 --secs 120
# 결과: out/targets/zlib/official/r1/gap/gap_report.html ("하네스에서 고칠 곳")
```

고칠 곳을 Claude에게 맡기고 검사하기 (API 키는 환경 변수로만):

```bash
export ANTHROPIC_API_KEY=...
python3 -m gapfuzz llmfix zlib official --list            # 고칠 곳 목록
python3 -m gapfuzz llmfix zlib official --fix 1,3,4       # 여러 제안을 한 하네스에
python3 -m gapfuzz llmops zlib --list                     # 호출 안 함 API 우선순위 (API 키 필요 없음)
python3 -m gapfuzz llmops zlib --top 10                   # 상위 10개의 호출을 Claude가 추가 → harnesses/zlib/official_ops.cc
python3 -m gapfuzz llmops zlib --union --top 10           # 실험에 쓴 방식: 어느 OSS-Fuzz 하네스도 안 부르는 API로 새 하네스 → harnesses/zlib/gapfuzz_ops.cc
# 결과: out/llm/zlib/official_fix1_3_4/report.md, best.diff
```

새 라이브러리는 `targets/<이름>.json` 설정 파일 하나와 하네스(`harnesses/<이름>/official.*`)만 있으면 같은 명령으로 돌릴 수 있습니다. 전체 명령은 [docs/DETAILS.md](docs/DETAILS.md#사용법)를 보세요.

## 결과

10개 라이브러리의 기존 하네스에 GapFuzz를 적용했습니다.

> 실험은 expat까지 11개 라이브러리에서 했지만, expat은 집계에서 뺐습니다. expat의 1시간 × 10회 실험은 회차당 실행 수가 약 26만 회로, 다른 라이브러리(2천만~1억 8천만 회)보다 크게 적었습니다. 같은 하네스의 24시간 실험 1시간 시점 값과도 크게 달라(분기 27.9% vs 42.5%) 정상 실행으로 보기 어려웠습니다. expat 결과는 [`evaluation/results/expat/`](evaluation/results/expat/)에 그대로 남겨 두었습니다.

| 항목 | 최종 결과 |
|---|---|
| 분기 커버리지 | 10개 라이브러리 모두 상승했으며, 상승폭의 중앙값은 **+19.7%p**였습니다. 라이브러리별 상승폭은 +3.0~+45.9%p였습니다. |
| 미호출 API | 호출되지 않는 공개 API의 비율이 **76%에서 58%**로 줄었습니다. 10개 라이브러리 모두 감소했습니다. |
| 개선 효과 | 기존 하네스 수정으로 **+2.5%p**, 미호출 API를 실행하는 새 하네스 추가로 **+12.2%p** 상승했습니다. |
| 장시간 비교 | 9개 비교 대상에서 GapFuzz 적용 후 1시간 분기 커버리지가 기존 하네스의 24시간 결과보다 높았습니다. zlib는 1시간 72.3%, 24시간 80.4%를 기록했습니다. |
| 실행 안정성 | 중단 없이 완료한 라이브러리는 **6/10**이었습니다. jsoncpp는 GapFuzz 하네스의 timeout(10/10회), cJSON은 GapFuzz 하네스에서 라이브러리 코드의 정의되지 않은 동작(NaN을 int로 변환, 1/10회), libucl은 기존 하네스와 고친 하네스의 메모리 누수(기존 하네스 4/10회), pugixml은 기존 하네스의 timeout(1/10회)으로 중단됐습니다. 중단 원인은 자동 분류(`triage`) 결과이며, 사람이 직접 원인을 분석하지는 않았습니다. |

미리 정한 기준 중 미호출 API 감소와 분기 커버리지 상승은 각각 **10/10**, 중단 없는 실행은 **6/10**을 충족했습니다. 세부 수치와 재현 자료는 [상세 문서](docs/DETAILS.md), [평가 절차](evaluation/README.md), [`evaluation/results/`](evaluation/results/)에서 확인할 수 있습니다.

## 라이선스와 출처

`harnesses/*/official*`는 OSS-Fuzz와 각 라이브러리 저장소에 있는 퍼징 하네스를 가져온 것이며, 각 원본의 라이선스를 따릅니다. `*_llm*`, `*_ops*`, `gapfuzz_ops*` 하네스는 이 하네스들을 바탕으로 GapFuzz와 Claude API로 만든 것입니다. 라이브러리 소스는 저장소에 포함하지 않습니다.

## 참고 논문

1. George Klees, Andrew Ruef, Benji Cooper, Shiyi Wei, Michael Hicks, **[Evaluating Fuzz Testing](https://dblp.org/rec/conf/ccs/KleesRCW018.html)**, CCS 2018, pp. 2123–2138.
2. Wentao Gao, Van-Thuan Pham, Dongge Liu, Oliver Chang, Toby Murray, Benjamin I. P. Rubinstein, **[Beyond the Coverage Plateau: A Comprehensive Study of Fuzz Blockers (Registered Report)](https://thuanpv.github.io/publications/Fuzzing23_FuzzBlockers.pdf)**, FUZZING 2023.
3. Marcel Böhme, Brandon Falk, **[Fuzzing: On the Exponential Cost of Vulnerability Discovery](https://doi.org/10.1145/3368089.3409729)**, ESEC/FSE 2020, pp. 713–724.
