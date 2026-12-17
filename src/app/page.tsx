import { DaylightBanner } from "@/components/daylight-banner"
import { StudiesArchive } from "@/components/studies-archive"
import { StudiesHero } from "@/components/studies-hero"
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
      <StudiesHero />
      <DaylightBanner locale="ko" />

      <StudiesArchive studies={published.length ? published : fallbackStudies} />
    </main>
  )
}
