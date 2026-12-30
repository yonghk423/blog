"use client"

import Link from "next/link"
import {useState, type PointerEvent} from "react"
import {SolariLine} from "@/components/solari-board"
import {formatFields} from "@/lib/fields"
import {formatStudyDate, type Study} from "@/lib/site"

type Group = {
  year: number
  items: Study[]
  total: number
}

function StudyRow({study, year}: {study: Study; year?: string}) {
  const [hover, setHover] = useState(false)

  const inner = (
    <>
      <p className="year">
        <span>{year}</span>
      </p>
      <p className="date">
        <span>{formatStudyDate(study.publishedAt)}</span>
      </p>
      <p className="title">
        <span className={hover ? "title-inner title-inner--animated" : "title-inner"}>{study.title}</span>
        {hover && (
          <SolariLine text={study.title} className="solari-line--list" stagger={48} tickMs={92} flipMs={130} gapSpaces />
        )}
      </p>
      <p className="field">
        <span>{formatFields(study.field)}</span>
      </p>
    </>
  )

  const events = {
    onPointerEnter: (event: PointerEvent) => setHover(event.pointerType === "mouse"),
    onPointerLeave: () => setHover(false),
  }

  if (study.href) {
    const isExternal = /^https?:\/\//.test(study.href)

    if (isExternal) {
      return (
        <a href={study.href} className="list-link" target="_blank" rel="noreferrer" {...events}>
          {inner}
        </a>
      )
    }

    return (
      <Link href={study.href} className="list-link" {...events}>
        {inner}
      </Link>
    )
  }

  return (
    <div className="list-link" {...events}>
      {inner}
    </div>
  )
}

export function StudiesList({groups}: {groups: Group[]}) {
  return (
    <div>
      <div className="studies-lists__head">
        <p className="year" />
        <p className="date">
          <span className="rise" style={{animationDelay: "180ms"}}>
            date
          </span>
        </p>
        <p className="title">
          <span className="rise" style={{animationDelay: "200ms"}}>
            title
          </span>
        </p>
        <p className="field">
          <span className="rise" style={{animationDelay: "240ms"}}>
            field
          </span>
        </p>
      </div>

      <div className="studies-lists__contents">
        {groups.map((group) => (
          <div key={group.year} className="studies-lists__group">
            {group.items.map((study, index) => (
              <StudyRow
                key={`${study.href}-${study.publishedAt}-${study.title}`}
                study={study}
                year={index === 0 ? `${group.year} (${group.total})` : undefined}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
