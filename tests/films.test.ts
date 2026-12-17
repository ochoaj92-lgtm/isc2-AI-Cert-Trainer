import {describe,it,expect} from 'vitest'
import {createHash} from 'node:crypto'
import {statSync} from 'node:fs'
import {topics,questions,cards} from '../src/catalog'
import {scripts,materials,tracks,frameAt,type AiscTopic} from '../src/films/story'
import a1 from '../src/data/briefings/a1.json'
import a2 from '../src/data/briefings/a2.json'
import a3 from '../src/data/briefings/a3.json'
import a4 from '../src/data/briefings/a4.json'
import a5 from '../src/data/briefings/a5.json'
import a6 from '../src/data/briefings/a6.json'
import {symbols} from '../src/films/Diagram'
import {parseBackup} from '../src/storage'
import {fresh} from '../src/engine'

describe('Animated briefing library',()=>{
 it('matches the existing 41 quest IDs and keeps prior backups readable',()=>{
  const refs=topics.map(t=>t.ref)
  expect(Object.keys(scripts)).toEqual(refs)
  expect(Object.keys(tracks)).toEqual(refs)
  const before=fresh()
  expect(parseBackup(JSON.stringify(before))).toEqual(before)
  const after={...before,briefings:{'1.1':{time:102.3,answer:0,checkpoint:true,labs:[0,1]}}}
  expect(parseBackup(JSON.stringify(after))).toEqual(after)
  expect(()=>parseBackup(JSON.stringify({...before,briefings:{'5.9':{time:2}}}))).toThrow()
 })
 it('links each illustrated scene to its subsection and has a different question for every pause',()=>{
  const prompts=new Set(Object.values(questions).map(q=>q.prompt))
  topics.forEach((topic,i)=>{
   const {scenes,check}=scripts[topic.ref]
   expect(scenes).toHaveLength(5)
   expect(new Set(scenes.map(s=>s.type)).size).toBeGreaterThan(1)
   expect(check.options).toHaveLength(2)
   expect(check.options[check.answer]).toBeTruthy()
   expect(prompts.has(check.prompt)).toBe(false)
   prompts.add(check.prompt)
   expect(check.why.trim()).toBeTruthy()
   for(const s of scenes){
    expect(['flow','gate','timeline','compare','cycle','layers']).toContain(s.type)
    expect(s.beats).toHaveLength(3)
    expect(s.book).toBeGreaterThanOrEqual(topic.book)
    expect(s.book).toBeLessThan(topics[i+1]?.book??140)
    expect(s.slide).toBeGreaterThanOrEqual(topic.slide)
    expect(s.slide).toBeLessThanOrEqual(questions['Q-'+topic.ref].page)
    for(const [label,icon,text] of s.beats){
      expect(label.length).toBeLessThanOrEqual(22)
      expect(symbols[icon],icon).toBeDefined()
      expect(text.split(/\s+/).length).toBeGreaterThanOrEqual(20)
    }
   }
  })
 })
 it('keeps all 615 cues aligned with their rendered MP3s and script fingerprints',()=>{
  for(const {ref} of topics){
   const {cues,hash}=tracks[ref]
   const lines=scripts[ref].scenes.flatMap(c=>c.beats.map(b=>b[2]))
   expect(createHash('sha256').update(lines.join('\n')).digest('hex'),ref).toEqual(hash)
   expect(cues.length).toBe(16)
   expect(cues[0]).toBe(0)
   const end=cues[15]
   expect(end).toBeGreaterThan(120)
   const file=statSync('public/narration/'+ref+'.mp3')
   expect(Math.abs(file.size / 7000 - end)).toBeLessThan(.2)
   for(let i=0;i<15;i++){
    expect(cues[i+1]-cues[i]).toBeGreaterThan(4)
    expect(frameAt(cues,cues[i])).toMatchObject({beat:i,scene:Math.floor(i/3),phase:i%3})
    expect(frameAt(cues,cues[i+1]-.01).beat).toBe(i)
   }
   expect(frameAt(cues,end).scene).toBe(4)
  }
 })
 it('extracts rich slide visuals, exam checklists, and spoiler-free book deep dives for all 41 sections',()=>{
  const refs=topics.map(t=>t.ref)
  expect(Object.keys(materials)).toEqual(refs)
  topics.forEach((topic,i)=>{
   const mat=materials[topic.ref]
   expect(mat.slides.length).toBeGreaterThanOrEqual(3)
   expect(mat.examPoints.length).toBeGreaterThanOrEqual(3)
   expect(mat.book.length).toBeGreaterThanOrEqual(2)
   const minSlide=topic.slide
   const maxSlide=questions['Q-'+topic.ref].page
   for(const sl of mat.slides){
    expect(sl.title.trim()).toBeTruthy()
    expect(sl.scene).toBeGreaterThanOrEqual(0)
    expect(sl.scene).toBeLessThanOrEqual(4)
    expect(sl.page).toBeGreaterThanOrEqual(minSlide)
    expect(sl.page).toBeLessThan(maxSlide)
    if(sl.layout==='table'){
     expect(sl.headers.length).toBeGreaterThanOrEqual(2)
     expect(sl.rows.length).toBeGreaterThanOrEqual(2)
    }else if(sl.layout==='steps'){
     expect(sl.items.length).toBeGreaterThanOrEqual(3)
    }else if(sl.layout==='columns'){
     expect(sl.columns).toHaveLength(2)
     expect(sl.columns.every(c=>c.bullets.length>0)).toBe(true)
    }else if(sl.layout==='cards'){
     expect(sl.cards.length).toBeGreaterThanOrEqual(2)
     expect(sl.cards.every(c=>c.title.trim()&&c.body.trim())).toBe(true)
    }else{
     expect(sl.bullets.length).toBeGreaterThanOrEqual(2)
    }
   }
   for(const sub of mat.book){
    expect(sub.page).toBeGreaterThanOrEqual(topic.book)
    expect(sub.page).toBeLessThan(topics[i+1]?.book??142)
    expect(sub.heading).not.toMatch(/What Victor/)
    expect(JSON.stringify(sub.blocks)).not.toMatch(/What Victor/)
   }
  })
  expect(JSON.stringify({scripts,materials,topics,questions})).not.toMatch(/victor|velu|mannar/i)
 })
 it('merges curated AISC 2026 topic guides, conceptual SVGs, and expanded banks without story leaks',()=>{
  const guides={...a1,...a2,...a3,...a4,...a5,...a6} as Record<string,AiscTopic[]>
  const refs=topics.map(t=>t.ref)
  expect(Object.keys(guides)).toEqual(refs)
  let totalTopics=0
  for(const ref of refs){
   const list=guides[ref]
   expect(list.length).toBeGreaterThanOrEqual(3)
   totalTopics+=list.length
   for(const item of list){
    expect(item.overview.trim()).toBeTruthy()
    expect(item.overview).not.toMatch(/^(The children of|The child topics)/)
    expect(item.deepDive.length).toBeGreaterThan(0)
    expect(item.example.length).toBeGreaterThan(0)
    expect(item.roleRelevance.trim()).toBeTruthy()
    expect(item.examTip.trim()).toBeTruthy()
    if(item.figure){
     expect(item.figure.caption).not.toMatch(/Sub-topics within/)
     expect(item.figure.svg).toContain('<svg')
     expect(item.figure.svg).not.toMatch(/<script|onload=|onerror=|javascript:/i)
    }
   }
  }
  expect(totalTopics).toBeGreaterThanOrEqual(250)
  expect(JSON.stringify({guides,cards})).not.toMatch(/victor|velu|mannar/i)
 })
 it('aligns every Domain 1 and Domain 2 scene with slides, includes interactive drag-and-drop labs, and omits story artifacts',()=>{
  const overhauled=topics.filter(t=>/^[12]\./.test(t.ref))
  expect(overhauled).toHaveLength(14)
  for(const topic of overhauled){
   const film=scripts[topic.ref]
   const mat=materials[topic.ref]
   expect(film.labs).toHaveLength(2)
   for(const lab of film.labs??[]){
    expect(lab.afterScene).toBeGreaterThanOrEqual(0)
    expect(lab.afterScene).toBeLessThanOrEqual(3)
    expect(lab.title.trim()).toBeTruthy()
    expect(lab.prompt.trim()).toBeTruthy()
    expect(lab.why.trim()).toBeTruthy()
    if(lab.kind==='match'){
     expect(lab.pairs.length).toBeGreaterThanOrEqual(3)
    }else{
     expect(lab.steps.length).toBeGreaterThanOrEqual(3)
    }
   }
   for(let sc=0;sc<5;sc++){
    expect(mat.slides.some(sl=>sl.scene===sc)).toBe(true)
   }
   const raw=JSON.stringify({film,brief:topic.brief})
   expect(raw).not.toMatch(/oil\s+temp|water\s+monitor|transformer\s+health|outage\s+update|insulator|supplier\s+payment\s+drill|work\s+orders\s+every\s+day|three\s+years\s+of\s+customer\s+chats/i)
  }
 })
})
