import Image from "next/image"
import Link from "next/link"
import {pageMetadata} from "@/lib/seo"
import {daylightChapters} from "@/lib/projects"
import {ProjectSidebar, type ProjectNavItem} from "@/components/project-sidebar"
import {sanityFetch} from "@/sanity/lib/live"
import {PROJECTS_NAV_QUERY} from "@/sanity/queries"
import styles from "./page.module.css"

export const metadata = pageMetadata({
  title: "Daylight — 서비스와 기술 이야기",
  description: "사진과 글로 꾸미는 포토 다이어리 Daylight의 이미지·캐시 최적화, 기록 복구, RevenueCat 기반 Pro 구독 구현을 소개합니다.",
  path: "/projects/daylight",
  type: "article",
})

const cases = [
  {id: "images", no: "01", category: "IMAGE / OPTIMIZATION", title: "작게 보여줄 사진을,\n크게 읽을 필요는 없으니까.", summary: "원본 보존과 경량 미리보기를 분리한 이미지 파이프라인"},
  {id: "rendering", no: "02", category: "RENDERING / OPTIMIZATION", title: "긴 기록은 먼저 읽고,\n그림은 차근차근.", summary: "본문 초기화와 이미지 로딩을 분리하고 렌더링 범위 줄이기"},
  {id: "backup", no: "03", category: "DATA / RELIABILITY", title: "복구가 멈춰도,\n기록은 지켜져야 하니까.", summary: "검증과 롤백 저널로 설계한 날짜별 백업·복구"},
  {id: "subscription", no: "04", category: "PURCHASE / SUBSCRIPTION", title: "결제보다 중요한 건,\n권한을 정확히 돌려주는 일.", summary: "RevenueCat으로 연결한 구독 결제와 Pro 권한 상태"},
]

function Flow({steps}: {steps: string[]}) {
  return <ol className={styles.flow}>{steps.map((step, i) => <li key={step}><span>{String(i + 1).padStart(2, "0")}</span>{step}</li>)}</ol>
}

function Note({children}: {children: React.ReactNode}) {
  return <aside className={styles.note}><strong>검증과 범위</strong><p>{children}</p></aside>
}

