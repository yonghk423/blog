import Image from "next/image"
import growthDashboard from "@/assets/portfolio/ai-growth-agent.png"
import {ProjectOverview} from "@/components/project-overview"
import {automations, type AutomationId, type AutomationSlug} from "./automations"
import {CompanyPanel} from "./company-panel"
import styles from "./automation.module.css"

type Article = {
  intro: string
  steps: [string, string, string]
  heading: string
  body: string
  more?: {heading: string; body: string}[]
}

// Only the selected article is rendered into the portfolio page.
const articles: Record<AutomationSlug, Article> = {
  "daily-briefing": {
    intro:
      "웹 방문자는 줄었는데 검색 클릭은 늘었다면 어디부터 살펴봐야 할까요? 매일 오전 9시에 앱·웹 이용 지표와 검색 지표를 한 화면에 모으고, 데이터마다 집계가 끝난 날짜를 함께 표시했어요.",
    steps: [
      "GA4에서 앱과 웹의 사용자 지표를, Search Console에서 검색 노출과 클릭을 가져와요.",
      "각 지표의 마지막 집계일을 기준으로 최근 7일과 직전 7일의 증감을 계산해요.",
      "AI가 눈에 띄는 변화와 추가 확인이 필요한 항목을 구분해 정리해요.",
    ],
    heading: "두 지표의 방향이 다를 때 먼저 보는 것",
    body: "위 화면에서 웹 활성 사용자는 12월 23일부터 29일까지, 검색 클릭은 21일부터 27일까지 집계됐어요. 같은 7일을 선택해도 기준일이 이틀 달라요. 그래서 두 지표를 함께 해석할 때는 먼저 날짜를 맞추고, 검색과 직접 방문, 추천 링크 등 유입 경로별로 변화를 살펴봐요.",
    more: [
      {
        heading: "하루 세 번, 작업별로 실행 시간 나누기",
        body: "개인 컴퓨터가 꺼져 있어도 매일 실행할 수 있도록 n8n Cloud를 포함한 예약 실행 방식을 검토했어요. 현재는 Vercel Cron이 한국 시간으로 오전 9시에 리포트 생성, 오후 7시 30분에 추가 조사, 오후 8시에 전략 수립을 담당하는 API를 각각 호출해요.",
      },
    ],
  },
  "agent-tools": {
    intro:
      "아침 리포트에서 같은 폭의 하락이 보여도 원인을 좁히는 방법은 달라요. 특정 앱 버전의 문제인지, 검색 유입이 줄었는지에 따라 살펴볼 데이터가 달라지니까요. 오후 7시 30분에는 에이전트가 그날 필요한 조사 도구를 직접 고르게 했어요.",
    steps: [
      "목표와 실제 지표의 차이, 최근 실험과 오류를 함께 읽어요.",
      "진입 페이지, 국가, 기기, 앱 버전 등을 살피는 도구 8개 중 최대 3개를 선택해요.",
      "선택한 도구를 실행하고 관측값과 다음에 확인할 가설을 기록해요.",
    ],
    heading: "도구를 고른 뒤에도 판단을 보류할 수 있어요",
    body: "검색 클릭이 줄었다면 먼저 국가별 차이를 살피고, 관련 페이지와 사이트맵이 정상적으로 열리는지 점검할 수 있어요. 조회 결과가 비어 있으면 수집 상태부터 확인해요. 이 조사 기록을 오후 8시 전략 수립 단계에 전달해 다음 작업을 정해요.",
  },
  "search-analysis": {
    intro:
      "가이드가 검색 결과에 자주 보여도 AI 답변에서 인용되는지는 따로 확인해야 해요. 일반 검색에서 어떤 질문이 방문으로 이어지는지 살펴보는 SEO 분석과, 생성형 검색에서 가이드가 어떻게 노출되는지 점검하는 GEO 분석을 구분했어요.",
    steps: [
      "Search Console에서 검색어별 노출·클릭과 실제 유입 페이지를 대조해 보강할 질문을 골라요.",
      "MCP 도구로 사이트 접근 상태와 Google AI 검색의 노출·클릭 데이터를 각각 확인해요.",
      "Codex가 에이전트의 제안을 읽고 실제 앱 동작과 대조한 뒤 Sanity에 언어별 가이드를 반영해요.",
    ],
    heading: "MCP로 무엇을 확인할까?",
    body: "모델이 같은 기준으로 점검을 반복할 수 있도록 읽기 전용 MCP 서버에 도구 세 개를 만들었어요. 첫 번째는 네 언어의 사이트맵, 크롤러 접근 설정, 앱의 구조화 데이터(JSON-LD)를 검사해요. 두 번째는 Search Console에서 AI 개요와 AI 모드로 구분된 데이터만 조회해요. 세 번째는 두 결과를 일일 리포트로 묶어요.",
    more: [
      {
        heading: "AI 검색 데이터가 비어 있다면",
        body: "AI 전용 데이터가 없는 날은 ‘미측정’으로 남겨요. 일반 검색 클릭이 늘거나 크롤러가 페이지에 접근할 수 있다는 사실만으로는 AI가 그 페이지를 인용했는지 알 수 없어요. 실제 추천과 출처 링크는 같은 질문을 반복해서 확인하고 따로 기록해요.",
      },
      {
        heading: "사진에 찍힌 날짜를 숨기려면 어디를 눌러야 할까?",
        body: "사진 일기 가이드를 보강할 때는 앱 편집기에서 날짜를 선택하고 변경 결과를 미리 본 뒤 표시를 끄는 과정을 확인했어요. 기존 주소를 유지하면서 한국어·영어·일본어·번체 중국어 가이드에 각 언어의 화면 문구와 조작 순서를 반영했어요.",
      },
    ],
  },
  "search-follow-up": {
    intro:
      "에이전트가 첫 문단에 답을 추가하자고 제안했는데 실제로는 제목만 바뀌었다면, 작업 완료 기록만으로는 차이를 찾기 어려워요. 그래서 실행 여부, 공개된 글의 변경 내용, 이후 검색 성과를 따로 확인했어요.",
    steps: [
      "수정 전후에 Sanity에서 공개된 가이드를 읽고 언어별 제목·설명, 첫 문단, 본문, 링크를 비교해요.",
      "제안한 항목과 실제로 바뀐 항목을 대조해 일치, 부분 일치, 불일치, 확인 불가로 구분해요.",
      "실행과 변경이 확인된 페이지의 검색 클릭 수를 수정 전후 7일과 28일 단위로 비교해요.",
    ],
    heading: "제목만 바뀌어도 첫 문단이 수정됐다고 볼 수 있을까?",
    body: "본문에서 공백을 정리한 뒤 제목과 첫 문단, 전체 본문을 각각 해시값으로 저장해요. 첫 문단을 보강하는 작업이라면 첫 문단의 해시값이 바뀌고 내용이 채워졌는지 확인해요. 관련 글을 연결하는 작업이라면 실제 본문에서 새 링크의 대상 주소를 찾아요. 공개 원문을 읽지 못하면 검증 결과를 보류해요.",
    more: [
      {
        heading: "다음 실험을 멈추는 기준",
        body: "페이지별 표본이 부족하거나 비교 기간이 겹치면 효과 판단을 미뤄요. 같은 유형의 작업에서 최근 두 번 연속 검색 클릭이 줄면 다음 수정을 보류하고 원인을 다시 조사해요. 이 결과는 다음 날 에이전트가 조사할 항목을 고를 때 사용해요.",
      },
    ],
  },
  "on-device": {
    intro:
      "참고 사진에서 대표 색상만 뽑으면 잎사귀의 부드러운 곡선과 건물의 또렷한 모서리를 UI에 반영하기 어려워요. 사진에서 색과 함께 형태와 질감을 읽고, 버튼과 카드에 쓸 수 있는 수치로 변환하는 작은 신경망을 만들었어요.",
    steps: [
      "사진의 긴 변을 최대 96px로 줄이고 두 가지 크기에서 명암과 방향 등 특징 48개를 추출해요.",
      "은닉 유닛 40개를 둔 신경망이 곡선, 디테일 밀도, 경계의 부드러움, 입자감, 윤곽선 강도를 추정해요.",
      "추정값과 색상 팔레트를 조합해 모서리 반경, 선 굵기, 간격 등의 공통 값을 만들어요.",
    ],
    heading: "사진에 뚜렷한 경계가 없을 때",
    body: "하늘처럼 경계가 적은 사진은 모서리 모양을 추정할 단서가 부족해요. 이때 추정값을 중간값 쪽으로 보정해 한 가지 특징이 전체 테마를 좌우하지 않게 했어요. 기본 모드에서는 원본 사진을 외부에 보내지 않고 플러그인 안에서 분석을 끝내요.",
  },
  "design-system": {
    intro:
      "Figma에서 버튼을 만든 뒤 개발 화면에서 반경과 간격을 다시 입력하면 두 결과가 조금씩 달라져요. 사진 한 장을 분석한 값으로 편집 가능한 Figma 컴포넌트와 개발용 CSS를 함께 생성하도록 했어요.",
    steps: [
      "색상, 글자 크기, 간격, 반경 등 161개 토큰을 한 테마로 묶어요.",
      "사진별 변수 컬렉션을 만들고 Auto Layout과 Variants를 적용한 컴포넌트에 연결해요.",
      "같은 값을 CSS와 JSON으로 내보내고, 개발용 연결을 켜면 로컬 Storybook도 갱신해요.",
    ],
    heading: "사진 50장으로 생성 과정을 확인했어요",
    body: "테스트에서는 사진 50장으로 Figma 키트 50세트를 만들었어요. 한 세트당 컴포넌트 29개와 변수 161개가 생성돼 전체 생성 수는 각각 1,450개와 8,050개였어요. 개발용 Storybook에는 마지막으로 적용한 테마가 표시되고, 전송에 실패하면 Figma 키트를 다시 만들지 않고 테마만 재전송할 수 있어요.",
  },
  "store-screenshots": {
    intro:
      "앱 소개 이미지를 만들 때마다 화면별 제목, 배경, 기기 테두리를 반복해서 맞춰야 했어요. Moodframe에서 추출한 스타일을 여러 장에 함께 적용하고, 문구와 배치는 화면별로 조정할 수 있게 했어요.",
    steps: [
      "세로 앱 화면 1~10장을 선택해요. 참고 사진이 없으면 첫 화면에서 스타일을 읽어요.",
      "제목과 배경, 기기 테두리를 따로 편집할 수 있는 Figma 프레임을 만들어요.",
      "기기 규격과 언어를 정하고 미리보기를 PNG 파일로 묶어 저장해요.",
    ],
    heading: "한 번에 만드는 부분과 직접 편집하는 부분",
    body: "파일명과 추가 순서로 한국어·영어 제목 초안을 제안해요. 사용자는 화면에 맞춰 제목과 배치를 다듬을 수 있어요. Figma에서 세 장을 한 번에 생성해 확인했고, 이후 Figma에서 수정한 프레임은 그 안에서 다시 내보낼 수 있어요.",
  },
  "review-collection": {
    intro:
      "같은 종류의 앱도 국가마다 검색에 쓰는 단어가 달라요. 시장을 바꿀 때마다 검색어를 번역하고 스토어를 오가며 리뷰를 복사하던 과정을 한 번의 검색으로 연결했어요.",
    steps: [
      "42개 국가·지역 중 비교할 App Store 시장을 고르고 한국어 검색어를 입력해요.",
      "자주 쓰는 단어는 내장 사전에서 찾고, 나머지 검색어는 모델이 현지 표현으로 바꿔요.",
      "검색 결과에서 앱을 고르면 Supabase Edge Functions가 해당 시장의 리뷰를 가져와요.",
    ],
    heading: "다이어리 앱 5개로 시작한 수집 실험",
    body: "처음에는 n8n 웹훅으로 검색 요청을 받아 App Store에서 리뷰를 가져오고 작성자 정보를 제거했어요. 다이어리 앱 후보 181개 중 5개를 골라 앱마다 20건씩, 총 100건을 수집해 기기에서 분석했어요. 이후 수집 단계를 Supabase Edge Functions로 옮겨 개인 컴퓨터를 켜 두지 않아도 웹에서 분석을 요청할 수 있게 했어요.",
  },
  "review-evidence": {
    intro:
      "리뷰 요약에서 어떤 기능이 불편하다는 의견을 발견해도, 출처를 모르면 맥락을 확인하려고 리뷰를 처음부터 다시 읽게 돼요. AI가 의견을 묶을 때 리뷰 번호와 원문 구절을 함께 반환하도록 했어요.",
    steps: [
      "한 번에 최대 20건을 분석하고 장점과 불편·기능 요청을 각각 최대 4개 주제로 묶어요.",
      "리뷰 번호가 유효하고 두 글자 이상의 인용문이 해당 입력에 그대로 포함됐는지 검사해요.",
      "같은 주제에서 중복된 리뷰 번호를 제거하고 근거가 남은 주제만 원문에 연결해요.",
    ],
    heading: "모델이 문장을 바꿔 썼다면?",
    body: "모델이 뜻을 살려 번역했더라도 원문과 일치하지 않는 구절은 검증에서 제외해요. 주제 이름은 한국어로 표시하고 원래 리뷰를 함께 볼 수 있게 했어요. 이 검사는 인용문의 출처를 확인하는 단계예요. 요약이 문맥에 맞는지는 연결된 리뷰를 읽고 판단할 수 있어요.",
  },
  "chatgpt-mcp": {
    intro:
      "여러 앱의 리뷰를 비교할 때마다 웹에서 분석 결과를 복사해 대화창으로 옮겨야 했어요. AppGist의 검색과 비교 기능을 MCP 도구로 제공해 ChatGPT 대화 안에서 같은 작업을 이어갈 수 있게 했어요.",
    steps: [
      "사용자가 OAuth로 AppGist 계정에 로그인하고 접근을 허용해요.",
      "앱과 국가 조합을 최대 6개까지 고르고 조합별로 최근 리뷰 10건 또는 20건을 요청해요.",
      "수집한 리뷰에서 장점과 개선 요청을 분류하고 검증된 근거와 함께 비교 결과를 돌려줘요.",
    ],
    heading: "같은 앱의 한국 리뷰와 일본 리뷰를 비교한다면",
    body: "같은 앱이라도 한국과 일본을 두 개의 비교 대상으로 구분해요. 두 시장에서 같은 수의 최신 리뷰를 요청하고, 실제로 수집된 표본 안에서 공통으로 언급된 기능과 한쪽에서만 나온 요청을 살펴볼 수 있어요.",
  },
}

