"use client"

import Link from "next/link"
import {usePathname} from "next/navigation"
import {useEffect, useId, useRef, useState} from "react"
import {site} from "@/lib/site"
import {studyCollectionHref, studyCollections} from "@/lib/study-collections"
import {MailButton} from "./mail-button"
import {ThemeToggle} from "./theme-toggle"

function StudyCollectionLinks({onSelect, mobile = false, basePath, reports}: {onSelect: () => void; mobile?: boolean; basePath: string; reports?: string}) {
  return studyCollections.map(({id, title}) => (
    <li key={id}>
      <Link
        href={basePath ? `${basePath}?project=${id}#studies` : studyCollectionHref(id)}
        className={mobile ? "header__panel-link hover-line" : "header__collections-link"}
        onNavigate={onSelect}
      >
        <span>{id === "daylight-geo-reports" && reports ? reports : title}</span>
      </Link>
    </li>
  ))
}

const profileLinks = [
  {href: "/about", label: "About"},
  {href: "/portfolio", label: "Portfolio"},
]

type Navigation = {projects: string; open: string; close: string; primary: string; mobile: string; reports: string}

export function Header({language = "ko", navigation}: {language?: "ko" | "en"; navigation?: Navigation}) {
  const pathname = usePathname()
  const basePath = language === "en" ? "/en" : ""
  const homeHref = basePath || "/"
  const ProfileLink = language === "en" ? "a" : Link
  const englishHref = "/en"
  const koreanHref = pathname.startsWith("/en/studies/") ? pathname.slice(3) : "/"
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const [collectionsOpen, setCollectionsOpen] = useState(false)
  const collectionsId = useId()
  const collectionsToggle = useRef<HTMLButtonElement>(null)

  const [menuPath, setMenuPath] = useState(pathname)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    setOpen(false)
    setCollectionsOpen(false)
  }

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
          aria-label={open ? navigation?.close ?? "메뉴 닫기" : navigation?.open ?? "메뉴 열기"}
          onClick={() => setOpen((current) => !current)}
        >
          <span className="header__burger" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        <nav className="header__nav header__desktop" aria-label={navigation?.primary ?? "주요 메뉴"}>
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
                aria-label={navigation?.projects ?? "프로젝트 글 메뉴"}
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
                <StudyCollectionLinks basePath={basePath} reports={navigation?.reports} onSelect={() => setCollectionsOpen(false)} />
              </ul>
            </li>
            <li>
              <Link href={homeHref} className="hover-line" aria-current={pathname === homeHref ? "page" : undefined}>
                <span>Studies</span>
              </Link>
            </li>
          </ul>
        </nav>

        <div className="header__about header__desktop">
          {profileLinks.map(({href, label}) => (
            <ProfileLink key={href} href={href} className="hover-line" aria-current={pathname === href ? "page" : undefined}>
              <span>{label}</span>
              <span className="arrow" aria-hidden="true">→</span>
            </ProfileLink>
          ))}
        </div>

        <div className="header__actions header__desktop">
          <a href={language === "en" ? koreanHref : englishHref} hrefLang={language === "en" ? "ko" : "en"} className="header__theme" onClick={() => setOpen(false)}>{language === "en" ? "한국어" : "EN"}</a>
          <ThemeToggle language={language} />
          <MailButton email={site.email} />
        </div>
      </div>

      <div
        id={menuId}
        className={`header__panel${open ? " is-open" : ""}`}
        aria-hidden={!open}
        inert={!open}
      >
        <nav aria-label={navigation?.mobile ?? "모바일 메뉴"}>
          <ul className="header__panel-list">
            <li>
              <Link
                href={homeHref}
                className="header__panel-link hover-line"
                aria-current={pathname === homeHref ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <span>Studies</span>
              </Link>
            </li>
            <StudyCollectionLinks mobile basePath={basePath} reports={navigation?.reports} onSelect={() => setOpen(false)} />
            {profileLinks.map(({href, label}) => (
              <li key={href}>
                <ProfileLink
                  href={href}
                  className="header__panel-link hover-line"
                  aria-current={pathname === href ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span>{label}</span>
                  <span className="arrow" aria-hidden="true">→</span>
                </ProfileLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="header__panel-actions">
          <a href={language === "en" ? koreanHref : englishHref} hrefLang={language === "en" ? "ko" : "en"} className="header__theme" onClick={() => setOpen(false)}>{language === "en" ? "한국어" : "EN"}</a>
          <ThemeToggle language={language} />
          <MailButton email={site.email} />
        </div>
      </div>

      {open ? (
        <button
          type="button"
          className="header__backdrop"
          aria-label={navigation?.close ?? "메뉴 닫기"}
          onClick={() => setOpen(false)}
        />
      ) : null}
    </header>
  )
}
