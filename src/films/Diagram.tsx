import {
 Database, FileText, BrainCircuit, Cpu, UserRound, Users, KeyRound, LockKeyhole, ShieldCheck,
 TriangleAlert, Search, CircleCheck, Eye, ChartNoAxesCombined, Clock3, Network, Cloud, CodeXml,
 Bot, Scale, Target, Server, Settings, BookOpen, Fingerprint, ListChecks, Globe, Zap, MessageSquareText,
 Flag, Funnel, Box, Building2, Link2, RefreshCw, type LucideIcon
} from 'lucide-react'
import type { Scene } from './story'
import { Intro12 } from './Intro12'
import { Intro34 } from './Intro34'
import { Intro56 } from './Intro56'

export const symbols:Record<string,LucideIcon> = {
 data:Database, file:FileText, brain:BrainCircuit, chip:Cpu, user:UserRound, users:Users,
 key:KeyRound, lock:LockKeyhole, shield:ShieldCheck, alert:TriangleAlert, search:Search, check:CircleCheck,
 eye:Eye, chart:ChartNoAxesCombined, clock:Clock3, network:Network, cloud:Cloud, code:CodeXml,
 bot:Bot, scale:Scale, target:Target, server:Server, gear:Settings, book:BookOpen, fingerprint:Fingerprint,
 list:ListChecks, globe:Globe, bolt:Zap, message:MessageSquareText, flag:Flag, filter:Funnel, box:Box,
 building:Building2, link:Link2, refresh:RefreshCw,
}

type Props={s:Scene;t:number;onPick?:(beatIndex:number)=>void}
const ix=[0,1,2]
const xs=[115,360,605]
const clamp=(t:number)=>Math.min(1,Math.max(0,t))
const ease=(t:number)=>1-(1-clamp(t))**3
const tone=(i:number,t:number)=>Math.floor(t)===i?'currentColor':i<t?'#83bfc2':'#7189a0'
const pos=(x:number,y:number)=>'translate('+x+' '+y+')'

function pickHandlers(i:number,onPick?:(beatIndex:number)=>void){
 if(!onPick)return {}
 return {
  role:'button' as const,
  tabIndex:0,
  style:{cursor:'pointer',pointerEvents:'auto' as const},
  onClick:(e:React.MouseEvent)=>{e.stopPropagation();onPick(i)},
  onKeyDown:(e:React.KeyboardEvent)=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();onPick(i)}
  }
 }
}

function NodeLabel({label,active,y}:{label:string;active:boolean;y:number}){
 const w=Math.max(92,Math.min(182,label.length*8.4+24))
 return <g transform={pos(0,y)}>
  <rect x={-w/2} y="-13" width={w} height="24" rx="12" fill="#0c1d2e" stroke={active?'currentColor':'#314b63'} strokeWidth={active?1.5:1}/>
  <text y="3" textAnchor="middle" fontSize="13.5" fontWeight={active?700:550} fill={active?'#effffe':'#b6cadf'}>{label}</text>
 </g>
}

// Motion comes entirely from the media clock, so scrubbing, speed changes and
// pause produce the same diagram at the same spoken word.
function Gear({size,angle}:{size:number;angle:number}){
 return <circle r={size} stroke="currentColor" strokeWidth="4" pathLength="96" strokeDasharray="0.6 2.4" transform={'rotate('+angle+')'} opacity=".62"/>
}
function Token({i,s,t,r=49}:{i:number;r?:number}&Props){
 const Item=symbols[s.beats[i][1]]
 const focus=Math.floor(t)===i
 const spin=t*220
 return <g color={tone(i,t)} fill="none">
  {focus&&<circle r={r*1.6} fill="url(#filmHalo)" />}
  <circle r={r} stroke="currentColor" strokeWidth="2" fill="#0e2334" />
  <circle r={r-5} fill="currentColor" fillOpacity=".08" />
  {focus&&<>
   <Gear size={r+10} angle={spin/3}/>
   <circle r={r+5} stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
    pathLength={100} strokeDasharray="10 15" transform={'rotate('+spin+')'}/>
   <g transform={'rotate('+-spin+')'}><circle cx={r+5} r="3.5" fill="#efffff" /></g>
  </>}
  <Item x={-r/2} y={-r/2} width={r} height={r} strokeWidth={1.55} />
 </g>
}

