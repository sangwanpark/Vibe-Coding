# CLAUDE.md

`web_version/`에서 작업할 때 Claude Code가 따르는 안내입니다.
상위 폴더(`Study-01`)의 `CLAUDE.md`도 함께 읽힙니다. 모델 구조, 학습, 공통 규칙은 그 파일에 있습니다.

## 범위

손글씨 숫자 인식기의 웹 버전입니다. 브라우저의 HTML 캔버스에 마우스, 터치, 펜으로 숫자 하나를 그리면, 인식한 숫자와 상위 3개 확률, 모델이 실제로 보는 28×28 그림을 보여 줍니다. 동작은 데스크탑 버전(`../desktop_version/exe_app.py`)과 같습니다.

빌드 도구, 프레임워크, 외부 라이브러리 없이 HTML, CSS, JavaScript만 씁니다. 코드와 주석은 영어로 작성합니다.

## 파일

| 파일 | 역할 |
|---|---|
| `index.html`, `style.css` | 화면 |
| `app.js` | 그리기(Pointer Events)와 결과 표시 |
| `preprocess.js` | `../desktop_version/preprocess.py`를 그대로 옮긴 전처리. Pillow의 LANCZOS 축소도 직접 구현 |
| `model.js` | `../desktop_version/numpy_model.py`를 옮긴 CNN 계산 |
| `weights.js` | 학습된 가중치 (자동 생성, 직접 고치지 않음) |
| `export_web_weights.py` | `../digit_cnn.pt`를 `weights.js`로 변환 |
| `tests/make_fixtures.py` | Python 코드로 기준 결과를 만들어 `tests/fixtures.js`에 저장 (Git 제외) |
| `tests/test.html`, `tests/test.js` | JavaScript 결과를 기준 결과와 비교 |

## 명령어

이 폴더에서 실행합니다.

```
python export_web_weights.py              # 다시 학습한 뒤 weights.js 갱신
python tests/make_fixtures.py             # 테스트 기준 결과 생성 (torch 필요)
python -m http.server 8123 --bind 127.0.0.1   # http://127.0.0.1:8123/ 화면, /tests/test.html 테스트
```

`index.html`은 더블클릭으로 열어도 동작합니다. 가중치를 `fetch`가 아닌 `<script>`로 읽고 ES 모듈을 쓰지 않기 때문이며, 이 방식을 유지합니다. 테스트 페이지와 Claude의 브라우저 창 미리보기는 위 로컬 서버로 엽니다(`../.claude/launch.json`의 `web-version`).

## 규칙

- 전처리는 데스크탑과 같은 그림에 픽셀 단위까지 같은 28×28 결과를 내야 합니다. 그래서 다음을 Pillow 13과 똑같이 구현했습니다.
  - LANCZOS 축소: 22비트 고정소수점 계수를 쓰고, 한 방향씩 처리할 때마다 0~255로 자릅니다.
  - 축소 순서: 높이가 줄어드는 픽셀 수가 너비가 줄어드는 픽셀 수의 2배보다 크면 세로를 먼저 줄입니다. 순서가 바뀌면 결과가 1~7 정도 달라집니다.
  - 반올림: Python의 `round()`처럼 0.5는 짝수 쪽으로 반올림합니다(`roundHalfEven`).
- 브라우저 캔버스는 선 가장자리를 부드럽게(안티에일리어싱) 그리지만, 데스크탑은 Pillow로 딱 떨어지게 그립니다. 그래서 캔버스를 읽을 때 128을 기준으로 0/255로 바꿉니다. 이 때문에 같은 획이라도 선 가장자리 픽셀은 조금 다를 수 있으며, 인식 결과가 같은지로 확인합니다.
- `preprocess.js`나 `model.js`를 고쳤거나 Pillow 버전을 올렸다면 `tests/test.html`을 다시 실행해 모든 항목이 PASS인지 확인합니다.
- 다시 학습한 뒤에는 `export_web_weights.py`로 `weights.js`를 갱신합니다. 데스크탑용 `export_weights.py`와는 따로 실행해야 합니다.
