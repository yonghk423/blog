import {readFile} from "node:fs/promises"
import path from "node:path"
import type {ReactNode} from "react"
import Image from "next/image"
import Link from "next/link"
import {marked} from "marked"
import {ProjectSidebar, type ProjectNavItem} from "@/components/project-sidebar"
import {villageChapter, villagePath} from "@/lib/projects"
import {pageMetadata} from "@/lib/seo"
import {sanityFetch} from "@/sanity/lib/live"
import {PROJECTS_NAV_QUERY} from "@/sanity/queries"
import {Idle, Memory, Overview, Pairs, Timeline, Visits} from "./charts"
import {measurements} from "./measurements"
import styles from "./article.module.css"
import chart from "./charts.module.css"

export const metadata = pageMetadata({
  title: villageChapter.title,
  description: "Daylight의 Village 첫 화면이 341ms 빨라진 이유를 요청 순서로 추적했다. 조건부 사전 로딩 전후의 진입·복귀 시간과 미방문 시 메모리 비용도 비교했다.",
  path: villagePath,
  type: "article",
})

const sections = ["문제 분석", "접근법", "구현 요구사항", "측정 결과", "아쉬운 점"]
const figures = villagePath + "/figures/"
const data = villagePath + "/data/"
const read = (name: string) => readFile(path.join(process.cwd(), "docs/daylight/village-webview", name), "utf8")

// Only the two repository-owned Markdown files are parsed here.
function Text({source}: {source: string}) {
  const html = marked.parse(source, {async: false})
    .replace(/<h2>(\d)\. /g, '<h2 id="section-$1">$1. ')
    .replaceAll('<a href="data/', '<a download href="' + data)
    .replaceAll('<table>', '<div class="' + styles.scroll + '" tabindex="0" role="region" aria-label="측정표"><table>')
    .replaceAll('</table>', '</table></div>')
  return <div dangerouslySetInnerHTML={{__html: html}} />
}

