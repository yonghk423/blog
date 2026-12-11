import type {Metadata} from "next"
import {headers} from "next/headers"
import {getT} from "@/i18n/server"
import {Inter, Nanum_Myeongjo, Noto_Sans_KR} from "next/font/google"
import Script from "next/script"
import {Header} from "@/components/header"
import {JsonLd} from "@/components/json-ld"
import {ThemeProvider} from "@/components/theme-provider"
import {absoluteUrl} from "@/lib/seo"
import {site} from "@/lib/site"
import {themeInitScript} from "@/lib/theme"
import {SanityLive} from "@/sanity/lib/live"
import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
})

const kr = Noto_Sans_KR({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kr",
})

const serifKr = Nanum_Myeongjo({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-serif-kr",
})

export const metadata: Metadata = {
  metadataBase: new URL(site.siteUrl),
  title: {
    default: site.title,
    template: `%s - ${site.name}`,
  },
  description: site.description,
  alternates: {
    canonical: "/",
    languages: {ko: "/", en: "/en"},
  },
  openGraph: {
    title: site.title,
    description: site.description,
    url: "/",
    siteName: site.name,
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: site.title,
    description: site.description,
  },
  robots: {
    index: true,
    follow: true,
  },
}

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: site.siteUrl,
  description: site.description,
  inLanguage: "ko-KR",
  author: {
    "@type": "Person",
    name: site.name,
    url: absoluteUrl("/about"),
    email: site.email,
    sameAs: [site.github],
  },
}

export default async function RootLayout({children}: LayoutProps<"/">) {
  const language = (await headers()).get("x-blog-language") === "en" ? "en" : "ko"
  const english = language === "en" ? (await getT("common", {lng: "en"})).t : null
  const navigation = english ? {
    projects: english("nav.projects"), open: english("nav.open"), close: english("nav.close"),
    primary: english("nav.primary"), mobile: english("nav.mobile"), reports: english("nav.reports"),
  } : undefined
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()
  const analyticsEnabled =
    process.env.NODE_ENV === "production" &&
    measurementId &&
    /^G-[A-Z0-9]+$/.test(measurementId)

  return (
    <html
      lang={language}
      className={`${inter.variable} ${kr.variable} ${serifKr.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{__html: themeInitScript}} />
      </head>
      <body>
        <JsonLd data={language === "en" ? {...websiteJsonLd, inLanguage: "en", url: absoluteUrl("/en"), description: english?.("home.description")} : websiteJsonLd} />
        <ThemeProvider>
          <Header language={language} navigation={navigation} />
          {children}
          <SanityLive />
        </ThemeProvider>
        {analyticsEnabled ? (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} />
            <Script id="google-analytics">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){window.dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', ${JSON.stringify(measurementId)});
              `}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  )
}
