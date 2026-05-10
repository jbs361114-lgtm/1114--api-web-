# 전주시 분리수거함 위치 정보 서비스

- **학번**: 1114
- **이름**: 이상건

---

## 프로젝트 소개

전주시 공공데이터 API를 활용하여 전주시 내 분리수거함 위치를 지도 위에 표시하는 웹 서비스입니다.
OpenStreetMap 기반의 Leaflet 지도를 사용하며, 목록 검색 및 마커 클릭 기능을 제공합니다.

---

## 파일 구조

```
├── index.html   ← 페이지 구조 (HTML)
├── style.css    ← 디자인 스타일
├── app.js       ← 지도·API 로직
└── README.md    ← 프로젝트 설명
```

---

## 주요 기능

| 기능 | 설명 |
|------|------|
| 지도 표시 | 전주시청 중심 OpenStreetMap 기반 지도 |
| 마커 표시 | 분리수거함 위치를 ♻ 아이콘 마커로 표시 |
| 마커 클릭 | 클릭 시 주소·종류 팝업 + 목록 하이라이트 |
| 목록 패널 | 좌측 사이드 패널에 전체 목록 표시 |
| 검색 필터 | 주소 또는 수거함 종류로 실시간 검색 |
| 통계 표시 | 전체/표시 중 개수 실시간 표시 |
| 폴백 처리 | API 실패 시 샘플 데이터 자동 표시 |

---

## 사용 API

- **서비스명**: 전주시 분리수거함 조회서비스
- **엔드포인트**: `https://openapi.jeonju.go.kr/rest/recyclingbin/getRecyclingbinList`
- **인증키**: 전주시 공공데이터포털 발급 키 사용

### 주요 응답 필드

| 필드명  | 설명 |
|---------|------|
| `posy`  | 위도 (latitude) |
| `posx`  | 경도 (longitude) |
| `address` | 주소 |
| `crate` | 분리수거함 종류 |

---

## 실행 방법

### VS Code Live Server (권장)

1. VS Code에서 **Live Server** 확장 프로그램 설치
2. `index.html` 파일을 열고 우클릭 → **"Open with Live Server"** 클릭
3. 브라우저에서 자동으로 열림

### 로컬 간단 서버 (터미널)

```bash
# Python 3
python -m http.server 5500

# Node.js (npx)
npx serve .
```

---

## 주의사항

> ⚠️ 브라우저에서 직접 `index.html`을 파일로 열면 CORS 오류로 API 호출이 실패할 수 있습니다.
> 반드시 **Live Server** 또는 로컬 웹 서버를 통해 실행하세요.
>
> API 호출이 실패할 경우 자동으로 **샘플 데이터**가 표시됩니다.

---

## 기술 스택

- **HTML5 / CSS3 / Vanilla JavaScript**
- **Leaflet.js** v1.9.4 — 오픈소스 지도 라이브러리
- **OpenStreetMap** — 무료 지도 타일
- **전주시 공공데이터 API**
- **allorigins.win** — CORS 프록시 (개발용)
