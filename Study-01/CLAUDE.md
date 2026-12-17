# CLAUDE.md

이 저장소에서 작업할 때 Claude Code가 따르는 안내입니다.

## 개요

손글씨 숫자(0~9) 인식기입니다. MNIST로 PyTorch CNN을 학습하고, 이를 데스크탑 버전과 웹 버전으로 나누어 개발합니다. `design.md`는 처음 작성한 설계안입니다. 코드와 주석은 영어로 작성합니다.

## 폴더 구성

| 위치 | 내용 |
|---|---|
| 이 폴더 | 공통 부분: 모델 정의, 학습, 가중치 변환 |
| `desktop_version/` | Tkinter 화면과 PyInstaller exe. 자세한 내용은 그 폴더의 `CLAUDE.md` |
| `web_version/` | 브라우저 버전 (HTML, CSS, JavaScript). 자세한 내용은 그 폴더의 `CLAUDE.md` |

이 폴더의 파일:
- `model.py`: `DigitCNN` 정의와 정규화 값 `MEAN`/`STD`
- `train.py`: MNIST를 `data/`에 내려받고 CPU로 8에폭 학습한 뒤 `digit_cnn.pt` 저장
- `export_weights.py`: `digit_cnn.pt`를 `desktop_version/digit_cnn.npz`로 변환
- `digit_cnn.pt`: 학습된 가중치 (테스트 정확도 99.38%)
- `data/`: MNIST 원본 파일 (학습 60,000장, 테스트 10,000장)

## 명령어

테스트나 린터는 없습니다. Python 3.12, Windows.

```
pip install -r requirements.txt   # numpy, pillow, torch (exe 빌드에는 pyinstaller도 필요)
python train.py                   # 다시 학습. 에폭마다 테스트 정확도 출력, 목표 99% 이상
python export_weights.py          # 학습 후 데스크탑용 가중치 갱신
python web_version/export_web_weights.py   # 학습 후 웹용 가중치(weights.js) 갱신
```

다시 학습하면 두 변환을 모두 실행하고, 데스크탑 exe도 다시 빌드합니다.

## 공통 규칙

- `model.py`의 층 구조를 바꾸면 다시 학습하고, 이 모델을 직접 구현한 코드(`desktop_version/numpy_model.py`, 웹 버전의 JavaScript)도 함께 고칩니다. numpy 구현은 `features.0`, `features.3`, `classifier.1`, `classifier.4` 같은 파라미터 이름을 그대로 씁니다.
- `MEAN`/`STD`(0.1307/0.3081)는 학습과 모든 인식 코드에서 같아야 합니다.
- 전처리(`desktop_version/preprocess.py`)가 인식률을 크게 좌우합니다. 웹과 데스크탑은 같은 단계를 따라 같은 그림에 같은 결과를 내야 합니다.
- `train.py`는 학습 중에 회전, 크기, 위치를 무작위로 바꿔 삐뚤게 그린 마우스 글씨도 인식하게 합니다.
- 테스트 이미지 10,000장(`t10k-*`)은 정확도 측정과 구현 비교에만 쓰고 학습에는 쓰지 않습니다.

## Git 규칙

저장소 루트는 `C:\Vibe-Coding`이고 GitHub `sangwanpark/Vibe-Coding`과 연결되어 있습니다.

- 기능 하나를 마치고 동작을 확인하면, 사용자가 요청하지 않아도 커밋합니다. 동작을 확인하지 못했거나 작업이 중간이면 커밋하지 않습니다.
- `main`에 바로 커밋하지 않고 작업 브랜치에서 커밋합니다.
- 커밋 메시지는 영어로, 무엇을 왜 바꿨는지 적습니다.
- push, 풀 리퀘스트 생성, `main` 병합은 사용자가 요청할 때만 합니다.
