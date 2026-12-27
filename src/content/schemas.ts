import { z } from 'zod'

const text = z.string().trim().min(1)
const path = z.string().regex(/^\/[a-z0-9/-]*$/, '사이트 안의 주소는 /로 시작해야 해요')
const link = z.object({ label: text, to: path })
export const levelSchema = z.enum(['beginner', 'intermediate', 'advanced'])
const unique = (list: { id: string }[]) => new Set(list.map((v) => v.id)).size === list.length
const uniqueId = { message: 'id가 겹쳐요. 항목마다 다른 id를 써 주세요' }

export const shadowingSchema = z
  .array(z.object({ id: text, level: levelSchema, en: text, ko: text }))
  .refine(unique, uniqueId)

const levelPlan = z.object({ goalKo: text, expressions: z.array(text).min(1).max(5) })
export const situationsSchema = z
  .array(
    z.object({
      id: text,
      titleKo: text,
      icon: text,
      situation: text,
      aiRole: text,
      learnerRole: text,
      levels: z.object({ beginner: levelPlan, intermediate: levelPlan, advanced: levelPlan }),
    }),
  )
  .refine(unique, uniqueId)

export const challengesSchema = z
  .array(
    z.object({
      id: text,
      level: levelSchema,
      situationKo: text,
      expression: text,
      hints: z.object({ keywords: z.array(text).min(1), starter: text, example: text }),
    }),
  )
  .refine(unique, uniqueId)

const topic = z.object({ id: text, titleKo: text, promptKo: text })
export const baselineSchema = z.object({ baseline: topic, checkpoints: z.array(topic).min(1) })

export const seriesSchema = z.array(
  z.object({
    episode: z.number().int().positive(),
    title: text,
    summary: text,
    youtubeUrl: z.union([z.literal(''), z.string().regex(/^https:\/\/(www\.youtube\.com|youtube\.com|youtu\.be)\//, '유튜브 주소가 아니에요')]),
    features: z.array(link).min(1),
    checklist: z.array(z.object({ id: text, text })).min(1),
    experiment: z.object({ title: text, steps: z.array(text).min(1) }),
  }),
)

export const faqSchema = z.array(
  z.object({ id: text, question: text, answer: z.array(text).min(1).max(3), steps: z.array(text).optional(), link: link.optional() }),
)

export const tipsSchema = z.array(
  z.object({
    slug: z.string().regex(/^[a-z0-9-]+$/),
    title: text,
    summary: text,
    sections: z
      .array(
        z.object({
          heading: text,
          paragraphs: z.array(text),
          list: z.array(text).optional(),
          examples: z.array(z.object({ en: text, ko: text })).optional(),
          table: z.object({ headers: z.array(text), rows: z.array(z.array(text)) }).optional(),
        }),
      )
      .min(1),
    cta: link,
    background: z.array(z.object({ term: text, plain: text, sourceTodo: z.string().optional() })),
  }),
)

export const pricingSchema = z
  .object({
    checkedAt: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
    note: z.string(),
    items: z.array(z.object({ name: text, price: text, unit: text, url: z.url() })),
    officialLinks: z.array(z.object({ label: text, url: z.url() })),
  })
  .refine((v) => v.items.length === 0 || v.checkedAt !== '', { message: '가격을 넣을 때는 checkedAt(확인 날짜)도 적어 주세요' })
