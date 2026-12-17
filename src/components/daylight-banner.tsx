import Image from "next/image"
import apple from "@/assets/daylight/apple-logo.png"
import calendar from "@/assets/daylight/calendar-bright.webp"
import icon from "@/assets/daylight/icon.webp"
import qrEn from "@/assets/daylight/qr-en.png"
import qrKo from "@/assets/daylight/qr-ko.png"
import shelfEn from "@/assets/daylight/store-bookshelf-en.webp"
import shelfKo from "@/assets/daylight/store-bookshelf-ko.webp"
import diaryEn from "@/assets/daylight/store-photo-diary-en.webp"
import diaryKo from "@/assets/daylight/store-photo-diary-ko.webp"
import styles from "./daylight-banner.module.css"

const banners = {
  ko: {
    title: "사진 한 장으로 시작하는 오늘의 일기",
    caption: "사진에 짧은 글을 더하고, 한 달의 기록을 달력으로 펼쳐보세요.",
    download: "App Store에서 받기",
    explore: "Daylight 살펴보기",
    store: "https://apps.apple.com/kr/app/id6762331629?platform=iphone",
    qr: qrKo,
    qrAlt: "Daylight 앱 App Store QR 코드",
    screens: [
      {src: diaryKo, alt: "Daylight 사진 일기 화면"},
      {src: calendar, alt: "사진으로 채운 Daylight 월간 달력"},
      {src: shelfKo, alt: "Daylight 독서 기록과 내 서재 화면"},
    ],
  },
  en: {
    title: "Start a diary with one photo a day",
    caption: "Add a few words to a photo and see your month unfold on the calendar.",
    download: "Download on the App Store",
    explore: "Explore Daylight",
    store: "https://apps.apple.com/us/app/id6762331629?platform=iphone",
    qr: qrEn,
    qrAlt: "Daylight App Store QR code",
    screens: [
      {src: diaryEn, alt: "Daylight photo diary screen"},
      {src: calendar, alt: "Daylight monthly calendar filled with photos"},
      {src: shelfEn, alt: "Daylight reading log and personal bookshelf screen"},
    ],
  },
}

export function DaylightBanner({locale}: {locale: keyof typeof banners}) {
  const banner = banners[locale]
  return (
    <aside aria-label="Daylight" lang={locale} className={styles.banner}>
      <div className={styles.copy}>
        <div className="flex items-center gap-2 text-base font-bold tracking-tight">
          <Image src={icon} width={28} height={28} alt="" className="rounded-lg shadow-sm" />
          Daylight
        </div>
        <p className={styles.headline}>{banner.title}</p>
        <p className={styles.caption}>{banner.caption}</p>
        <div className={styles.actions}>
          <a href={banner.store} target="_blank" rel="noopener noreferrer" className={styles.download}>
            <Image src={apple} alt="" width={24} height={24} className="size-6 object-contain brightness-0 invert" />
            {banner.download}
          </a>
          <a href={`https://www.pokitstory.com/${locale}/app`} className="underline underline-offset-4">
            {banner.explore}
          </a>
        </div>
      </div>
      <a href={banner.store} target="_blank" rel="noopener noreferrer" className={styles.qr}>
        <Image src={banner.qr} alt={banner.qrAlt} width={82} height={82} unoptimized />
      </a>
      <div className={styles.art}>
        {banner.screens.map(({src, alt}) => (
          <span key={alt}><Image src={src} alt={alt} placeholder="blur" sizes="(max-width: 735px) 40vw, 260px" /></span>
        ))}
      </div>
    </aside>
  )
}
