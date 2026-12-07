import { SolariBoard } from "@/components/solari-board"
import { StudiesArchive } from "@/components/studies-archive"
import { StudiesHeadLettering } from "@/components/studies-head-lettering"
import { studies as fallbackStudies } from "@/lib/site"
import { mergeStudies, type SanityStudiesPayload } from "@/sanity/lib/studies"
import { client } from "@/sanity/lib/client"
import { STUDIES_QUERY } from "@/sanity/queries"

const studiesClient = client.withConfig({ useCdn: false, perspective: "published" })

export default async function HomePage() {
  const data = await studiesClient.fetch<SanityStudiesPayload>(STUDIES_QUERY, {}, { cache: "no-store" })
  const published = mergeStudies(data)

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

      <StudiesArchive studies={published.length ? published : fallbackStudies} />
    </main>
  )
}
