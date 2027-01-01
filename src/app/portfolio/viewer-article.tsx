import {readFile} from "node:fs/promises"
import path from "node:path"
import {marked, type Tokens} from "marked"
import {MeasurementFigure} from "../projects/worklist/measurement-figure"
import styles from "../projects/worklist/article.module.css"
import {cacheMetrics, hmrMetrics} from "./viewer-metrics"
import {BuildDiagram} from "./build-diagram"

export async function ViewerArticle({file}: {file: "image-caching" | "rsbuild-hmr"}) {
  const markdown = await readFile(path.join(process.cwd(), "docs/viewer", `${file}.md`), "utf8")
  const tokens = marked.lexer(markdown)
  const intro = tokens.findIndex((token) => token.type === "paragraph")
  const hmr = file === "rsbuild-hmr"
  const results = tokens.find(
    (token): token is Tokens.Table =>
      token.type === "table" &&
      (hmr
        ? token.header[1]?.text === "저장 후 화면 반영 시간"
        : token.header[3]?.text === "중앙값 기준 변화"),
  )
  if (!results || intro === -1) throw new Error(`Missing Viewer article content: ${file}`)
  const rows = results.rows.map((row) => row.map((cell) => cell.text))
  const metrics = hmr ? hmrMetrics(rows) : cacheMetrics(rows)
  const parts = marked.parser(tokens.slice(intro + 1)).split(/<!-- diagram:(commands|plugins) -->/)
  return (
    <div className={`project-page__body ${styles.body}`}>
      <div dangerouslySetInnerHTML={{__html: marked.parser([tokens[intro]])}} />
      <MeasurementFigure id="viewer-results" metrics={metrics} />
      {parts.map((part, index) =>
        part === "commands" || part === "plugins" ? (
          <BuildDiagram key={part} type={part} />
        ) : (
          <div key={index} dangerouslySetInnerHTML={{__html: part}} />
        ),
      )}
    </div>
  )
}
