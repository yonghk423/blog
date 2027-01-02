# Yonghee Blog

Next.js portfolio + Sanity CMS blog.

## SEO

검색·공유·사이트맵 설정은 [docs/seo.md](./docs/seo.md)를 참고한다.

## Setup

1. Copy `.env.example` to `.env.local` and fill in Sanity values.
2. Install dependencies:

```bash
npm install
cd studio && npm install
```

## Blog Portfolio Agent · Sheep

Set `OPENAI_API_KEY` in the server's `.env.local` and restart the development server to connect Sheep to GPT-6 Astra on `/portfolio`. Use a key from the `Blog Portfolio Agent` project with Responses API access. Keep it out of client variables and version control.

Cloud Run injects `OPENAI_API_KEY` at runtime from a pinned version of `blog-portfolio-openai` in Google Secret Manager. Only the runtime account needs access to the secret. To rotate the key, create a new version in Secret Manager and update the version in `.github/workflows/deploy-blog.yml`.

The assistant sends the current question, the preceding question and answer, the selected project ID and public portfolio summaries to OpenAI. It requests `gpt-6-astra` on Flex with low reasoning effort, `store: false` and up to 512 output tokens. The only allowed action displays a portfolio entry. The CRT displays `로컬 검색` when the key is absent or a request fails. It never retries on a more expensive tier.

Each server process permits up to six upstream requests per visitor IP per minute and 100 total per hour. These counters reset on restart and are independent across instances. For public deployments, enforce shared limits at the gateway.

## Develop

Terminal 1 — site:

```bash
npm run dev
```

Terminal 2 — Sanity Studio:

```bash
npm run studio
```

- Site: http://localhost:3000
- Studio (local): http://localhost:3333
- Studio (deployed): https://yonghee-blog.sanity.studio

## Sanity

- Project: **Yonghee Blog**
- Project ID: `757pylzv`
- Dataset: `production`
- Manage: https://www.sanity.io/manage/project/757pylzv

Schema lives in `studio/schemaTypes`. After schema changes:

```bash
cd studio && npx sanity schema deploy
```
