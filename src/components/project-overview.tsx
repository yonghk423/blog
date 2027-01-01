import {Fragment} from "react"
import styles from "./project-overview.module.css"

export function ProjectOverview({summary, tech}: {summary?: string | null; tech?: string[] | null}) {
  return (
    <div className={styles.overview}>
      {summary && <p>{summary}</p>}
      {tech?.length ? (
        <p className={styles.tech}>
          <strong>주요 기술</strong>
          <span>
            {tech.map((item, index) => (
              <Fragment key={item}>
                {index > 0 && ", "}
                <span className={styles.term}>{item}</span>
              </Fragment>
            ))}
          </span>
        </p>
      ) : null}
    </div>
  )
}
