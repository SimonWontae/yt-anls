# YT-ANLS — On-Device YouTube Vision Analyzer

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss)
![Transformers.js](https://img.shields.io/badge/Transformers.js-2.17-FFD21E?style=for-the-badge&logo=huggingface)

**YouTube 영상을 재생하고, 원하는 장면을 캡처해 브라우저에서 즉시 AI 분석**
외부 서버 API 없이 모든 머신러닝 추론이 클라이언트(브라우저) 내에서 실행됩니다.

> 🤖 **이 프로젝트는 AI 에이전트(Claude Code by Anthropic)에 의해 생성되었습니다.**

</div>

---

## 목차

- [개요](#개요)
- [주요 기능](#주요-기능)
- [On-Device AI 작동 방식](#on-device-ai-작동-방식)
- [기술 스택](#기술-스택)
- [프로젝트 구조](#프로젝트-구조)
- [빠른 시작](#빠른-시작)
- [사용 방법](#사용-방법)
- [AI 모델 상세](#ai-모델-상세)
- [YouTube 프레임 캡처 제한 및 해결 방법](#youtube-프레임-캡처-제한-및-해결-방법)
- [배포](#배포)
- [문제 해결](#문제-해결)
- [라이선스](#라이선스)

---

## 개요

**YT-ANLS**는 YouTube 영상 분석을 위한 순수 클라이언트 사이드 웹 애플리케이션입니다.

일반적인 AI 서비스는 이미지를 외부 서버로 전송해 분석하지만, 이 프로젝트는 **Transformers.js**와 **ONNX Runtime Web**을 활용해 AI 모델을 브라우저에서 직접 실행합니다. 사용자의 이미지 데이터는 단 한 바이트도 외부로 전송되지 않습니다.

```
사용자 브라우저
┌──────────────────────────────────────────────────────┐
│                                                      │
│  YouTube IFrame  →  스크린샷 캡처  →  이미지 업로드   │
│                                                      │
│  @xenova/transformers (ONNX Runtime Web)             │
│  ┌─────────────────────┐  ┌────────────────────────┐ │
│  │ ViT-GPT2 (캡셔닝)   │  │ DETR-ResNet50 (탐지)   │ │
│  │ ~254 MB             │  │ ~166 MB                │ │
│  └─────────────────────┘  └────────────────────────┘ │
│                                                      │
│           모든 추론 = 100% 로컬 실행                   │
└──────────────────────────────────────────────────────┘
```

---

## 주요 기능

| 기능 | 설명 |
|------|------|
| 🎬 **YouTube 재생** | URL 또는 영상 ID 입력만으로 즉시 iframe 임베드 재생 |
| 📸 **프레임 캡처** | OS 스크린샷 업로드 또는 YouTube 공식 썸네일 사용 |
| 📝 **이미지 캡셔닝** | ViT-GPT2 모델로 이미지 내용을 영어 자연어 문장으로 설명 |
| 🔍 **객체 탐지** | DETR-ResNet-50으로 이미지 내 객체 감지 + 바운딩 박스 시각화 |
| 📊 **신뢰도 표시** | 각 감지 객체의 신뢰도(%) 표시 |
| 🔒 **완전한 프라이버시** | 모든 AI 처리가 브라우저 내 실행, 외부 전송 없음 |
| 💾 **모델 캐싱** | 최초 다운로드 후 브라우저 IndexedDB에 캐시, 재방문 시 즉시 로드 |

---

## On-Device AI 작동 방식

### Transformers.js 개요

[Transformers.js](https://github.com/xenova/transformers.js)는 Hugging Face의 Python `transformers` 라이브러리를 JavaScript 환경(브라우저/Node.js)에서 실행할 수 있도록 포팅한 라이브러리입니다. 내부적으로 **ONNX Runtime Web**을 사용해 WebAssembly(WASM)와 WebGL/WebGPU 가속으로 신경망 추론을 수행합니다.

```
Hugging Face Hub (CDN)
        │
        │ 최초 1회 모델 다운로드 (ONNX 포맷)
        ▼
브라우저 IndexedDB (캐시)
        │
        │ 이후 즉시 로드
        ▼
ONNX Runtime Web
  ├── WebAssembly (CPU 추론)
  └── WebGL / WebGPU (GPU 가속, 지원 환경)
        │
        ▼
   추론 결과 반환
```

### 이미지 캡셔닝 파이프라인 (ViT-GPT2)

```
입력 이미지
    │
    ▼
ViT (Vision Transformer) Encoder
  - 이미지를 16×16 패치로 분할
  - 각 패치를 임베딩 벡터로 변환
  - Self-Attention으로 전역 컨텍스트 학습
    │
    ▼
GPT-2 Decoder (크로스 어텐션)
  - 인코더 출력을 조건으로 텍스트 자동 생성
  - max_new_tokens=64까지 순차적 토큰 생성
    │
    ▼
자연어 캡션 문장 출력
예: "a person standing in front of a whiteboard"
```

### 객체 탐지 파이프라인 (DETR-ResNet-50)

```
입력 이미지
    │
    ▼
ResNet-50 Backbone (CNN Feature Extraction)
  - 이미지에서 다중 스케일 특징 맵 추출
    │
    ▼
Transformer Encoder-Decoder
  - 인코더: 특징 맵의 전역 관계 모델링
  - 디코더: 100개의 학습 가능한 Object Query
    │
    ▼
FFN (Feed-Forward Network)
  - 각 쿼리마다 클래스 예측 + 바운딩 박스 좌표 예측
    │
    ▼
Hungarian Matching (threshold=0.7 필터링)
    │
    ▼
감지된 객체 목록 + 바운딩 박스 + 신뢰도 출력
Canvas API로 원본 이미지 위에 시각화
```

---

## 기술 스택

### 프론트엔드

| 기술 | 버전 | 용도 |
|------|------|------|
| [Next.js](https://nextjs.org) | 15 (App Router) | React 풀스택 프레임워크, API Route 제공 |
| [React](https://react.dev) | 19 | UI 컴포넌트 라이브러리 |
| [TypeScript](https://www.typescriptlang.org) | 5 | 정적 타입 시스템 |
| [Tailwind CSS](https://tailwindcss.com) | 4 | 유틸리티 기반 스타일링 |

### AI / ML

| 기술 | 버전 | 용도 |
|------|------|------|
| [@xenova/transformers](https://github.com/xenova/transformers.js) | 2.17 | 브라우저 기반 Transformer 모델 실행 |
| ONNX Runtime Web | (내장) | WebAssembly/WebGL 신경망 추론 엔진 |

### 모델

| 모델 | 태스크 | 크기 |
|------|--------|------|
| `Xenova/vit-gpt2-image-captioning` | 이미지 캡셔닝 | ~254 MB |
| `Xenova/detr-resnet-50` | 객체 탐지 | ~166 MB |

---

## 프로젝트 구조

```
yt-anls/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── thumbnail/
│   │   │       └── route.ts        # YouTube 썸네일 CORS 프록시 API Route
│   │   ├── globals.css             # 전역 스타일 (다크 테마, 커스텀 스크롤바)
│   │   ├── layout.tsx              # 루트 레이아웃 + 메타데이터
│   │   └── page.tsx                # 메인 페이지 (URL 입력, 레이아웃 오케스트레이션)
│   └── components/
│       ├── YouTubeSection.tsx      # YouTube IFrame 플레이어 + 캡처 UI
│       └── AnalysisPanel.tsx       # On-Device AI 분석 패널 (모델 로드, 추론, 시각화)
├── next.config.ts                  # Webpack alias (onnxruntime-node 제외) + 이미지 도메인
├── package.json
├── tsconfig.json
├── eslint.config.mjs
└── README.md
```

### 핵심 컴포넌트 설명

**`page.tsx`**
- YouTube URL/ID 파싱 (`youtu.be`, `youtube.com/watch`, 11자리 ID 지원)
- 전체 레이아웃 분할 (좌: 플레이어, 우: AI 패널)
- 캡처된 이미지 상태 관리 및 컴포넌트 간 전달

**`YouTubeSection.tsx`**
- YouTube IFrame API를 통한 영상 임베드
- 파일 업로드(`FileReader API`)로 스크린샷 → Base64 변환
- YouTube 썸네일 품질 선택 (HQ / MQ / SD)

**`AnalysisPanel.tsx`**
- `@xenova/transformers`의 `pipeline()` API로 모델 동적 로드
- 모델 다운로드 진행률 실시간 표시 (파일명 + 퍼센트)
- Canvas API를 사용한 바운딩 박스 오버레이 렌더링
- 캡셔닝 모드 ↔ 탐지 모드 전환 시 파이프라인 자동 교체

**`api/thumbnail/route.ts`**
- 브라우저에서 `i.ytimg.com` 직접 요청 시 발생하는 CORS 문제 우회
- Next.js API Route가 서버 사이드에서 썸네일 이미지를 프록시

---

## 빠른 시작

### 사전 요구사항

- **Node.js** 18.17 이상 ([다운로드](https://nodejs.org))
- **npm** 9 이상 (Node.js에 포함)
- 안정적인 인터넷 연결 (최초 AI 모델 다운로드용)

### 설치 및 실행

```bash
# 1. 저장소 클론
git clone https://github.com/SimonWontae/yt-anls.git
cd yt-anls

# 2. 의존성 설치
npm install

# 3. 개발 서버 실행
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 접속

### 프로덕션 빌드

```bash
npm run build
npm start
```

---

## 사용 방법

### 1단계: YouTube 영상 불러오기

상단 입력창에 YouTube URL을 입력하고 **"영상 불러오기"** 클릭

지원 URL 형식:
```
https://www.youtube.com/watch?v=dQw4w9WgXcQ
https://youtu.be/dQw4w9WgXcQ
https://www.youtube.com/embed/dQw4w9WgXcQ
dQw4w9WgXcQ   ← 11자리 영상 ID 직접 입력도 가능
```

### 2단계: 분석할 이미지 준비

#### 방법 A — 스크린샷 업로드 (권장)

1. 영상을 원하는 장면에서 **일시 정지**
2. 운영체제 스크린샷 도구로 캡처:

| OS | 단축키 |
|----|--------|
| macOS | `Cmd + Shift + 4` (영역 선택) |
| Windows | `Win + Shift + S` (캡처 도구) |
| Linux | `PrtScn` 또는 `Shift + PrtScn` |

3. **"스크린샷 업로드"** 버튼 클릭 후 이미지 파일 선택

#### 방법 B — YouTube 썸네일 사용 (빠르고 간편)

- **"썸네일 분석"** 버튼 클릭으로 즉시 분석 가능
- 품질 선택: `HQ` (720p급) / `MQ` (480p급) / `SD` (기본)

### 3단계: AI 분석 실행

우측 AI 분석 패널에서 모드 선택:

| 모드 | 모델 | 출력 |
|------|------|------|
| 📝 이미지 캡셔닝 | ViT-GPT2 | 이미지 전체를 설명하는 영어 문장 |
| 🔍 객체 탐지 | DETR-ResNet-50 | 감지된 객체 목록 + 캔버스에 바운딩 박스 |

> **첫 실행 시**: AI 모델을 자동으로 다운로드합니다 (캡셔닝 ~254MB, 탐지 ~166MB).
> 이후에는 브라우저 IndexedDB 캐시에서 즉시 로드됩니다.

---

## AI 모델 상세

### Xenova/vit-gpt2-image-captioning

- **아키텍처**: Vision Transformer (ViT-Base/16) + GPT-2 Small
- **훈련 데이터**: MS-COCO Captions
- **입력**: 임의 크기 이미지 (내부적으로 224×224 리사이즈)
- **출력**: 최대 64 토큰의 영어 설명 문장
- **포맷**: ONNX (fp32)
- **추론 시간**: CPU 기준 약 3~10초

### Xenova/detr-resnet-50

- **아키텍처**: DEtection TRansformer (DETR) with ResNet-50 backbone
- **훈련 데이터**: MS-COCO 2017 (80개 클래스)
- **입력**: 임의 크기 이미지
- **출력**: 객체 클래스, 신뢰도 점수, 바운딩 박스 좌표 (`xmin, ymin, xmax, ymax`)
- **신뢰도 임계값**: 0.7 (70% 이상인 감지 결과만 표시)
- **감지 가능 클래스 예시**: person, car, dog, cat, bicycle, chair, laptop, cell phone 등 80종
- **포맷**: ONNX (fp32)
- **추론 시간**: CPU 기준 약 5~15초

---

## YouTube 프레임 캡처 제한 및 해결 방법

### 제한 사항

웹 브라우저의 **Same-Origin Policy**와 **CORS(Cross-Origin Resource Sharing)** 보안 정책으로 인해, YouTube `<iframe>` 내부 콘텐츠에 JavaScript로 직접 접근하거나 `Canvas.drawImage()`로 프레임을 캡처하는 것이 **기술적으로 불가능**합니다.

```
브라우저 보안 제한:
  localhost:3000 (앱) ≠ www.youtube.com (iframe)
  → Cross-Origin 접근 차단
  → canvas.drawImage(iframe) → SecurityError
```

### 이 프로젝트의 해결 방법

1. **스크린샷 업로드**: OS 내장 도구로 영상 화면을 캡처 후 업로드 — 임의 시점 분석 가능
2. **YouTube 썸네일 API 활용**: `i.ytimg.com` CDN 썸네일을 Next.js API Route로 프록시 — 빠른 분석 가능

---

## 배포

### Vercel (권장)

```bash
npm install -g vercel
vercel
```

API Route(`/api/thumbnail`)가 서버리스 함수로 자동 배포됩니다.

### GitHub Pages (정적 Export)

`next.config.ts`에 `output: 'export'` 추가 시 정적 파일로 빌드 가능하지만,
API Route가 비활성화되므로 썸네일 프록시 기능이 제한됩니다. Vercel 배포를 권장합니다.

---

## 문제 해결

| 증상 | 원인 | 해결 방법 |
|------|------|----------|
| 모델 다운로드가 느림 | 최초 1회 대용량 다운로드 필요 | 기다리면 캐시됨, 이후 즉시 로드 |
| "분석 실패" 오류 | WebAssembly 미지원 브라우저 | Chrome 90+ / Firefox 89+ / Edge 90+ 사용 |
| 썸네일이 없음 | 해당 품질 썸네일 미존재 | 다른 품질(HQ→MQ→SD) 시도 |
| Safari에서 오류 | WASM/SharedArrayBuffer 제한 | Chrome 또는 Firefox 사용 권장 |
| 바운딩 박스가 보이지 않음 | 신뢰도 70% 미만 | 더 선명하거나 복잡한 이미지 사용 |

---

## 시스템 요구사항

- **브라우저**: Chrome 90+, Firefox 89+, Edge 90+ (Safari 제한적)
- **RAM**: 최소 4GB 이상 권장 (모델 추론 시 1~2GB 사용)
- **WebAssembly**: 필수 지원
- **인터넷**: 최초 모델 다운로드 시 필요 (이후 오프라인 가능)

---

## 라이선스

MIT License — 자유롭게 사용, 수정, 배포 가능합니다.

---

## 크레딧

- [Transformers.js](https://github.com/xenova/transformers.js) — Xenova / Hugging Face
- [ViT-GPT2 Image Captioning](https://huggingface.co/Xenova/vit-gpt2-image-captioning) — Xenova
- [DETR ResNet-50](https://huggingface.co/Xenova/detr-resnet-50) — Xenova / Facebook AI Research
- [Next.js](https://nextjs.org) — Vercel
- [Tailwind CSS](https://tailwindcss.com) — Tailwind Labs

---

<div align="center">

**🤖 이 프로젝트는 AI 에이전트(Claude Code by Anthropic)에 의해 자동으로 설계 및 구현되었습니다.**

Made with [Claude Code](https://claude.ai/claude-code) · Powered by [Transformers.js](https://github.com/xenova/transformers.js)

</div>
