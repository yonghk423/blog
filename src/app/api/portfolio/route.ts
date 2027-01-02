import {projects} from "@/app/portfolio/catalog"
import {askAstra, type Question} from "./astra"

// Limit spend on each running server, even if the visitor address is unavailable.
const visitors = new Map<string, number>()
let minute = 0
let hour = 0
let calls = 0

function allowRequest(request: Request) {
  const now = Math.floor(Date.now() / 60000)
  if (minute !== now) {
    visitors.clear()
    minute = now
  }
  if (hour !== Math.floor(now / 60)) {
    hour = Math.floor(now / 60)
    calls = 0
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local"
  const count = visitors.get(ip) ?? 0
  if (count >= 6 || calls >= 100) return false
  visitors.set(ip, count + 1)
  calls++
  return true
}

async function readQuestion(request: Request): Promise<Question | null> {
  const reader = request.body?.getReader()
  if (!reader) return null
  const buffer = new Uint8Array(4096)
  let length = 0
  while (true) {
    const {value, done} = await reader.read()
    if (done) break
    if (length + value.length > buffer.length) {
      await reader.cancel()
      return null
    }
    buffer.set(value, length)
    length += value.length
  }
  const {question, project, previous} = JSON.parse(new TextDecoder().decode(buffer.subarray(0, length)))
  if (typeof question !== "string" || !question.trim() || question.length > 240) return null
  if (!projects.some(({id}) => id === project)) return null
  const input: Question = {project, question: question.trim()}
  if (previous != null) {
    if (
      typeof previous.question !== "string" ||
      previous.question.length > 240 ||
      typeof previous.answer !== "string" ||
      previous.answer.length > 360
    )
      return null
    input.previous = {question: previous.question, answer: previous.answer}
  }
  return input
}

function unavailable(status: number) {
  return Response.json({mode: "local"}, {status, headers: {"Cache-Control": "no-store"}})
}

export async function POST(request: Request) {
  const origin = URL.parse(request.headers.get("origin") ?? "")
  if (
    !origin ||
    origin.host !== request.headers.get("host") ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return unavailable(403)
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return unavailable(415)
  const input = await readQuestion(request).catch(() => null)
  if (!input) return unavailable(400)
  const key = process.env.OPENAI_API_KEY?.trim()
  if (!key) return unavailable(503)
  if (!allowRequest(request)) return unavailable(429)
  try {
    const answer = await askAstra(input, key, request.signal)
    return Response.json(answer, {headers: {"Cache-Control": "no-store"}})
  } catch (error) {
    // Do not log user text, model output, API keys or raw upstream errors.
    if (!request.signal.aborted) {
      const status =
        error instanceof Error && /^OpenAI HTTP \d{3}$/.test(error.message) ? error.message : "unavailable"
      console.warn("Portfolio Astra:", status)
    }
    return unavailable(502)
  }
}
