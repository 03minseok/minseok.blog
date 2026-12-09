# 개인 블로그 기획 메모

## 한 줄 소개
개발 이야기가 아닌, 그때그때의 생각과 느낀 점을 사진 한 장과 제목으로 남기는 개인 블로그.
Velog·네이버 블로그에 쓴 글도 한곳에서 모아 보고, 누르면 원문으로 이동한다.

## 목표
- 글 하나를 쓰는 데 1분이면 끝날 만큼 가볍게 쓴다 (제목 + 사진 + 선택 캡션)
- 흩어져 있는 내 글(Velog, 네이버)을 한 화면에서 볼 수 있게 한다
- 운영 비용 0원 (도메인 제외)

## 페이지 구성
| 메뉴 | 경로 | 내용 |
|---|---|---|
| 홈 | `/` | 최근 글(이 블로그 6개, 한 줄 목록·사진 왼쪽) + 외부 글(최근 5개). 섹션 제목 우상단 "더보기 →"로 작성글의 해당 탭 이동 |
| 작성글 | `/posts` | 탭: 전체 / 이 블로그 / 외부 (`?filter=mine|external`). **전체**: 섹션마다 최근 10개 + "더보기 →"(검색·페이지 없음). **이 블로그·외부**: 검색 + 10개씩 페이지네이션 (이 블로그: 제목·캡션·장소, 외부: 제목·출처 검색). 외부 글은 제목 옆 작은 출처 표시, 누르면 원문 새 탭. 상태는 `?q=…&page=…`로 URL에 남김 (브라우저에서 처리) |
| 글 상세 | `/posts/[slug]` | 이 블로그 글만 해당. 사진, 제목, 날짜, 캡션 |
| 활동 | `/about` | 자기소개 + 활동·수상·프로젝트 타임라인 |

## 데이터

### 이 블로그 글 — `src/content/posts/<slug>/index.md`
글 폴더 안에 사진을 같이 둔다 (Astro 이미지 최적화를 쓰기 위해).

```yaml
---
title: 겨울 첫 출근길          # 필수
date: 2026-12-09             # 필수
image: ./cover.jpg           # 필수, 대표 사진
imageAlt: 눈 덮인 정류장        # 선택, 접근성용
caption: 생각보다 덜 추웠다.     # 선택, 한두 줄
place: 서울시립대 정문          # 선택, 나중에 지도 기능용
draft: false                 # 선택, true면 배포에서 제외
---
```
본문(마크다운)은 비워둬도 된다. 쓰면 상세 페이지 캡션 아래에 보여준다.

### 외부 글 — `src/data/external-posts.json`
GitHub Actions가 하루 한 번 RSS를 읽어 **병합**한다 (덮어쓰기 금지: RSS엔 최근 글 일부만 있음).

```json
[
  {
    "id": "velog:https://velog.io/@03minseok/xxx",
    "source": "velog",
    "title": "글 제목",
    "url": "https://velog.io/@03minseok/xxx",
    "publishedAt": "2026-12-01T09:00:00.000Z",
    "thumbnail": "https://... (없으면 null)"
  }
]
```

- Velog RSS: `https://v2.velog.io/rss/@03minseok`
- 네이버 RSS: `https://rss.blog.naver.com/<NAVER_ID>.xml` (글 설정에서 '외부 보내기 허용' 필요)
- 썸네일: RSS `description` HTML 안의 첫 번째 `<img src>`를 뽑고, 없으면 `null` → 출처별 기본 카드 디자인

### 활동 — `src/content/activities.yaml`
```yaml
- id: urban-map-2024
  date: 2024-11
  title: URBAN MAP & ARCHIVING 금상
  category: 수상          # 수상 / 프로젝트 / 활동
  description: 서울 동북권 상권 군집분석
  link: null
```

## 하지 않을 것 (MVP 범위 밖)
- 댓글, 좋아요, 로그인
- DB, 백엔드 서버
- 태그 시스템, 전문(본문) 검색 — 검색은 외부 글 제목 검색만 브라우저에서 한다
- 다국어

## 단계별 계획
- [x] **1단계 — 뼈대**: Astro + Tailwind 초기화, 공통 레이아웃(헤더 메뉴 3개, 푸터), 빈 페이지 3개
- [x] **2단계 — 내 글**: Content Collection 설정, 카드 컴포넌트, 목록·상세 페이지, 샘플 글 2개
- [x] **3단계 — 배포**: GitHub 푸시 → Vercel 연결, 배포 URL 확인
- [x] **4단계 — 외부 글**: RSS 수집 스크립트(`scripts/fetch-feeds.ts`, `npm run fetch-feeds`), 홈·목록에 외부 글 섹션, 출처 표시, 새 탭 열기
- [ ] **5단계 — 자동화**: GitHub Actions 크론(하루 1회) → 변경 시 커밋 → 자동 재배포
- [ ] **6단계 — 활동 페이지**: activities.yaml 타임라인
- [ ] **7단계 — 마무리**: OG 메타태그(카톡 미리보기), 파비콘, 404, Lighthouse 점검
- [ ] **이후 (선택)**: Keystatic 관리자 화면(폰으로 글쓰기), 사진 여러 장, 장소 지도, 방문 통계

## 디자인 방향
- 미니멀, 여백 많이, 사진이 주인공
- 모바일 우선 (폰에서 보는 경우가 대부분)
- 이 블로그 글: 한 줄에 하나, 왼쪽에 사진(4:3 썸네일) + 오른쪽에 제목·캡션 한 줄·날짜
- 외부 글: 사진 없이 제목 + 작은 출처 표시(velog/naver) + 날짜 한 줄 목록. 썸네일은 JSON에 모아두기만 함 (네이버 썸네일은 쓰려면 `referrerpolicy="no-referrer"` 필요)
- 폰트: Pretendard