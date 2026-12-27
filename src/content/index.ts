import type { z } from 'zod'
import baselineJson from '../../content/baseline-topics.json'
import challengesJson from '../../content/challenges.json'
import faqJson from '../../content/faq.json'
import pricingJson from '../../content/pricing-example.json'
import seriesJson from '../../content/series.json'
import shadowingJson from '../../content/shadowing.json'
import situationsJson from '../../content/situations.json'
import tipsJson from '../../content/study-tips.json'
import type * as s from './schemas'

// 내용은 빌드에서 이미 검사했으므로(validate.ts) 브라우저에서는 형식만 붙인다.
export const shadowing = shadowingJson as z.infer<typeof s.shadowingSchema>
export const situations = situationsJson as z.infer<typeof s.situationsSchema>
export const challenges = challengesJson as z.infer<typeof s.challengesSchema>
export const baselineTopics = baselineJson as z.infer<typeof s.baselineSchema>
export const series = seriesJson as z.infer<typeof s.seriesSchema>
export const faq = faqJson as z.infer<typeof s.faqSchema>
export const tips = tipsJson as unknown as z.infer<typeof s.tipsSchema>
export const pricing = pricingJson as z.infer<typeof s.pricingSchema>
export type Situation = (typeof situations)[number]
export type Challenge = (typeof challenges)[number]
