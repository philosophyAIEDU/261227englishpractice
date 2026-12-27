import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { zipSync } from 'fflate'

const SKIP = new Set(['.venv', '__pycache__', '.pytest_cache', 'tests', 'app'])

function collect(dir: string, root: string, out: Record<string, Uint8Array>) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      collect(path, root, out)
      continue
    }
    let data = readFileSync(path)
    // Windows cmd는 LF 줄바꿈 배치 파일을 잘못 읽을 수 있어 반드시 CRLF로 넣는다.
    if (name.endsWith('.bat')) data = Buffer.from(data.toString('utf8').replace(/\r?\n/g, '\r\n'))
    out[`ai-wings-local-server/${relative(root, path).replaceAll('\\', '/')}`] = new Uint8Array(data)
  }
}

/** local-server 폴더를 zip으로 묶어 사이트에서 바로 내려받을 수 있게 한다. */
export function packLocalServer() {
  const files: Record<string, Uint8Array> = {}
  collect('local-server', 'local-server', files)
  mkdirSync('public/downloads', { recursive: true })
  writeFileSync('public/downloads/ai-wings-local-server.zip', zipSync(files, { level: 9 }))
}
