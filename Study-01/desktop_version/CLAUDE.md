# CLAUDE.md

`desktop_version/`에서 작업할 때 Claude Code가 따르는 안내입니다.
상위 폴더(`Study-01`)의 `CLAUDE.md`도 함께 읽힙니다. 모델 구조, 학습, 공통 규칙은 그 파일에 있습니다.

## 범위

손글씨 숫자 인식기의 데스크탑 버전입니다. Windows의 Tkinter 창에 마우스로 숫자 하나를 그리면 상위 3개 후보와 확률을 보여 줍니다. PyInstaller로 만든 실행 파일 하나로 배포하며, Python이 없는 PC에서도 실행되어야 합니다.

코드와 주석은 영어로 작성합니다.

## 파일

| 파일 | 역할 |
|---|---|
| `exe_app.py` | 실행 파일용 화면. numpy로만 인식 (exe에 들어가는 코드) |
| `numpy_model.py` | `DigitCNN`의 순전파를 numpy로 직접 구현 |
| `preprocess.py` | 그린 그림을 MNIST 형식 28×28로 변환 |
| `digit_cnn.npz` | 상위 폴더의 `export_weights.py`가 만든 가중치 |
| `app.py` | 같은 화면의 PyTorch 버전. 개발용이며 exe에 들어가지 않음 |
| `DigitRecognizer.spec` | PyInstaller 빌드 설정 |
| `build/`, `dist/` | 빌드 중간 파일과 결과물 (`dist/DigitRecognizer.exe`) |

`app.py`는 상위 폴더의 `model.py`와 `digit_cnn.pt`를 씁니다. 시작할 때 상위 폴더를 `sys.path`에 추가합니다.

## 명령어

이 폴더에서 실행합니다.

```
python exe_app.py                         # numpy 버전 화면
python app.py                             # PyTorch 버전 화면 (torch 필요)
pyinstaller --noconfirm --clean DigitRecognizer.spec   # dist/DigitRecognizer.exe 생성 (약 30MB)
```

## 규칙

- exe는 torch에 의존하면 안 됩니다. 인식은 `numpy_model.py`와 `digit_cnn.npz`로 하고, spec의 `excludes=['torch']`를 유지합니다.
- 함께 묶는 파일은 스크립트 폴더(`Path(__file__).resolve().parent`) 기준으로 읽습니다. PyInstaller `--onefile`은 이 경로를 임시 압축 해제 폴더로 바꿔 줍니다.
- 모델을 다시 학습했다면 상위 폴더에서 `python export_weights.py`를 실행해 이 폴더의 `digit_cnn.npz`를 갱신하고 exe를 다시 빌드합니다. exe는 새 가중치를 자동으로 반영하지 않습니다.
- `app.py`와 `exe_app.py`는 모델을 불러오는 부분과 `recognize()`만 다릅니다. 화면을 바꿀 때는 두 파일을 함께 고칩니다.
- `numpy_model.py`를 고쳤다면 MNIST 테스트 이미지 10,000장(`../data/t10k-*`)에서 PyTorch 모델과 예측이 모두 같은지 확인합니다.
- `preprocess.py`의 처리 단계를 바꾸면 웹 버전의 전처리도 같이 바꿉니다. 같은 그림이면 두 버전의 결과가 같아야 합니다.
