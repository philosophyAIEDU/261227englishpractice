export const SCHEMA_VERSION = 1

export type Migration = (data: Record<string, unknown>) => Record<string, unknown>

/** 키 N의 함수는 버전 N 파일을 N+1로 바꾼다. 내보낸 파일의 모양이 바뀔 때마다 하나씩 추가한다. */
export const MIGRATIONS: Record<number, Migration> = {}

export function migrate(data: unknown, target = SCHEMA_VERSION, migrations = MIGRATIONS): Record<string, unknown> {
  if (typeof data !== 'object' || data === null) throw new Error('not-a-backup')
  let current = data as Record<string, unknown>
  let version = current.schemaVersion
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) throw new Error('not-a-backup')
  if (version > target) throw new Error('newer-version')
  while (version < target) {
    const step = migrations[version]
    if (!step) throw new Error('no-migration')
    current = { ...step(current), schemaVersion: version + 1 }
    version++
  }
  return current
}
