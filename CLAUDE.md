# 개인 블로그

개발 외의 생각·느낀 점을 사진 + 제목으로 기록하는 개인 블로그. Velog·네이버 글도 모아 보여준다.
기획과 단계별 진행 상황은 @PLAN.md 를 본다. 한 단계가 끝나면 PLAN.md 체크박스를 갱신한다.

## 스택
- Astro (정적 출력, `output: 'static'`) + TypeScript (strict)
- Tailwind CSS
- 배포: Vercel (GitHub 연동 자동 배포)
- 자동화: GitHub Actions (RSS 수집 크론)

## 명령어
- `npm run dev` — 로컬 개발 서버 (http://localhost:4321)
- `npm run build` — 프로덕션 빌드. 작업을 끝냈다고 말하기 전에 반드시 실행해서 통과 확인
- `npm run preview` — 빌드 결과 미리보기
- `npm run fetch-feeds` — 외부 글 RSS 수집 (Node 22.18+가 .ts를 바로 실행, tsx 불필요)
- `npm run backfill-feeds` — 외부 글 전체 목록 1회 백필 (RSS 범위 밖 옛날 글용, 비공식 API라 자동화에 넣지 않음)

## 구조
```
src/
  content.config.ts        # Content Collections 정의 (posts, activities)
  content/posts/<slug>/    # 글 하나 = 폴더 하나 (index.md + 사진)
  content/activities.yaml  # 활동 타임라인
  data/external-posts.json # RSS로 모은 외부 글 (스크립트가 관리, 손으로 수정 X)
  components/              # PostList, ExternalPostList, SectionHeader, Header 등
  layouts/BaseLayout.astro
  pages/                   # index, posts/index, posts/[slug], about
scripts/fetch-feeds.ts     # RSS 수집·병합
scripts/backfill-feeds.ts  # 전체 글 1회 백필 (손으로 실행)
scripts/lib/external-store.ts # 위 두 스크립트 공용 JSON 읽기·저장
.github/workflows/         # fetch-feeds.yml
```

## 규칙
- 새 npm 패키지를 추가하기 전에 이유와 함께 먼저 물어본다
- 서버·DB·로그인 기능을 만들지 않는다 (PLAN.md의 "하지 않을 것" 참고)
- 사진은 `astro:assets`의 `<Image />`로 렌더링하고 `alt`를 항상 넣는다
- 외부 글 링크는 `target="_blank" rel="noopener noreferrer"`
- `draft: true` 글은 프로덕션 빌드에서 제외
- RSS 수집은 기존 JSON과 `id` 기준으로 병합한다. 절대 덮어쓰지 않는다
- RSS 요청 실패 시 스크립트는 기존 데이터를 그대로 두고 경고만 출력한다
- 모바일 우선. 375px 폭에서 먼저 확인
- UI 텍스트는 한국어
- 한 번에 한 단계씩 진행하고, 큰 변경 전에는 계획을 먼저 보여준다

## 커밋
- 단계 하나가 끝날 때마다 커밋. 메시지는 한국어, `feat: 글 목록 페이지 추가` 형식