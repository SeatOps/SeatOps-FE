# 착콩 (chackong) — Frontend

> 내 자리를 콩, 교실에 착 — 학원 맞춤 좌석 예약 서비스

![착콩 서비스 화면](./docs/images/service-preview.png)

- **운영 서비스 (ver01)**: [https://sidaewon.com](https://sidaewon.com) *(실제 학원에서 운영 중인 서비스로, 승인된 계정으로만 예약 기능을 이용할 수 있습니다.)*

---

## 1. 소개

**착콩(chackong)** 은 원생 200~1,000명 규모의 중·대형 학원을 위한 멀티테넌시 현장 수업 좌석 예약·운영 웹 서비스입니다.  
이 저장소(`SeatOps-FE`)는 학생과 학원 관리자가 데스크톱과 모바일 환경에서 사용하는 프론트엔드 애플리케이션을 관리합니다.

- **학생 · 학부모**: 선착순 자리 대기로 인한 시간 낭비 없이 공정하고 예측 가능한 환경에서 원하는 좌석을 선택
- **학원 관리자 · 강사**: 교실별 실제 구조를 반영한 맞춤형 좌석 템플릿과 수업코드 매칭으로 효율적인 수업·예약 운영

### 지원 환경

- **디바이스**: 데스크톱 웹 · 모바일 웹 반응형 지원
- **브라우저**: 최신 버전 Chrome, Safari, Edge 등 모던 브라우저

---

## 2. 핵심기술

| 구분 | 기술 |
| --- | --- |
| Framework & Language | React , TypeScript |
| Build Tool | Vite |
| Routing | React Router |
| Styling | Tailwind CSS |
| State Management | Zustand |
| HTTP Client | Axios |
| Form & Validation | React Hook Form, Zod |
| Code Quality | ESLint, Prettier |
| CI & Hosting | GitHub Actions (Node.js 24), Cloudflare Pages |

---

## 3. 파트

착콩 프로젝트는 **Frontend · Backend · Design** 파트로 협업하며, 본 저장소는 **Frontend** 파트를 담당합니다.

---

## 프로젝트 구조

```text
SeatOps-FE/
├── .github/             # Issue/PR 템플릿 및 GitHub Actions 워크플로우
├── src/
│   ├── assets/          # 폰트(Pretendard), 아이콘, 이미지 등 정적 리소스
│   ├── components/      # 공통(common) 및 도메인별(admin, calendar, home, login, myPage, signUp) UI 컴포넌트
│   ├── hooks/           # 공통 및 도메인별 커스텀 React 훅
│   ├── layouts/         # 메인·관리자 페이지 공통 레이아웃 (Header, Sidebar 등)
│   ├── lib/             # 외부 라이브러리 설정 및 공통 API 클라이언트(api/)
│   ├── pages/           # 라우트에 연결되는 도메인별 페이지
│   ├── routes/          # React Router 경로 설정
│   ├── stores/          # Zustand 전역 상태 스토어
│   └── styles/          # 전역 스타일 및 테마 토큰
├── AGENTS.md            # 프로젝트 구조 및 작업 규칙
├── CONTRIBUTING.md      # 커밋 메시지 규칙
└── package.json
```

파일 배치 기준 및 상세 개발 규칙은 [AGENTS.md](./AGENTS.md)를 참고합니다.

---

## 시작하기

### 사전 요구사항

- **Node.js**: 24.x (CI 기준) / **npm**

### 설치 및 로컬 실행

```bash
git clone https://github.com/SeatOps/SeatOps-FE.git
cd SeatOps-FE
npm install
npm run dev
```

### 스크립트

| 명령어 | 설명 |
| --- | --- |
| `npm run dev` | Vite 개발 서버 실행 |
| `npm run build` | TypeScript 타입 검사 및 프로덕션 빌드 |
| `npm run preview` | 프로덕션 빌드 결과 로컬 미리보기 |
| `npm run lint` | ESLint 코드 규칙 검사 |
| `npm run lint:fix` | ESLint 오류 자동 수정 |
| `npm run format` | Prettier 코드 포맷팅 적용 |
| `npm run format:check` | Prettier 코드 형식 검사 |

---

## 협업 규칙 및 컨벤션

### 브랜치 · PR · CI

- 작업 브랜치의 PR은 `develop`을 대상으로 생성하며, `main` 대상 PR은 `develop`에서만 허용됩니다.
- `develop` / `main` 대상 PR 생성 시 GitHub Actions에서 `format:check` → `lint` → `build` 검사가 자동 실행됩니다.
- 이슈(`.github/ISSUE_TEMPLATE/` 5종)와 PR(`.github/pull_request_template.md`)은 저장소 템플릿에 맞춰 작성합니다.

### 커밋 컨벤션

- `[type] 제목#이슈번호` 형식을 따릅니다. (예: `[feat] 회원가입 기능 구현#123`, `[docs] README 작성#45`)
- 커밋 유형별 기준과 예시는 [CONTRIBUTING.md](./CONTRIBUTING.md)를 참고합니다.

### 코드 스타일 및 컴포넌트 컨벤션

- **포맷 · 린트**: 저장소의 Prettier 및 ESLint 규칙을 따릅니다.
- **네이밍**: 변수·함수명은 데이터의 의미와 역할이 드러나도록 작성하며, 불필요한 약어나 모호한 표현을 피합니다.
- **파일 배치**: 여러 도메인에서 공유하는 UI·훅은 `common/`에, 특정 도메인 전용 요소는 해당 도메인 폴더에 배치합니다. (상세 기준: [AGENTS.md](./AGENTS.md))
- **컴포넌트 설계**: 단순한 Props 기반 설계를 기본으로 하되, 내부 구조의 유연성과 재사용성이 필요한 경우 Composition 또는 Compound Component 패턴을 적용합니다.

---