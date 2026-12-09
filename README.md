# 19vs60 (Web Edition)

Pygame 기반 보드·주사위 게임 **19vs60**을 서버·DB·외부 이미지 파일 없이 GitHub Pages 및 모든 모던 브라우저(데스크탑/모바일)에서 동작하도록 완전 리팩토링한 순수 정적 웹 버전입니다.

## 주요 특징
- **Zero-Image 렌더링**: 원본 293×223 픽셀 아틀라스(룰북, 크레딧, 아이콘 포함)를 코드 내 무손실 RLE 데이터(`src/render/atlasData.js`)로 내장하여 외부 이미지 파일이 전혀 필요 없습니다.
- **100% 원본 규칙 및 히든 요소 이식**:
  - 4→8→12→20 주사위 승급 및 차이(`1△ - 2△`) 규칙
  - 보드 범위(`10 ≤ Q ≤ 69`), BC 강제 20면체, 보너스(`+10`/`+3`), `X0` 되돌리기(`-3`)
  - 라운드 승리, 진영 교대, `×2` 버튼(`+9` 대체 및 다음 라운드 2배), 유한/무한 모드
  - 2인 대전 180도 화면·터치 회전 모드
  - 4단계 AI (AI60/AI19 통합, 비재귀 `while` 리롤 루프, 기존 누락 버그 수정)
  - 히든 보스 **THE TWINS** (`1111111` 트리거, 99면체 페어 보정, 6자리 열쇠, 조작 주사위)
  - **AI 배팅 모드** (논블로킹 웹 터미널 UI, 1천~1천만 마일스톤 속도 해금 & 열쇠)
- **로컬 영속성 + 파일 백업/복원**: 브라우저 `localStorage` 자동 저장 및 `.json` 세이브 파일 다운로드/불러오기 지원.
- **원본 음성 유지**: Web Audio API로 `audio/click.wav`, `audio/stay.wav`, `audio/effect.wav` 제로 레이턴시 재생.

## 로컬 실행 방법

ES Module(`type="module"`)과 오디오 로딩(`fetch`) 때문에 HTML 파일을 직접 더블클릭(`file://`)하지 않고 간단한 로컬 정적 서버로 실행해야 합니다.

### 방법 1: Python 내장 서버 (가장 간편)
```bash
cd 19vs60-web
python -m http.server 8000
```
브라우저에서 `http://localhost:8000` 접속

### 방법 2: VS Code Live Server
`19vs60-web` 폴더를 VS Code로 연 뒤 `index.html` 우클릭 → **Open with Live Server**

### 방법 3: Node.js (`npx serve`)
```bash
cd 19vs60-web
npx serve .
```
