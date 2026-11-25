import { SolariBoard } from "@/components/solari-board"
import { StudiesHeadLettering } from "@/components/studies-head-lettering"
import { StudiesList } from "@/components/studies-list"
import { studies as fallbackStudies, studiesByYear } from "@/lib/site"
import { mergeStudies, type SanityStudiesPayload } from "@/sanity/lib/studies"
import { client } from "@/sanity/lib/client"
import { STUDIES_QUERY } from "@/sanity/queries"

const studiesClient = client.withConfig({ useCdn: false, perspective: "published" })

export default async function HomePage() {
  // Read the current index on each request, including full page reloads.
  const data = await studiesClient.fetch<SanityStudiesPayload>(STUDIES_QUERY, {}, {
    cache: "no-store",
  })
  const studies = mergeStudies(data)
  const groups = studiesByYear(studies.length ? studies : fallbackStudies)

  return (
    <main>
      <section className="studies-head">
        <div className="studies-head__contents site-grid">
          <div className="solari-hero">
            <SolariBoard />
          </div>
          <StudiesHeadLettering />
        </div>
      </section>

      <StudiesList groups={groups} />
    </main>
  )
}
