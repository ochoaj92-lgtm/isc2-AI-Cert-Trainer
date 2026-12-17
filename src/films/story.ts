import d1 from '../data/briefings/d1.json'
import d2 from '../data/briefings/d2.json'
import d3 from '../data/briefings/d3.json'
import d4 from '../data/briefings/d4.json'
import d5 from '../data/briefings/d5.json'
import d6 from '../data/briefings/d6.json'
import m1 from '../data/briefings/m1.json'
import m2 from '../data/briefings/m2.json'
import m3 from '../data/briefings/m3.json'
import m4 from '../data/briefings/m4.json'
import m5 from '../data/briefings/m5.json'
import m6 from '../data/briefings/m6.json'
import timing from './timing.json'

export type Scene = {
 title: string
 type: 'compare' | 'flow' | 'layers' | 'timeline' | 'cycle' | 'gate'
 book: number
 slide: number
 slides?: number[]
 beats: [label:string, icon:string, caption:string][]
}
export type DragLab =
 | {
   kind: 'match'
   afterScene: number
   title: string
   prompt: string
   pairs: { item: string; target: string }[]
   why: string
  }
 | {
   kind: 'order'
   afterScene: number
   title: string
   prompt: string
   steps: string[]
   why: string
  }
export type Film = {
 scenes: Scene[]
 labs?: DragLab[]
 check: { prompt:string; options:string[]; answer:number; why:string }
}
export type SlideContent =
 | { layout: 'table'; headers: string[]; rows: string[][] }
 | { layout: 'steps'; items: { num: string; title: string; body: string }[] }
 | { layout: 'columns'; columns: { title: string; bullets: string[] }[] }
 | { layout: 'cards'; cards: { title: string; body: string }[]; note?: string }
 | { layout: 'bullets'; bullets: string[] }

export type SlideDeckItem = SlideContent & {
 page: number
 title: string
 lead?: string
 keyPoint?: string
 scene: number
 scenes?: number[]
}

export type BookBlock =
 | { kind: 'p'; text: string; callout?: 'security' | 'trap' }
 | { kind: 'list'; items: string[] }
 | { kind: 'figure'; caption: string; steps: string[] }
 | { kind: 'table'; caption: string; headers: string[]; rows: string[][] }

export type BookSub = {
 heading: string
 page: number
 blocks: BookBlock[]
}

export type SectionMaterial = {
 slides: SlideDeckItem[]
 examPoints: string[]
 book: BookSub[]
}

export type AiscTopic = {
 code: string
 title: string
 foundation?: boolean
 overview: string
 deepDiveTitle: string
 deepDive: string[]
 exampleTitle: string
 example: string[]
 roleRelevance: string
 examTip: string
 figure?: { caption: string; svg: string }
}

const aiscCache: Record<number, Record<string, AiscTopic[]>> = {}
const aiscLoaders: Record<number, () => Promise<{ default: Record<string, AiscTopic[]> }>> = {
 1: () => import('../data/briefings/a1.json') as Promise<{ default: Record<string, AiscTopic[]> }>,
 2: () => import('../data/briefings/a2.json') as Promise<{ default: Record<string, AiscTopic[]> }>,
 3: () => import('../data/briefings/a3.json') as Promise<{ default: Record<string, AiscTopic[]> }>,
 4: () => import('../data/briefings/a4.json') as Promise<{ default: Record<string, AiscTopic[]> }>,
 5: () => import('../data/briefings/a5.json') as Promise<{ default: Record<string, AiscTopic[]> }>,
 6: () => import('../data/briefings/a6.json') as Promise<{ default: Record<string, AiscTopic[]> }>,
}

export async function loadAiscDomain(domain: number): Promise<Record<string, AiscTopic[]>> {
 if (aiscCache[domain]) return aiscCache[domain]
 const mod = await aiscLoaders[domain]()
 aiscCache[domain] = mod.default
 return aiscCache[domain]
}

export const scripts = {...d1,...d2,...d3,...d4,...d5,...d6} as unknown as Record<string,Film>
export const materials = {...m1,...m2,...m3,...m4,...m5,...m6} as unknown as Record<string,SectionMaterial>
export const tracks: Record<string,{hash:string;cues:number[]}> = timing

export const stamp = (time:number) => Math.floor(time/60) + ':' + String(Math.floor(time%60)).padStart(2,'0')
export function frameAt(cues:number[],time:number) {
 const beat = Math.min(cues.length-2,Math.max(0, cues.filter(t=>time>=t).length-1))
 const scene=Math.floor(beat/3)
 const fraction=Math.min(.9999, Math.max(0,(time-cues[beat])/(cues[beat+1]-cues[beat])))
 return {scene,beat,phase:beat%3+fraction}
}
