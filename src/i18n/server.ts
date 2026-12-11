import {createServerI18next} from "next-i18next/server"

export const {getT} = createServerI18next({
  supportedLngs: ["en"],
  fallbackLng: "en",
  defaultNS: "common",
  ns: ["common"],
  resourceLoader: async () => (await import("./en.json")).default,
})
