# 사이트 이미지·도식 제작 기록

## 사각지대 이미지

- 최종 파일: `site/assets/harness-blind-spots.png` (1254 × 1254 PNG)
- 도구: 내장 `image_gen` 편집 모드. CLI/API fallback을 사용하지 않음.
- 입력: 팀 최종 발표 자료 `gapfuzz 최종 발표 (3).pdf` 4쪽 내장 이미지.
- 편집: 슬라이드 제목·본문을 제외하고 개념 도식만 재구성. 분홍색을 흑백으로 바꾸고 네 개의 막힌 경로와 한국어 라벨 유지.
- 기존 슬라이드 캡처는 사이트에 배포하지 않음.

최종 프롬프트:

```text
Use case: style-transfer. Asset type: monochrome diagram for the GapFuzz project website, square composition. Redesign the supplied project slide's left-hand harness blind-spot diagram ONLY as a polished website illustration. Remove the entire slide title and all right-hand explanatory prose. Preserve the concept and hierarchy: a grid of code blocks within a library at top, a horizontal harness barrier below, fuzz input at bottom. Four dashed upward attempted paths are blocked by X marks at the harness; their targets inside the grid are bright white unreachable blocks. Change the pink palette to pure grayscale: exact flat near-black #080808 background, white #f3f3f0 highlighted blocks and X marks, dim gray other blocks, thin precise gray lines, no gradients or shadows. Modern minimalist developer website with pixel/grid visual language, sharp square corners, restrained geometric precision. Large readable simple Korean labels only: '라이브러리' above grid, '하네스' beside barrier, '퍼징 입력' in bottom outlined box. Keep labels inside safe margins. Four arrows must appear dashed above the blocking X to indicate hypothetical inaccessible paths. Spacious, balanced margins. Output standalone diagram, no presentation frame, no headings, no footer, no logos, no watermark. Use clean legible sans-serif labels and consistent line weight.
```

## 아키텍처 도식

`site/index.src.html`과 `site/styles.css`의 HTML/CSS로 직접 구성. 최종 발표 7·9쪽과 최신 README를 기준으로 전체 구조와 수정·검증 루프를 나눔. 모바일 세로 배치, 선택 가능한 실제 텍스트, 확대 시 선명도 유지.

## 메인 장식과 글꼴

`site/assets/coverage-cubes.svg`는 직접 작성한 벡터 장식. `EX8 Software.jpeg`를 흑백·격자·타이포그래피 디자인 참고로 사용. Silkscreen은 Google Fonts에서 가져왔으며 `assets/fonts/OFL.txt`에 라이선스 포함.
