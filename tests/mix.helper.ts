import * as number from '../src/text/number'
import * as stars from '../src/text/stars'
import * as ziwei from '../src/text/ziwei'

export const TABS_WITH_MIX = ['year', 'love', 'confess', 'work', 'money', 'people', 'study', 'gloom']
const strings = (v: unknown): string[] => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []
export const allText = () => [number, stars, ziwei].flatMap(strings).filter((s) => !s.startsWith('#'))
