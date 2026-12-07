# GapFuzz

> 퍼저가 확인할 수 있는 코드 범위를 넓힙니다

정보보호프로젝트2 (2026년 가을) 팀 프로젝트 · 정태영, 김지윤, 허원제, 이지현

[프로젝트 구조](#프로젝트-구조) · [작동 방식](#작동-방식) · [빠른 시작](#빠른-시작) · [결과](#결과) · [참고 논문](#참고-논문)

---

## 프로젝트 구조

```
gapfuzz/          핵심 분석·수정·검증 코드
harnesses/        라이브러리별 기준·수정 하네스
targets/          라이브러리 소스와 빌드 설정
scripts/          빌드·퍼징·분석 및 평가 실행기
tests/            핵심 기능과 실제 크래시 테스트
docs/             상세 사용법과 설계 문서
site/             분석 결과 웹 뷰어
evaluation/       연구 평가와 재현 자료
  experiments/    장시간 실험의 제안·대조군 설정
  results/        1시간·24시간 실험의 정규화된 결과
  artifacts/      검증·통계·LLM 수정 기록
  labeling/       독립 라벨링 자료
  presentation/   발표 자료
```

라이브러리 소스(`third_party/`)와 퍼징 산출물(`out/`)은 저장소에 없습니다. `scripts/exp.py fetch`가 고정 커밋으로 받습니다.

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
# 결과: out/llm/zlib/official_fix1_3_4/report.md, best.diff
```

새 라이브러리는 `targets/<이름>.json` 설정 파일 하나와 하네스(`harnesses/<이름>/official.*`)만 있으면 같은 명령으로 돌릴 수 있습니다. 전체 명령은 [docs/DETAILS.md](docs/DETAILS.md#사용법)를 보세요.

## 결과

10개 라이브러리의 기존 하네스에 GapFuzz를 적용했습니다.

| 항목 | 최종 결과 |
|---|---|
| 분기 커버리지 | 10개 라이브러리 모두 상승했으며, 상승폭의 중앙값은 **+19.7%p**였습니다. 라이브러리별 상승폭은 +3.0~+45.9%p였습니다. |
| 미호출 API | 호출되지 않는 공개 API의 비율이 **76%에서 58%**로 줄었습니다. 10개 라이브러리 모두 감소했습니다. |
| 개선 효과 | 기존 하네스 수정으로 **+2.5%p**, 미호출 API를 실행하는 새 하네스 추가로 **+12.2%p** 상승했습니다. |
| 장시간 비교 | 9개 비교 대상에서 GapFuzz 적용 후 1시간 분기 커버리지가 기존 하네스의 24시간 결과보다 높았습니다. zlib는 1시간 72.3%, 24시간 80.4%를 기록했습니다. |
| 실행 안정성 | 중단 없이 완료한 라이브러리는 **6/10**이었습니다. jsoncpp·cJSON은 timeout, libucl은 메모리 누수, pugixml은 기존 하네스의 timeout이 발생했습니다. |

미리 정한 기준 중 미호출 API 감소와 분기 커버리지 상승은 각각 **10/10**, 중단 없는 실행은 **6/10**을 충족했습니다. 세부 수치와 재현 자료는 [상세 문서](docs/DETAILS.md), [평가 절차](evaluation/README.md), [`evaluation/results/`](evaluation/results/)에서 확인할 수 있습니다.

## 참고 논문

1. George Klees, Andrew Ruef, Benji Cooper, Shiyi Wei, Michael Hicks, **[Evaluating Fuzz Testing](https://dblp.org/rec/conf/ccs/KleesRCW018.html)**, CCS 2018, pp. 2123–2138.
2. Wentao Gao, Van-Thuan Pham, Dongge Liu, Oliver Chang, Toby Murray, Benjamin I. P. Rubinstein, **[Beyond the Coverage Plateau: A Comprehensive Study of Fuzz Blockers (Registered Report)](https://thuanpv.github.io/publications/Fuzzing23_FuzzBlockers.pdf)**, FUZZING 2023.
3. Marcel Böhme, Brandon Falk, **[Fuzzing: On the Exponential Cost of Vulnerability Discovery](https://doi.org/10.1145/3368089.3409729)**, ESEC/FSE 2020, pp. 713–724.