function Flow({s,t,onPick}:Props){
 const gate=s.type==='gate'
 const active=Math.floor(t)
 return <>
  {[0,1].map(i=><g key={i} transform={pos(xs[i]+57,102)}>
    <path d="M0 0H129m-9 -9l9 9-9 9" fill="none" stroke={tone(i,t)} opacity=".7" strokeWidth="2"/>
    {[-13,13].map(y=><path key={y} d={'M0 '+y+'H112'} stroke={tone(i,t)} strokeDasharray="3 8" strokeDashoffset={-120*t} opacity=".6"/>)}
    {i<=active&&[0,1,2].map(n=>{
      const phase=(t*3.2+n/3)%1
      return <g key={n} transform={pos(117*phase,0)} opacity={Math.sin(phase*Math.PI)}>
       <circle r="13" fill="url(#filmHalo)"/><rect width="10" height="6" x="-5" y="-3" rx="2" fill="currentColor"/>
      </g>
    })}
  </g>)}
  {gate&&<g transform={pos(360,102)} stroke="currentColor" fill="none">
   {[-1,1].map(d=><g key={d} transform={pos(0,d*(t<2?3:32*ease((t-2)*3)))}>
    <path d={'M-75 0v'+d*57+'l18 '+d*18+'H57L75 '+d*57+'V0'} strokeWidth="3" opacity=".85"/>
    <path d={'M-68 0v'+d*52+'l16 '+d*16+'H52L68 '+d*52+'V0'} opacity=".35"/>
   </g>)}
   {active===1&&<path d={'M-76 '+(Math.sin(32*t)*56)+'h152'} strokeWidth="2"/>}
  </g>}
  {xs.map((x,i)=><g key={i} transform={pos(x,102+(active===i?Math.sin(t*16)*3:0))} {...pickHandlers(i,onPick)}>
   <Token s={s} t={t} i={i} r={active===i?51:40}/>
   <ellipse cy="81" rx={active===i?56:36} ry="6" stroke={tone(i,t)} strokeWidth="1.6" fill={tone(i,t)} fillOpacity=".07"/>
   {active===i&&<ellipse cy="81" rx={28+Math.cos(t*15)*4} ry="3.5" fill="currentColor" opacity=".6"/>}
   <NodeLabel label={s.beats[i][0]} active={active===i} y={118}/>
  </g>)}
 </>
}

function Layers({s,t,onPick}:Props){
 return <>
  <path d="M190 20V228M310 20V228" stroke="currentColor" strokeDasharray="3 5" opacity=".4"/>
  {[2,1,0].map(i=>{
   const current=Math.floor(t)===i
   const rise=current?5+4*Math.sin(t*14):0
   const y=62+i*59
   const Item=symbols[s.beats[i][1]]
   return <g key={i} color={tone(i,t)} {...pickHandlers(i,onPick)}>
    <g transform={pos(244,y-rise)}>
     <path d="M-150 0V14L0 57 150 14V0Z" fill="#102237" stroke="currentColor" strokeWidth="1.6"/>
     <path d="M0 43V57L150 14V0Z" fill="currentColor" opacity=".35"/>
     <path d="M-150 0L0-43 150 0 0 43Z" stroke="currentColor" strokeWidth="2" fill="#102334"/>
     <path d="M-150 0L0-43 150 0 0 43Z" fill="currentColor" fillOpacity={current?.32:.11}/>
     <path d="M-123 0L0-34 123 0 0 34Z" stroke="currentColor" strokeDasharray="7 10" strokeDashoffset={-155*t} opacity=".8" fill="none"/>
     <g transform="scale(1 .55)"><Item width="51" height="51" x="-25.5" y="-25.5"/></g>
    </g>
    <path d={'M394 '+(y-rise)+' L450 '+(y-4)+' H472'} fill="none" stroke="currentColor" strokeWidth="2"/>
    <circle cx="472" cy={y-4} r="4" fill="currentColor"/>
    <text x="493" y={y+3} fontSize="20" fontWeight="600" fill={current?'#effffe':'#acbfd1'}>{s.beats[i][0]}</text>
   </g>
  })}
 </>
}

