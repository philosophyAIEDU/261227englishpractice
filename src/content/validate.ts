import { readFileSync } from 'node:fs'
import { z } from 'zod'
import * as s from './schemas'

export const CONTENT_FILES: Record<string, z.ZodType> = {
  'shadowing.json': s.shadowingSchema,
  'situations.json': s.situationsSchema,
  'challenges.json': s.challengesSchema,
  'baseline-topics.json': s.baselineSchema,
  'series.json': s.seriesSchema,
  'faq.json': s.faqSchema,
  'study-tips.json': s.tipsSchema,
  'pricing-example.json': s.pricingSchema,
}

export function checkContent(name: string, raw: string): string[] {
  const schema = CONTENT_FILES[name]
  if (!schema) return [`${name}: 모르는 파일이에요`]
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch (e) {
    return [`${name}: JSON 문법 오류예요. 쉼표나 따옴표를 확인하세요. (${(e as Error).message})`]
  }
  const result = schema.safeParse(data)
  return result.success ? [] : result.error.issues.map((i) => `${name} → ${i.path.join(' → ') || '전체'}: ${i.message}`)
}

/** 빌드할 때 실행된다. 잘못된 곳을 파일과 위치로 알려 주고 배포를 멈춘다. */
export function validateAllContent(dir = 'content') {
  const errors = Object.keys(CONTENT_FILES).flatMap((name) => checkContent(name, readFileSync(`${dir}/${name}`, 'utf8')))
  if (errors.length) throw new Error(`content 폴더에 고칠 곳이 있어요.\n${errors.map((e) => ` - ${e}`).join('\n')}`)
}