function Appendix({source}: {source: string}) {
  const parts = source.trim().split(/^## /m).slice(1)
  const sources = parts.pop()!
  return <section id="appendix" className={styles.appendix}>
    <h2>부록 · 측정 자료와 회차별 기록</h2>
    <Text source={sources.slice(sources.indexOf("\n"))} />
    {parts.map(section => {
      const [title, ...body] = section.split("\n")
      return <details key={title}><summary>{title}</summary><Text source={body.join("\n")} /></details>
    })}
    <a href="#top">글 처음으로 ↑</a>
  </section>
}

function Figure({title, file, csv, children}: {
  title: string; file?: string; csv: string; children: ReactNode
}) {
  return <figure aria-label={title} className={chart.figure}>
    <figcaption className={chart.heading}><b>{title}</b></figcaption>
    {children}
    <div className={chart.foot}>
      <a href={data + csv + ".csv"} download>측정값 CSV ↓</a>
      {file && <a href={figures + file} target="_blank" rel="noreferrer">원본 그림 ↗</a>}
    </div>
  </figure>
}

function LoaderPreview() {
  return <figure className={styles.preview}>
    <div>
      <video controls playsInline muted preload="none" poster={figures + "ios-loading.png"}
        aria-label="테스트 진행률로 재생한 iOS 로딩 화면" src={figures + "ios-loading.mp4"} />
      <Image unoptimized src={figures + "village-web.png"} width={780} height={1688} alt="웹 로딩 화면" />
    </div>
    <figcaption>왼쪽은 iOS 시뮬레이터 녹화, 오른쪽은 웹 캡처다. 녹화에는 동작 확인용 진행률을 사용했다.</figcaption>
  </figure>
}

export default async function VillageArticle() {
  const [source, appendix, m, {data: projects}] = await Promise.all([
    read("article.md"), read("appendix.md"), measurements(), sanityFetch({query: PROJECTS_NAV_QUERY}),
  ])
  const tabs = ["첫 진입", "서재에서 복귀"]
  const full = ["지연 로딩", "전체 사전 로딩"]
  const warm = ["끔", "켬"]
  const charts: Record<string, [string, string, ReactNode]> = {
    "01-loader.png": ["로딩 표시를 통일하기 전과 후", "01-loading", <Timeline key="loading" loader series={m.loading} />],
    "02-requests.png": ["첫 목록 요청과 자바스크립트 응답 순서", "02-startup", <Timeline key="requests" series={m.requests} />],
    "04-village.png": ["첫 화면 표시 시간 · 10쌍", "02-startup",
      <Pairs key="startup" series={m.startup} labels={["Village", "서재 자동 검색", "둘러보기"]} names={["최적화 전", "최적화 후"]} />],
    "05-tabs.png": ["전체 사전 로딩 · 터치 후 대기 시간", "03-tabs",
      <Pairs key="full" series={m.full} labels={tabs} names={full} />],
    "06-memory.png": ["전체 사전 로딩 · 메모리 사용량", "03-tabs", <Memory key="full-memory" rows={m.fullMemory} names={full} />],
    "07-conditional.png": ["방문 기록에 따른 WebView 생성 시점", "04-conditional", <Visits key="visits" rows={m.visits} />],
    "09-conditional-tap.png": ["조건부 사전 로딩 · 터치 후 대기 시간", "07-conditional-tabs",
      <Pairs key="warm" series={m.warm} labels={tabs} names={warm} />],
    "10-conditional-memory.png": ["조건부 사전 로딩 · 메모리 사용량", "07-conditional-tabs", <Memory key="warm-memory" rows={m.warmMemory} names={warm} />],
    "11-conditional-idle.png": ["Village를 열지 않은 15회 · 홈 체류 중 메모리", "08-conditional-idle", <Idle key="idle" rows={m.idle} />],
  }
  const blocks = source.replace(/^# .*\n/, "").split(/^(<!-- [\w-]+ -->|!\[.*?\]\(figures\/.*?\.png\))$/m)
  return <main className="about" id="top">
    <ProjectSidebar projects={(projects as ProjectNavItem[] | null) ?? []} activeSlug="daylight" activeChapter={villageChapter.slug} />
    <div className="about-content">
      <article className={`project-page ${styles.article}`}>
        <p className="project-page__back"><Link href="/about">← About</Link>　/　Daylight</p>
        <h1 className="project-page__title">{villageChapter.title}</h1>
        <div className={`project-page__body ${styles.body}`}>
          {blocks.map((block, i) => {
            if (block === "<!-- overview -->") return <Figure key={i} title="화면별 렌더링 시간" csv="02-startup">
              <Overview series={m.overview} />
            </Figure>
            if (block === "<!-- loader-preview -->") return <LoaderPreview key={i} />
            if (block === "<!-- contents -->") return <nav className={styles.contents} aria-label="글 목차" key={i}>
              {sections.map((text, n) => <a key={text} href={"#section-" + (n + 1)}>{n + 1}. {text}</a>)}
              <a href="#appendix">측정 자료 ↓</a>
            </nav>
            const image = block.match(/^!\[(.*?)\]\(figures\/(.*?\.png)\)$/)
            if (!image) return <Text key={i} source={block} />
            const [, alt, file] = image
            const plot = charts[file]
            if (plot) return <Figure key={file} file={file} title={plot[0]} csv={plot[1]}>{plot[2]}</Figure>
            const tab = file === "00-village.png"
            return <a key={file} href={figures + file} target="_blank" rel="noreferrer" className={styles.diagram}>
              <Image unoptimized src={figures + file} alt={alt} width={tab ? 164 : 1920}
                height={tab ? 117 : file === "03-rule.png" ? 1384 : 1330} />
            </a>
          })}
          <Appendix source={appendix} />
        </div>
      </article>
    </div>
  </main>
}
