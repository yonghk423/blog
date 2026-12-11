"use client"

import {useTheme} from "./theme-provider"

export function ThemeToggle({language = "ko"}: {language?: "ko" | "en"} = {}) {
  const {theme, toggleTheme} = useTheme()
  const isDark = theme === "dark"
  const action = language === "en"
    ? isDark ? "Switch to light mode" : "Switch to dark mode"
    : isDark ? "라이트 모드로 전환" : "다크 모드로 전환"

  return (
    <button
      type="button"
      className="header__theme hover-line"
      onClick={toggleTheme}
      aria-label={action}
      title={isDark ? "Light" : "Dark"}
    >
      <span className="header__theme-label" aria-hidden="true" />
    </button>
  )
}
