import {SolariBoard} from "@/components/solari-board"
import {StudiesHeadLettering} from "@/components/studies-head-lettering"

export function StudiesHero() {
  return (
    <section className="studies-head">
      <div className="studies-head__contents site-grid">
        <div className="solari-hero">
          <SolariBoard />
        </div>
        <StudiesHeadLettering />
      </div>
    </section>
  )
}
