import {
  BedDouble, Briefcase, Clapperboard, Coffee, Ear, GraduationCap, Laptop, MessagesSquare, Mic, PenLine, Plane, Presentation, Repeat2, ShoppingBag, Sprout, ClipboardCheck, Utensils,
  type LucideIcon,
} from 'lucide-react'
import type { StepId } from '../config/steps'

export const STEP_ICONS: Record<StepId, LucideIcon> = { listen: Ear, shadow: Mic, make: PenLine, talk: MessagesSquare, feedback: ClipboardCheck, again: Repeat2 }
const named: Record<string, LucideIcon> = {
  sprout: Sprout, laptop: Laptop, clapperboard: Clapperboard, 'graduation-cap': GraduationCap, presentation: Presentation, plane: Plane, bed: BedDouble,
  utensils: Utensils, coffee: Coffee, briefcase: Briefcase, 'shopping-bag': ShoppingBag,
}
/** 운영자가 새 상황을 추가하며 모르는 아이콘 이름을 써도 화면은 깨지지 않는다. */
export const iconByName = (name: string): LucideIcon => named[name] ?? MessagesSquare