export default async function DaylightPage() {
  const {data} = await sanityFetch({query: PROJECTS_NAV_QUERY})
  const projects = (data as ProjectNavItem[] | null)?.filter(item => item.slug && item.title) ?? []
  return <main className="about">
    <ProjectSidebar projects={projects} activeSlug="daylight" />
    <div className="about-content"><article className="project-page">
      <p className="project-page__back"><Link href="/about">← About</Link></p>
      <h1 className="project-page__title">Daylight</h1>
      <p className="project-page__summary">사진과 글로 하루를 기록하는 포토 다이어리입니다. 사진 한 장이 미리보기로 표시되는 순간부터 백업한 기록을 복구하기까지, 앱 안에서 일어나는 일을 살펴봅니다.</p>
      <p className="project-page__tech"><span className="project-page__tech-label">주요 기술:</span> Expo, React Native, TypeScript, Supabase, Google Drive</p>
      <div className={`project-page__body ${styles.page}`}>
    <nav className={styles.contents} aria-label="페이지 목차">
      <a href="#service">서비스</a><a href="#images">01 이미지 처리</a><a href="#cache">디스크·메모리</a><a href="#rendering">02 렌더링</a><a href="#backup">03 백업·복구</a><a href="#subscription">04 RevenueCat 구독</a>
    </nav>
    <section className={styles.service} id="service" aria-labelledby="service-title">
      <div className={styles.serviceText}><p className={styles.eyebrow}>THE SERVICE</p><h2 id="service-title">사진과 글로 꾸미는<br />나만의 다이어리.</h2><p>Daylight는 일상의 사진에 짧은 글을 더하고, 취향에 맞는 달력으로 하루하루를 돌아보는 포토 다이어리 앱입니다. 사진을 폴라로이드로 꾸미고, 필름과 색상·아이콘·작은 소품으로 나만의 페이지를 만듭니다.</p><dl className={styles.features}><div><dt>Diary</dt><dd>날짜별 글·사진, 계획과 이벤트 기록</dd></div><div><dt>Photo</dt><dd>사진 보정·필름, 월별 사진 모음</dd></div><div><dt>Calendar & Store</dt><dd>달력·일러스트 팩·다이어리 장식</dd></div><div><dt>Daylight Pro</dt><dd>RevenueCat을 통한 월간·연간 구독과 Pro 콘텐츠 이용</dd></div></dl></div>
      <div className={styles.screens}>{["ko-1", "ko-5", "ko-8"].map((name, i) => <figure key={name}><Image src={`/projects/daylight/${name}.webp`} width={600} height={1286} sizes="(max-width: 700px) 28vw, 180px" alt={["Daylight 다이어리 꾸미기 화면", "Daylight 사진 필름 편집 화면", "Daylight 달력과 소품 스토어 화면"][i]} priority={i === 0}/><figcaption>{["01 / DIARY", "02 / FILM", "03 / STORE"][i]}</figcaption></figure>)}</div>
    </section>

    <section className={styles.architecture} aria-labelledby="structure-title"><div><p className={styles.eyebrow}>UNDER THE SURFACE</p><h2 id="structure-title">한 장의 기록을 만드는 구조</h2></div><Flow steps={["Expo · React Native · TypeScript", "기기 내 기록과 사진 원본", "Supabase 에셋 다운로드 / Google Drive 수동 백업"]}/><p>화면은 Expo Router로 연결합니다. 사용자 기록과 사진, 다시 만들 수 있는 이미지 캐시, 다운로드한 장식 콘텐츠를 구분해 보관합니다. Supabase는 다운로드형 에셋을 제공하고, Google Drive는 사용자가 실행하는 백업을 담당합니다.</p></section>

    <section className={styles.subscriptionIntro} aria-labelledby="subscription-intro-title"><p className={styles.eyebrow}>A NEW WAY TO SUPPORT THE APP</p><h2 id="subscription-intro-title">꾸미기 경험은 구독으로,<br />구매 권한은 명확하게.</h2><p>Daylight는 유료 구독 <strong>Daylight Pro</strong>를 운영합니다. RevenueCat으로 App Store·Google Play 결제 흐름을 연결하고, 스토어 구매 결과를 앱의 Pro 이용 권한으로 반영합니다. 유료 필름과 일러스트 팩처럼 구독으로 제공하는 기능을 분리해 관리합니다.</p><p>앱에는 회원가입이나 로그인 화면이 없습니다. 대신 구독 SDK를 초기화할 때 Supabase 익명 Auth 세션을 만들고, 그 익명 사용자 ID를 RevenueCat의 App User ID로 사용합니다. 가격과 판매 가능 상품은 스토어 및 RevenueCat Offering 설정을 따라 표시됩니다.</p></section>

    <nav className={styles.caseNav} aria-label="기술 사례">{cases.map(c => <a href={`#${c.id}`} key={c.id}><span>{c.no} ↗</span><strong>{c.summary}</strong><small>{c.category}</small></a>)}</nav>

    <nav className="project-page__index" aria-label="Village 기술 글">
      {daylightChapters.map(({slug, title}) => (
        <Link key={slug} href={`/projects/daylight/${slug}`}>{title} ↗</Link>
      ))}
    </nav>

    <section id="images" className={styles.case} aria-labelledby="images-title"><CaseHead index={0}/>
      <div className={styles.metrics}><div><b>512<span>px</span></b><p>미리보기 최대 긴 변</p></div><div><b>400<span>pt</span></b><p>작은 뷰 판별 기준</p></div><div><b>32<span>MiB</span></b><p>미리보기 저장공간 정리 목표</p></div></div>
      <div className={styles.columns}><div><h3>문제</h3><p>작은 사진 카드 여러 장을 보여줄 때도 고해상도 원본을 읽으면, 화면에 필요한 크기보다 큰 이미지를 반복해서 디코딩하게 됩니다.</p></div><div><h3>선택</h3><p>원본은 Documents에 보존하고, 작은 화면에는 최대 512px·품질 0.88의 WebP 미리보기를 사용합니다. 실제 뷰의 긴 변이 400pt를 넘으면 원본을 사용합니다.</p></div></div>
      <Flow steps={["사진 원본 보존", "미리보기 생성 · 캐시", "작은 카드 → 미리보기", "큰 보기 · 편집 · 내보내기 → 원본"]}/>
      <h3>중복 작업과 메모리 부담을 함께 줄이기</h3><p>같은 사진의 동시 요청은 하나의 Promise를 공유하고, 신규 변환은 순차 처리합니다. 미리보기를 확인하는 동안 원본부터 읽지 않고 스켈레톤을 표시합니다. 캐시는 오래된 파일부터 정리하고, 변환 실패 시 원본으로 폴백합니다.</p>
      <details className={styles.detail}><summary>스토어 이미지에도 적용한 별도의 최적화 <span>＋</span></summary><p>내장 상품 이미지는 최대 768px로 디코딩한 ImageRef와 준비 Promise를 세션에서 공유해 탭 재진입 시 재사용합니다. 신규 소품 53종은 최대 208px 목록용 썸네일을 사용하며, 원본 전체를 메모리에 고정하지 않습니다. 다운로드 콘텐츠는 재생성 가능한 캐시와 구분해 보관합니다.</p></details>
      <Note>512px·400pt·32MiB는 구현 기준이며 성능 개선율이 아닙니다. 원본 업로드 사진 경로에 적용하며, 최초 저장에는 변환 비용이 추가됩니다. 32MiB는 정리 목표이고 절대 상한은 아닙니다. 실기기 표시 시간·메모리 측정은 추가 확인이 필요합니다.</Note>
    </section>

    <section id="cache" className={styles.case} aria-labelledby="cache-title">
      <p className={styles.eyebrow}>01 / DEEP DIVE · DISK & MEMORY</p>
      <h2 id="cache-title">파일을 남기는 것과,<br />메모리에 올리는 것은 다른 일.</h2>
      <p>이미지를 다시 다운로드하지 않는 것만으로 화면 표시 비용이 모두 사라지지는 않습니다. 디스크 파일을 읽고 픽셀로 디코딩하는 작업이 남기 때문에, Daylight는 저장 파일·네이티브 이미지 캐시·공유 디코딩 객체를 각각 관리합니다.</p>
      <div className={styles.tableWrap}><table className={styles.cacheTable}><caption>캐시와 사용자 데이터의 저장 정책</caption><thead><tr><th scope="col">대상</th><th scope="col">위치 · 기준</th><th scope="col">수명과 정리</th></tr></thead><tbody>
        <tr><th scope="row">네이티브 이미지 디스크 캐시</th><td>iOS · 50MiB</td><td>네이티브 만료·백그라운드 정리 시 목표 용량에 맞춰 회수</td></tr>
        <tr><th scope="row">네이티브 이미지 메모리 캐시</th><td>iOS · 32MiB / 최대 80개</td><td>디코딩한 이미지 재사용을 위한 네이티브 정책</td></tr>
        <tr><th scope="row">사진 미리보기</th><td>Caches/hero-previews-v1 · 32MiB</td><td>새 파일 저장 후 수정 시각이 오래된 파일부터 정리 · 원본에서 재생성</td></tr>
        <tr><th scope="row">공유 ImageRef</th><td>모듈 메모리 · 등록된 내장 상품 / 아이콘 / 질감</td><td>실행 세션 동안 유지 · 네이티브 캐시 예산과 별도인 객체</td></tr>
        <tr><th scope="row">사용자 사진 원본</th><td>Documents/hero-photos</td><td>사용자 데이터로 보존 · 미리보기 캐시 정리 대상에서 제외</td></tr>
        <tr><th scope="row">설치한 달력·소품</th><td>Documents의 콘텐츠 폴더</td><td>사용자가 설치한 콘텐츠 · 자동 이미지 캐시 정리와 분리</td></tr>
      </tbody></table></div>
      <div className={styles.columns}><div><h3>앱 시작 시 네이티브 정책 설정</h3><p>앱 부트스트랩에서 Expo Image의 configureCache를 호출합니다. 디스크 50MiB, 메모리 비용 32MiB, 이미지 수 80개를 iOS 정책으로 전달합니다. 구형 개발 클라이언트에서 API를 지원하지 않으면 예외를 처리하고 개발 로그를 남깁니다.</p></div><div><h3>이미지 출처에 맞춘 재사용</h3><p>다이어리의 로컬 사진과 다운로드한 달력 미리보기는 memory 캐시를 사용합니다. 원격 이미지는 memory-disk, 신규 소품의 공통 이미지 컴포넌트도 memory-disk를 사용합니다. 사진 표시 오류 후 재시도에는 캐시를 우회하는 경로가 있습니다.</p></div></div>
      <h3>작은 그림을 매번 새로 디코딩하지 않기</h3>
      <p>아이콘은 최대 144×144px로 미리 디코딩하고, 동시에 준비하는 작업은 6개로 제한합니다. 완성된 ImageRef를 모듈의 Map에 보관해 화면이 제거됐다 다시 만들어져도 재사용합니다. 종이·색상 질감 두 종류도 같은 방식으로 공유하고, 준비 요청이 겹치면 기존 Promise를 반환합니다.</p>
      <Flow steps={["앱 시작: 아이콘 · 질감 준비", "최대 2초의 준비 대기", "준비된 ImageRef 공유", "실패한 에셋은 일반 렌더링 경로"]}/>
      <p>준비가 지연돼 시작 화면에 계속 머무르지 않도록 아이콘·질감 준비 대기는 2초로 제한합니다. 이 제한은 해당 준비 조건을 해제하는 기준이며, 앱 전체 시작 시간이 2초라는 뜻은 아닙니다. 스토어 상품은 앱 시작이 아니라 해당 훅을 사용하는 첫 화면 진입 때 준비합니다.</p>
      <h3>Base64 대신 파일 URI로 설치 콘텐츠 관리</h3>
      <p>신규 네이티브 다이어리 소품은 Documents/diary-store-v2에 파일로 저장하고, 로컬 저장소에는 URI 메타데이터를 기록합니다. 임시 다운로드의 HTTP 상태·용량·MIME을 확인한 뒤 최종 경로로 이동하고, 필수 이미지 역할이 준비됐는지 검증합니다. 같은 상품의 동시 설치는 하나의 Promise로 합칩니다.</p>
      <p>기존 Base64 소품은 선택된 소품이 마운트될 때 오프라인 파일로 이전합니다. 휴지통은 빈 상태와 채워진 상태를 함께 처리합니다. 설치 파일의 존재를 확인해 재사용하고, 누락된 파일은 다시 다운로드합니다. 웹은 Base64 폴백을 유지합니다.</p>
      <h3>메모리에는 표시할 크기로</h3>
      <p>내장 상품의 공유 디코딩은 최대 768×768px, 소품 목록용 내장 썸네일은 최대 208px를 기준으로 합니다. allowDownscaling과 사진의 enforceEarlyResizing을 사용해 뷰에 맞춘 디코딩을 돕습니다. 다운로드한 달력 원본 50개나 소품 원본 전체를 공유 ImageRef로 고정하지 않습니다.</p>
      <Note>네이티브 제한은 iOS에만 적용되며 즉시 강제되는 절대 상한이 아닙니다. ImageRef, WebView, 렌더링 버퍼 등을 포함한 전체 앱 RAM은 별도입니다. 디스크 50MiB와 미리보기 32MiB를 더해 앱 전체 저장공간이 82MiB라고 표현할 수 없습니다. 현재 팩 삭제 경로는 전역 Expo 캐시도 비워 다른 이미지가 다시 로딩될 수 있고, 소품 목록의 셀 가상화는 아직 적용하지 않았습니다.</Note>
      <details className={styles.detail}><summary>구현 근거와 남은 측정 <span>＋</span></summary><p>imageCachePolicy.ts · useAppBootstrap.ts · illustrationCache.ts · textureCache.ts · storeArtwork.ts · HeroSceneImage.tsx · DiaryItemImage.tsx · calendarStoreDownload.ts를 확인했습니다. 문서는 image-loading-and-cache.md와 photo-thumbnail-optimization.md에 정리돼 있습니다. 문서에 남은 과제는 Release 실기기에서 첫 진입과 재진입 시간, 메모리 압박, 캐시 정리 후 재로딩, 이미지 선명도와 투명도 확인입니다. 이 페이지 작성 과정에서 앱 테스트를 새로 실행하거나 성능 수치를 측정하지는 않았습니다.</p></details>
    </section>

    <section id="rendering" className={styles.case} aria-labelledby="rendering-title"><CaseHead index={1}/>
      <div className={styles.columns}><div><h3>문제</h3><p>기록 편집기의 본문·글꼴·삽입 그림을 모두 기다리면 초기 표시가 지연됩니다. 이벤트가 많을 때 목록 전체를 렌더링하거나 다른 입력 때문에 WebView를 다시 그리는 작업도 부담이 됩니다.</p></div><div><h3>선택</h3><p>본문은 그림 다운로드와 분리해 초기화합니다. 그림은 고정 크기 슬롯을 확보한 뒤 채우고, 같은 그림 ID의 에셋 요청은 공유합니다. 초기 DOM은 DocumentFragment로 한 번 반영합니다.</p></div></div>
      <div className={styles.timeline}><div><span>BEFORE</span><p>본문 + 글꼴 + 모든 그림 대기</p><b>화면 표시</b></div><div><span>AFTER</span><p>본문·글꼴 준비 → 기록 표시</p><b>그림은 슬롯에 나중에 반영</b></div></div>
      <h3>필요한 만큼 읽고, 유지할 수 있는 화면은 유지하기</h3><p>memo와 안정적인 콜백으로 불필요한 하위 렌더링을 줄였습니다. 같은 날짜의 기록·캘린더·이벤트 탭 사이에서는 기록 인스턴스를 유지합니다. 이벤트는 첫 화면 이후 idle 작업에서 읽고, 날짜가 바뀌면 이전 대기 작업을 취소합니다.</p>
      <div className={styles.metrics}><div><b>8<span>개</span></b><p>이벤트 최초 렌더링</p></div><div><b>8<span>개</span></b><p>추가 렌더링 배치</p></div><div><b>5</b><p>FlatList windowSize</p></div></div>
      <p>개인 이벤트 목록은 ScrollView에서 FlatList로 바꿔 렌더링 범위를 제한했습니다. 데이터 준비 전에는 새 이벤트 입력·저장을 막아 이전 날짜의 배열로 덮어쓰는 문제도 방지합니다. WebView 오류에는 재시도를, iOS 프로세스 종료에는 재초기화를 제공합니다.</p>
      <Note>문서에 회귀 검사 6개와 iOS production export 성공이 기록돼 있습니다. 약 9만 자와 반복 그림 ID 보존, 이벤트 1,000개 중 최초 8개 렌더링, 날짜 변경 시 작업 취소를 확인한 범위입니다. 실기기 속도 측정 결과는 아니며 글꼴·긴 텍스트의 최초 배치 비용은 남아 있습니다.</Note>
    </section>

    <section id="backup" className={styles.case} aria-labelledby="backup-title"><CaseHead index={2}/>
      <div className={styles.columns}><div><h3>문제</h3><p>사진 파일과 기록을 함께 복구할 때 일부 다운로드만 성공하거나, 저장 도중 앱이 종료되면 기존 기록과 복구 데이터가 섞일 수 있습니다.</p></div><div><h3>선택</h3><p>Google Drive 앱 전용 공간에 날짜별 원본과 JSON 매니페스트를 저장합니다. 이미지 업로드와 크기 검증을 마친 백업만 목록에 노출합니다.</p></div></div>
      <Flow steps={["매니페스트 · 날짜 검증", "모든 이미지 다운로드 · 크기 확인", "rollback · pending 저널 저장", "기록 반영 · 저장값 검증"]}/>
      <div className={styles.recovery}><span aria-hidden="true">↶</span><div><h3>완료 전 실패하면 이전 값으로</h3><p>복구 직전 값을 보존하고, 저장 검증 실패 시 되돌립니다. 복구 중 앱이 종료되면 다음 시작 시 pending 저널로 기존 값을 복원합니다. 기록 ID 충돌은 확인하고, 연결 데이터는 필요한 ID를 재매핑합니다.</p></div></div>
      <Note>문서에 동일 iOS 시뮬레이터에서 원본 3장의 업로드·복구, SHA-256 집합 일치와 재시작 후 상태 확인이 기록돼 있습니다. 실제 Google 계정 왕복 검증이며 Android 실기기·기기 간 이전은 별도 검증이 필요합니다. 자동 동기화가 아닌 수동 백업입니다.</Note>
    </section>

    <section id="subscription" className={styles.case} aria-labelledby="subscription-title"><CaseHead index={3}/>
      <div className={styles.columns}><div><h3>구독 상품과 결제</h3><p>앱은 RevenueCat Offering에서 월간·연간 패키지를 불러옵니다. 실제 상품 가격과 통화는 스토어 상품 정보를 사용하므로 앱 코드에 가격을 고정하지 않습니다. 결제 화면은 RevenueCat Paywall과 스토어 구매 흐름으로 이어집니다.</p></div><div><h3>Pro 권한과 콘텐츠</h3><p>구매 결과는 <code>daylight_pro</code> Entitlement로 확인합니다. 유료 필름의 적용·저장·공유와 Pro 일러스트 팩 접근을 구독 상태에 연결하고, CustomerInfo 변경을 구독 스토어에 반영해 화면 권한을 갱신합니다.</p></div></div>
      <Flow steps={["Supabase 익명 사용자 ID로 RevenueCat 초기화", "Offering에서 월간·연간 상품 조회", "스토어 결제 또는 구매 복원", "daylight_pro 권한 확인 · Pro 기능 반영"]}/>
      <p>별도의 앱 계정 로그인 대신, Supabase 익명 세션을 네이티브 보안 저장소에 보존해 일반적인 재실행에서는 같은 RevenueCat 고객 ID를 사용합니다. 앱 데이터를 지우는 등 익명 세션을 복구할 수 없는 경우에는 새 ID가 만들어질 수 있어, 기존 스토어 구매는 구매 복원 흐름으로 다시 확인합니다. 구독 상태는 구매와 복원, 구독 관리 화면에서 돌아온 뒤 CustomerInfo를 갱신해 반영합니다. 사용자는 App Store 또는 Google Play에서 플랜을 관리하며, SDK를 사용할 수 없는 환경에서는 구매를 시작하지 않습니다.</p>
      <Note>구독 권한 검증은 RevenueCat CustomerInfo의 활성 Entitlement를 기준으로 합니다. 결제 가격·상품 운영 여부는 각 스토어와 RevenueCat 대시보드 설정에 따라 바뀔 수 있어, 이 페이지에서는 가격이나 구독자 수치를 단정하지 않습니다.</Note>
    </section>
    </div></article></div>
  </main>
}

function CaseHead({index}: {index: number}) {
  const c = cases[index]
  return <header className={styles.caseHead}><span className={styles.caseNumber}>{c.no}</span><div><p className={styles.eyebrow}>{c.category}</p><h2 id={`${c.id}-title`}>{c.title.split("\n").map((line, i) => <span key={line}>{i > 0 && <br/>}{line}</span>)}</h2><p>{c.summary}</p></div></header>
}
