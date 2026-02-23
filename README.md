# AIOD Learning MVP

초6~중1 학습자를 위한 AI 학습 지원 웹앱입니다. AI 답변 과의존을 줄이기 위해 로그 기반 운영 지표(ODI/COI/CDI)와 실시간 개입 규칙을 제공합니다.

## 실행 방법

```bash
npm install
npm run dev
```

- 홈: `http://localhost:3000/`
- 학습: `http://localhost:3000/learn`
- 대시보드: `http://localhost:3000/dashboard`

## Gemini API Key 안내

1. Gemini API Key를 발급받습니다.
2. 홈 화면에서 API Key를 입력합니다.
3. 저장 방식을 선택합니다.
   - **세션만**: `sessionStorage` (탭 종료 시 삭제)
   - **이 기기에 저장**: `localStorage` (기기에 남음)

## 모드 설명

### 1) Client-direct 모드
브라우저에서 `@google/generative-ai`로 직접 Gemini를 호출합니다.
- 장점: 구현 단순
- 주의: API 키가 브라우저 실행 문맥에서 사용됨

### 2) Proxy 모드 (`/api/gemini`)
클라이언트가 요청 헤더(`x-gemini-api-key`)에 키를 담아 Next.js Route Handler로 전달합니다.
서버는 키를 **저장하지 않고 요청 처리 중에만 사용 후 폐기**합니다.
- 장점: 에러 메시지 표준화, 클라이언트 코드 단순화
- 구현된 에러 처리: 401(키 누락/오류), 429(쿼터), 5xx(일반 오류)

## MVP 기능

- 로그 스키마 저장 (`localStorage`)
- ODI/COI/CDI 계산 모듈 (`lib/metrics.ts`)
- 개입 규칙 엔진 (`lib/interventions.ts`)
- 학습 화면 단계 진행 + AI 패널 (기본 접힘)
- 무-AI 퀴즈(3문항)
- 대시보드(최근 이동평균 지표 + 개입 기록)

## 테스트

```bash
npm run test
```

- metrics 유닛 테스트
- interventions 유닛 테스트
- `/api/gemini` 프록시 에러 케이스 테스트(키 누락/잘못된 키/429)
