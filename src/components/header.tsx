"use client"

import Link from "next/link"
import {usePathname} from "next/navigation"
import {useEffect, useId, useRef, useState} from "react"
import {site} from "@/lib/site"
import {studyCollectionHref, studyCollections} from "@/lib/study-collections"
import {MailButton} from "./mail-button"
import {ThemeToggle} from "./theme-toggle"

function StudyCollectionLinks({onSelect, mobile = false}: {onSelect: () => void; mobile?: boolean}) {
  return studyCollections.map(({id, title}) => (
    <li key={id}>
      <Link
        href={studyCollectionHref(id)}
        className={mobile ? "header__panel-link hover-line" : "header__collections-link"}
        onNavigate={onSelect}
      >
        <span>{title}</span>
      </Link>
    </li>
  ))
}

export function Header() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const [collectionsOpen, setCollectionsOpen] = useState(false)
  const collectionsId = useId()
  const collectionsToggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setOpen(false)
    setCollectionsOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }

    document.addEventListener("keydown", onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  return (
    <header className={`header${open ? " is-open" : ""}`}>
      <div className="header__inner site-grid">
        <button
          type="button"
          className="header__menu-toggle"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          onClick={() => setOpen((current) => !current)}
        >
          <span className="header__burger" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        <nav className="header__nav header__desktop" aria-label="주요 메뉴">
          <ul className="header__list">
            <li
              className="header__collections"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setCollectionsOpen(false)
              }}
              onKeyDown={(event) => {
                if (event.key !== "Escape" || !collectionsOpen) return
                setCollectionsOpen(false)
                collectionsToggle.current?.focus()
              }}
            >
              <button
                ref={collectionsToggle}
                type="button"
                className="header__collections-toggle"
                aria-label="프로젝트 글 메뉴"
                aria-controls={collectionsId}
                aria-expanded={collectionsOpen}
                onClick={() => setCollectionsOpen((value) => !value)}
              >
                <span className="header__burger" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              </button>
              <ul
                id={collectionsId}
                className="header__collections-list"
                aria-hidden={!collectionsOpen}
                inert={!collectionsOpen}
              >
                <StudyCollectionLinks onSelect={() => setCollectionsOpen(false)} />
              </ul>
            </li>
            <li>
              <Link href="/" className="hover-line" aria-current={pathname === "/" ? "page" : undefined}>
                <span>Studies</span>
              </Link>
            </li>
          </ul>
        </nav>

        <Link
          href="/about"
          className="header__about header__desktop hover-line"
          aria-current={pathname === "/about" ? "page" : undefined}
        >
          <span>About</span>
          <span className="arrow">→</span>
        </Link>

        <div className="header__actions header__desktop">
          <ThemeToggle />
          <MailButton email={site.email} />
        </div>
      </div>

      <div
        id={menuId}
        className={`header__panel${open ? " is-open" : ""}`}
        aria-hidden={!open}
        inert={!open}
      >
        <nav aria-label="모바일 메뉴">
          <ul className="header__panel-list">
            <li>
              <Link
                href="/"
                className="header__panel-link hover-line"
                aria-current={pathname === "/" ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <span>Studies</span>
              </Link>
            </li>
            <StudyCollectionLinks mobile onSelect={() => setOpen(false)} />
            <li>
              <Link
                href="/about"
                className="header__panel-link hover-line"
                aria-current={pathname === "/about" ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <span>About</span>
                <span className="arrow">→</span>
              </Link>
            </li>
          </ul>
        </nav>
        <div className="header__panel-actions">
          <ThemeToggle />
          <MailButton email={site.email} />
        </div>
      </div>

      {open ? (
        <button
          type="button"
          className="header__backdrop"
          aria-label="메뉴 닫기"
          onClick={() => setOpen(false)}
        />
      ) : null}
    </header>
  )
}
