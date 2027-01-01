import styles from "./build-diagram.module.css"

const diagrams = {
  commands: {
    root: "package.json · scripts",
    pair: "로컬 개발 서버",
    single: "배포 빌드",
    nodes: [
      ["dev", "Webpack"],
      ["dev:fast", "Rsbuild"],
      ["build:viewer", "Webpack"],
    ],
  },
  plugins: {
    root: "generatePluginImports()",
    pair: "정적 리소스 복사 규칙 반환",
    single: "등록 파일 생성",
    nodes: [
      ["Webpack", "patterns"],
      ["Rsbuild", "output.copy"],
      ["플러그인", "import 목록"],
    ],
  },
}

export function BuildDiagram({type}: {type: keyof typeof diagrams}) {
  const {root, pair, single, nodes} = diagrams[type]
  return (
    <figure className={styles.diagram}>
      <figcaption>{root}</figcaption>
      <div className={styles.branches}>
        <span className={styles.pair}>{pair}</span>
        <span className={styles.single}>{single}</span>
        {nodes.map(([name, value]) => (
          <div key={name} className={styles.node}>
            <b>{name}</b>
            <span>{value}</span>
          </div>
        ))}
      </div>
    </figure>
  )
}
