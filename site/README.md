# GapFuzz 프로젝트 사이트

공개 주소: https://gapfuzz.github.io/
배포 저장소: https://github.com/gapfuzz/gapfuzz.github.io

메인 홈은 핵심 소개와 빠른 시작으로 구성합니다. 상단의 Overview · How It Works · Results · Resources 탭에서 배경, 작동 방식, 실험 결과, 프로젝트 자료를 각각 열 수 있습니다. URL 해시와 브라우저 뒤로 가기를 지원합니다. 진단 예시 페이지는 제공하지 않습니다.

## 수정과 빌드

- `index.src.html`: 소개, 실험 설계·범위, 아키텍처, 빠른 시작
- `styles.css`, `app.js`: 반응형 화면, 탭·화면 전환, A/B/C·시간 조건 비교, 단계별 명령 복사, 애니메이션 일시정지
- `assets/`: 메인 SVG, 공유 미리보기 PNG, 자체 호스팅 글꼴과 라이선스
- `social-card.html`: 1200×630 공유 미리보기의 편집 원본. 배포에는 PNG만 포함
- `build_site.py`: HTML 생성. Python 표준 라이브러리만 사용
- `index.html`: 생성물. 직접 수정하지 않고 빌드로 갱신

```bash
python3 site/build_site.py
python3 -m http.server 8765 --bind 127.0.0.1 --directory site
```

`http://127.0.0.1:8765/`에서 데스크톱·모바일 화면, 상단 탭 이동, 비교 조건 전환을 확인합니다.

Results는 요약 수치와 그래프를 먼저 보여 주고, 실험 설계는 접힌 상세 영역으로 제공합니다. 그래프의 A·B·C 요약과 시간 조건 안내는 항상 표시합니다. `#method` 링크는 Results를 열고 실험 조건을 펼칩니다.

빠른 시작의 호스트·컨테이너 명령은 별도 복사 버튼을 사용합니다. 복사가 허용되지 않으면 해당 단계의 명령만 선택해 수동 복사를 안내합니다.

공유 이미지를 수정할 때는 로컬 서버의 `/social-card.html`을 1200×630, 기기 배율 1인 브라우저에서 열고 글꼴·이미지 로딩 후 뷰포트를 `assets/social-card.png`로 저장합니다. 이후 빌드를 실행하면 Open Graph·Twitter 이미지 URL의 콘텐츠 해시도 갱신됩니다. 페이지 제목·설명·이미지는 JavaScript 없이 HTML 메타데이터로 제공하며, 모든 해시 화면은 같은 사이트 미리보기를 사용합니다.

## 내용과 출처

최종 발표 자료 `gapfuzz 최종 발표 (3).pdf`의 배경(3~5쪽), 전체 구조·진단·검증(7~9쪽), 실험 설계·결과(10~17쪽), 후속 과제(19쪽)를 바탕으로 설명을 구성했습니다. 수치와 중단 원인은 최신 루트 README 및 저장소 실험 기록을 우선합니다. 특히 cJSON의 중단 원인은 최신 기록의 NaN→int 변환 UB 분류를 사용합니다.

- `assets/coverage-flow.svg`: 입력이 하네스를 지나 더 넓은 코드로 이어지는 메인 벡터 도식. 빌드 시 HTML에 인라인으로 넣어 경로와 코드 칸이 자동 스캔 선과 행별 코드 강조를 표시합니다. 그래픽은 커서를 따라 움직이지 않습니다.
- Overview의 사각지대 설명: HTML/CSS 격자·경로·하네스 요소로 구성합니다. `assets/reach-simulation.svg`의 기존/적용 상태를 전환합니다. 기존 상태는 입력이 X에서 멈추고, 적용 상태는 경로를 지나 사각지대에 도착합니다. 실제 실험 수치를 나타내지는 않습니다.
- 전체 아키텍처·수정 검증 루프: 발표 7·9쪽과 최신 README를 설계 참고로 사용한 HTML/CSS 도식. 모바일 배치와 확대를 지원합니다.
- 그래픽 제작 기록: `ASSETS.md`. 슬라이드 캡처와 이를 편집한 래스터 이미지는 제품 화면에 사용하지 않습니다.
- 인터랙션은 자동 스캔, 상태 전환, 입력 흐름 애니메이션으로 구성합니다. 홈과 Overview의 일시정지·재생 버튼은 상태를 공유하고 브라우저에 저장합니다. `prefers-reduced-motion`에서는 움직임을 끄고 재생 버튼도 비활성화합니다. 정지 중에도 기존/적용 상태는 바꿀 수 있습니다.
- `assets/fonts/Silkscreen-Regular.ttf`: Google Fonts의 Silkscreen. SIL Open Font License는 같은 폴더의 `OFL.txt`에 포함합니다. 출처: https://github.com/google/fonts/tree/main/ofl/silkscreen

분기 커버리지 그래프는 `evaluation/results/<라이브러리>/union_1h/`의 `base`, `fixed`, `fixed_ops`, `fixed_ops_equal` 회차별 JSON에서 계산하고 `UNION.md`와 대조합니다. 상승폭은 같은 회차끼리 비교한 차이의 중앙값이며, A→B·B→C·A→C를 각각 계산합니다. A→B는 원래 총 시간이 같으므로 시간 보정 전환을 비활성화합니다. expat은 최종 집계에서 제외합니다.

라이브러리·하네스 수 표도 원본 JSON에서 생성합니다. 장시간 비교와 zlib 시간대별 표는 `union_24h/`의 최종·중간 기록을 사용합니다. 24시간 1회 실험은 1시간 10회 중앙값과 구분하며, libyaml과 expat을 제외한 9개를 비교합니다.

## 배포

`.github/workflows/pages.yml`은 활성화된 경우 빌드 후 배포용 파일을 `gapfuzz-site` 아티팩트로 제공합니다. 워크플로가 수동 비활성화된 상태에서는 위 로컬 빌드 절차를 사용합니다. 공개 사이트는 별도 저장소 `gapfuzz/gapfuzz.github.io`의 `main` 루트에서 GitHub Pages로 배포됩니다.

로컬 빌드 후 아래 파일·디렉터리를 배포 저장소에 복사하고 커밋·푸시합니다.

```text
index.html
styles.css
app.js
assets/
.nojekyll
```

Pages 빌드 완료 후 공개 주소와 이미지·글꼴의 응답, 실제 화면을 확인합니다. 프로젝트의 `site/`와 배포 저장소 양쪽에 같은 생성물을 반영해야 합니다.