function Compare({s,t,onPick}:Props){
 return <>{xs.map((x,i)=>{
 const selected=Math.floor(t)===i
 const Item=symbols[s.beats[i][1]]
 return <g key={i} transform={pos(x,106)} color={tone(i,t)} {...pickHandlers(i,onPick)}>
  {selected&&<ellipse rx="116" ry="104" fill="url(#filmHalo)"/>}
  <g transform={pos(0,selected?Math.sin(t*15)*3-6:5)}>
    <path d="M-84 36L0 4 84 36V53L0 86 -84 53Z" stroke="currentColor" strokeWidth="2" fill="#0d2534"/>
    <path d="M-84 36L0 68 84 36V53L0 86 -84 53Z" fill="currentColor" opacity=".18"/>
    <path d="M-72 51L0 77 72 51" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="10 9" strokeDashoffset={-160*t}/>
    <path d="M-84 36L-64-81H64L84 36L0 68Z" fill="url(#filmBeam)" opacity={selected?1:.32}/>
    <ellipse cy="35" rx="48" ry="15" fill="currentColor" opacity=".18"/>
    {selected&&ix.map(k=>{
      const z=(t*4+k/3)%1
      return <ellipse key={k} cy={36-z*94} rx={51+z*12} ry={15+z*7} stroke="currentColor" fill="none" opacity={.55*(1-z)}/>
    })}
    <g transform={pos(0,-22)}><Item x={-37} y={-37} width="74" height="74" strokeWidth="1.45"/>
    {selected&&ix.map(k=><circle key={k} cx={Math.sin(15*t+k*2.094)*68} cy={Math.cos(15*t+k*2.094)*32} r="2.5" fill="#e4fffd"/>)}
    </g>
   </g>
   <NodeLabel label={s.beats[i][0]} active={selected} y={115}/>
   {i!==2&&<path d="M122 -70V78" stroke="#98b8d7" strokeDasharray="3 7" opacity=".33"/>}
 </g>
 })}</>
}

function Timeline({s,t,onPick}:Props){
 return <>
   <path d="M38 168H682" stroke="#314960" strokeWidth="3"/>
   <path d="M38 168H682" stroke="currentColor" pathLength="3" strokeWidth="3" strokeDasharray={t+' 3'}/>
   {Array.from({length:49},(_,i)=><path key={i} d={'M'+(38+i*644/48)+' 179v'+(i%4?5:13)} stroke={i/16<t?'currentColor':'#56728a'} strokeWidth="2"/>)}
   <g transform={pos(38+t*644/3,168)}><circle r="21" fill="url(#filmHalo)"/><circle r="5" fill="#fff"/></g>
   {ix.map(i=><g key={i} transform={pos(145+215*i,78)} {...pickHandlers(i,onPick)}>
    <path d="M0 41V90" stroke={tone(i,t)} strokeDasharray="4 3" strokeWidth="2" />
    <Token i={i} t={t} s={s} r={42}/>
    <circle cy="90" r="8" stroke={tone(i,t)} strokeWidth="3" fill={t>=i+.5?'currentColor':'#122433'}/>
    <NodeLabel label={s.beats[i][0]} active={Math.floor(t)===i} y={142}/>
   </g>)}
 </>
}
function Cycle({s,t,onPick}:Props){
 const nodes=[[164,132],[360,58],[556,132]]
 const labelY=[74,76,74]
 return <>
  <path d="M164 132Q206 58 360 58T556 132Q360 236 164 132" stroke="#39566d" fill="none" strokeWidth="4"/>
  <path d="M164 132Q206 58 360 58T556 132Q360 236 164 132" stroke="currentColor" fill="none" pathLength="100" strokeWidth="3" strokeDasharray="1 3" strokeDashoffset={-t*44}/>
  <g transform={pos(360,138)}><RefreshCw width="34" height="34" x="-17" y="-17" transform={'rotate('+t*210+')'}/></g>
  {nodes.map(([x,y],i)=><g key={i} transform={pos(x,y)} {...pickHandlers(i,onPick)}>
   <Token s={s} i={i} t={t} r={40}/>
   <NodeLabel label={s.beats[i][0]} active={Math.floor(t)===i} y={labelY[i]}/>
  </g>)}
  <path d="M251 66L271 67 258 83M464 66L478 82 458 84M366 180L351 188 366 198" stroke="currentColor" strokeWidth="3" fill="none"/>
 </>
}

const layouts={flow:Flow,gate:Flow,layers:Layers,compare:Compare,cycle:Cycle,timeline:Timeline}

export function Diagram({s,t,first,refId,onPick}:Props&{first:boolean;refId:string}){
 const Content=layouts[s.type]
 const Intro=+refId[0]<=2?Intro12:+refId[0]<=4?Intro34:Intro56
 return <svg className="film-art" viewBox={first?'0 0 720 230':'0 0 720 250'} aria-hidden={onPick?undefined:'true'} focusable="false">
  <defs>
   <radialGradient id="filmHalo"><stop stopColor="currentColor" stopOpacity=".6"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></radialGradient>
   <linearGradient id="filmBeam" x1="0" y1="1" x2="0" y2="0"><stop stopColor="currentColor" stopOpacity=".38"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient>
  </defs>
  {first?<Intro refId={refId} t={t}/>:<Content s={s} t={t} onPick={onPick}/>}
 </svg>
}