export function AutomationPanel({project, active}: {project: AutomationId; active: number}) {
  const {description, tech, chapters} = automations[project]
  const chapter = chapters[active]
  const article = articles[chapter.slug]
  return (
    <CompanyPanel
      project={project}
      chapters={chapters}
      active={active}
      overview={<ProjectOverview summary={description} tech={[...tech]} />}
      target="workflow"
    >
      <div className={styles.body}>
        <p>{article.intro}</p>
        <figure id="workflow" className={styles.workflow} aria-label="작업 흐름">
          <ol>
            {chapter.flow.map((label, i) => (
              <li key={label}>
                <strong>
                  <span aria-hidden>0{i + 1}</span>
                  {label}
                </strong>
                {article.steps[i]}
              </li>
            ))}
          </ol>
          <figcaption>{chapter.result}</figcaption>
        </figure>
        {chapter.slug === "daily-briefing" && (
          <Image
            className={styles.dashboard}
            src={growthDashboard}
            sizes="(max-width: 800px) 92vw, (max-width: 1280px) 70vw, 900px"
            alt="7일 대시보드에서 웹 활성 사용자 203명은 이전 기간보다 60.35% 줄고 검색 클릭 9회는 80% 늘어난 모습"
          />
        )}
        <h4>{article.heading}</h4>
        <p>{article.body}</p>
        {article.more?.map(({heading, body}) => (
          <section key={heading}>
            <h4>{heading}</h4>
            <p>{body}</p>
          </section>
        ))}
      </div>
    </CompanyPanel>
  )
}
