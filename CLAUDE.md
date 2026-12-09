# 개인 블로그

개발 외의 생각·느낀 점을 사진 + 제목으로 기록하는 개인 블로그. Velog·GitHub는 링크만 둔다.
기획과 단계별 진행 상황은 @PLAN.md 를 본다. 한 단계가 끝나면 PLAN.md 체크박스를 갱신한다.

## 스택
- Astro (정적 출력, `output: 'static'`) + TypeScript (strict)
- Tailwind CSS
- 배포: Vercel (GitHub 연동 자동 배포)

## 명령어
- `npm run dev` — 로컬 개발 서버 (http://localhost:4321)
- `npm run build` — 프로덕션 빌드. 작업을 끝냈다고 말하기 전에 반드시 실행해서 통과 확인
- `npm run preview` — 빌드 결과 미리보기

## 구조
```
src/
  content.config.ts        # Content Collections 정의 (posts)
  content/posts/<slug>/    # 글 하나 = 폴더 하나 (index.md + 사진)
  lib/posts.ts             # 글 목록(최신순, draft 제외)·날짜 표시
  components/              # PostList, Header(메뉴: 홈·소개), Footer
  layouts/BaseLayout.astro
  pages/                   # index(글 목록·검색·페이지), posts/[slug](글 상세), about(소개)
astro.config.mjs           # site(배포 주소, OG용), Tailwind, /posts → / 리다이렉트
public/                    # favicon.svg·ico, apple-touch-icon.png, og-default.png(홈·소개 미리보기)
```

## 규칙
- 새 npm 패키지를 추가하기 전에 이유와 함께 먼저 물어본다
- 서버·DB·로그인 기능을 만들지 않는다 (PLAN.md의 "하지 않을 것" 참고)
- 사진은 `astro:assets`의 `<Image />`로 렌더링하고 `alt`를 항상 넣는다
- 외부 링크는 `target="_blank" rel="noopener noreferrer"`
- `draft: true` 글은 프로덕션 빌드에서 제외
- 모바일 우선. 375px 폭에서 먼저 확인
- UI 텍스트는 한국어
- 한 번에 한 단계씩 진행하고, 큰 변경 전에는 계획을 먼저 보여준다

## 커밋
- 단계 하나가 끝날 때마다 커밋. 메시지는 한국어, `feat: 글 목록 페이지 추가` 형식
