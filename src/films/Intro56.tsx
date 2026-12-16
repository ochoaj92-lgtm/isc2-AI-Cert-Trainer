import { useId, type ReactNode } from 'react'
import { CodeXml, FileCheck2, Flag, Link2, ListChecks, LockKeyhole, Phone, RefreshCcw, Users } from 'lucide-react'

const cyan = '#96eaff', gold = '#ffc269', rose = '#f58a9f', white = '#dffaff'
const ink = '#102537', steel = '#17354a', accent = 'currentColor'
const turn = Math.PI * 2
const wave = (n:number) => Math.sin(turn * n)
const progress = (t:number) => Math.min(1, Math.max(0, t))
const ease = (t:number) => (1 - Math.cos(Math.PI * progress(t))) / 2
const focus = (t:number,i:number) => ease((t-i)*4+1) * ease((i+1-t)*4+1)
const pos = (x:number,y:number,s=1) => `translate(${x} ${y}) scale(${s})`
const seq = (n:number) => Array.from({length:n},(_,i)=>i)

function Label({x,y,children,c=white,size=22}:{x:number;y:number;children:ReactNode;c?:string;size?:number}) {
  return <text x={x} y={y} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontWeight="600" fontSize={size} fill={c} stroke="none">{children}</text>
}

// A solid conduit with a moving illuminated segment. Path units scale with each route.
function Route({d,t,c=cyan}:{d:string;t:number;c?:string}) {
  return <g stroke={c}>
    <path d={d} strokeWidth="5" opacity=".13"/>
    <path d={d} strokeDasharray="2 6" opacity=".65"/>
    <path d={d} pathLength="100" strokeWidth="3.5" strokeDasharray="8 92" strokeDashoffset={-t*180}/>
  </g>
}

type Mark = {x:number;y:number;s?:number;c?:string}
type Motion = Mark & {t:number}

function Beacon({x,y,t,c=gold,s=1}:Motion) {
  const p = (t*2)%1
  return <g transform={pos(x,y,s)} stroke={c}>
    <circle r={12+24*p} opacity={.7*(1-p)} />
    <circle r="12" fill={ink} strokeWidth="3"/>
    <circle r="5" fill={c}/>
  </g>
}

function Warning({x,y,t,s=1,c=gold}:Motion) {
  return <g transform={pos(x,y,s)} stroke={c}>
    <path d="M-4-23Q0-30 4-23L28 18Q32 25 24 25H-24Q-32 25-28 18Z" strokeWidth="10" opacity=".15"/>
    <path d="M-4-23Q0-30 4-23L28 18Q32 25 24 25H-24Q-32 25-28 18Z" strokeWidth="3" fill={ink}/>
    <path d="M0-8V5M0 14V15" strokeWidth="6" opacity={.8+.2*wave(t*2)}/>
  </g>
}

function Seal({x,y,t,s=1,c=cyan}:Motion) {
  return <g transform={pos(x,y,s)} stroke={c}>
    <path d="M0-33Q14-24 30-22V-5Q30 18 0 35Q-30 18-30-5V-22Q-14-24 0-33Z" fill={ink} strokeWidth="3"/>
    <path d="M0-28Q14-20 25-18V-5Q25 16 0 29Z" fill={c} opacity=".2"/>
    <path d="M-14 0l9 9 20-21" strokeWidth="5" stroke={white} opacity={.86+.14*wave(2*t)}/>
  </g>
}

function Sheet({x,y,s=1,c=cyan}:Mark) {
  return <g transform={pos(x,y,s)} stroke={c}>
    <path d="M-44-52Q-44-60-36-60H19L44-35V52Q44 60 36 60H-36Q-44 60-44 52Z" fill={ink} strokeWidth="2.5"/>
    <path fill={c} opacity=".15" d="M-41-51Q-41-57-34-57H16L-41 0Z"/>
    <path fill={steel} d="M18-60V-35H44"/>
    <path strokeWidth="5" d="M-27-32H-4"/>
    <path opacity=".7" strokeWidth="3" d="M-27-12H26M-27 1H18M-27 14H26M-27 27H4"/>
  </g>
}

function Lens({x,y,s=1}:Mark) {
  return <g transform={pos(x,y,s)}>
    <path d="M28 28L58 58" stroke={ink} strokeWidth="17"/>
    <path d="M28 28L58 58" stroke={gold} strokeWidth="11"/>
    <circle r="40" fill={cyan} fillOpacity=".13" strokeWidth="7" stroke={ink}/>
    <circle r="40" stroke={white} strokeWidth="4"/>
    <path d="M-29-9Q-24-26-8-29" strokeWidth="4" stroke={white}/>
  </g>
}

function Storage({x,y,s=1,c=cyan,t}:Motion) {
  return <g transform={pos(x,y,s)} stroke={c}>
    {[23,-5,-33].map((v,i)=><g key={v} transform={pos(0,v)}>
      <path d="M-62 0V25C-62 47 62 47 62 25V0Z" fill={ink} strokeWidth="2.5"/>
      <ellipse rx="62" ry="16" fill={steel}/>
      <path strokeWidth="5" opacity=".22" d="M-51 14v10M-43 17v9M-35 20v8"/>
      <path strokeWidth="5" d="M32 24h3M45 21h3" opacity={.65+.35*wave(2*t-i/3)}/>
    </g>)}
    <ellipse cy="-33" rx="37" ry="9" strokeDasharray="28 8" strokeDashoffset={-60*t}/>
  </g>
}

function Clock({x,y,t,c=cyan,s=1}:Motion) {
  return <g transform={pos(x,y,s)}>
    <circle r="47" fill={ink} stroke={c} strokeWidth="3"/>
    <circle r="40" stroke={c} strokeWidth="3" strokeDasharray="1 5" pathLength="360" opacity=".45"/>
    {seq(12).map(i=><path key={i} d="M0-34V-30" stroke={white} transform={`rotate(${i*30})`}/>)}
    <path d="M0 0V-22" stroke={white} transform={`rotate(${-55+t*27})`} strokeWidth="5"/>
    <path d="M0 6V-31" stroke={gold} transform={`rotate(${20+t*324})`} strokeWidth="3"/>
    <circle r="4" fill={gold} stroke="none"/>
  </g>
}

function Monitor({x,y,s=1,c=cyan,children}:Mark & {children:ReactNode}) {
  return <g transform={pos(x,y,s)} stroke={c}>
    <path d="M-14 49L-19 73H19L14 49M-40 74H40" fill={steel} strokeWidth="3"/>
    <rect x="-99" y="-68" width="198" height="124" rx="10" fill={steel} strokeWidth="2.5"/>
    <rect x="-91" y="-60" width="182" height="102" rx="5" fill={ink} strokeWidth="1"/>
    <path d="M69 49h11" strokeWidth="4"/>
    {children}
  </g>
}

function Pylon({x,y,s=1,c=cyan}:Mark) {
  return <g transform={pos(x,y,s)} stroke={c}>
    <path d="M-29 70L-12 0L-6-56L0-72L6-56L12 0L29 70M-32 70H32" fill={ink} strokeWidth="3"/>
    <path d="M-22 45H22L-14 7H14L-9-32H9L-4-58M-28 68L22 45M28 68L-22 45L14 7L-9-32L4-58" opacity=".75"/>
    <path d="M-7-52L-34-35H34L7-52M-10-25L-45-4H45L10-25" fill={steel}/>
    <path d="M-33-35v9M33-35v9M-44-4v9M44-4v9" stroke={gold} strokeWidth="4"/>
  </g>
}

function Chart({t,irregular=false,c=cyan}:{t:number;irregular?:boolean;c?:string}) {
  const d = seq(69).map(i=>{
    const amplitude = irregular && i>29 ? 29 : 7
    const v = amplitude*wave(i*.083-t*1.5) + (irregular && i>29 ? 9*wave(i*.35) : 0)
    return (i?'L':'M') + (i*2.5-85)+' '+(v-8)
  }).join(' ')
  return <g stroke={c}>
    <path d="M-85-35H85M-85-10H85M-85 15H85M-60-55V35M-20-55V35M20-55V35M60-55V35" strokeWidth="1" opacity=".22"/>
    <path d={d+'L85 37H-85Z'} fill={c} opacity=".1" stroke="none"/>
    <path d={d} strokeWidth="3"/>
    <path d="M0-54V36" transform={pos(168*((t*.8+.43)%1)-84,0)} opacity=".6" stroke={white}/>
  </g>
}

function Storm({x,y,s=1,t,c=cyan}:Motion) {
  return <g transform={pos(x,y,s)}>
    {seq(13).map(i=><path key={i} stroke={c} strokeWidth="3" d="M0 0l-6 14"
      transform={pos(-76+12*i,4+((t*160+i*27)%62))} opacity={.42+.25*wave(i*.46+t)}/>)}
    <path d="M-76 18A31 31 0 0 1-65-42Q-58-81-15-69Q12-64 18-40Q41-49 56-27A24 24 0 0 1 70 18Z" fill={ink} stroke={c} strokeWidth="3"/>
    <path d="M-83 5Q-66-16-40-7Q-20-54 24-21Q58-29 69 12H-75Z" stroke="none" fill={c} opacity=".16"/>
    <path d="M-65-42Q-42-42-36-26M18-40L16-29" stroke={c}/>
    <BoltMark x={-8} y={28} s={1+.08*wave(3*t)}/>
  </g>
}

function BoltMark({x,y,s=1}:Mark) {
  return <path transform={pos(x,y,s)} d="M4-31L-19 5H-3L-12 35L20-6H5L14-31Z" stroke={gold} fill={gold}/>
}

function Truck({x,y,t,s=1,c=cyan}:Motion) {
  return <g transform={pos(x,y,s)}>
    <ellipse cy="40" rx="98" ry="10" stroke="none" fill={ink}/>
    <g stroke={c} transform={pos(0,wave(3*t))}>
      <path d="M-85 23V-34Q-85-40-79-40H23L35-26H57L78 2L87 7V24H-85Z" fill={steel} strokeWidth="3"/>
      <path d="M29 1V-20H54L69 1Z" fill={cyan} fillOpacity=".4"/>
      <path d="M20-34V22M-73-31V10M32 9H40" opacity=".5"/>
      <path d="M-75-49H7M-60-49V-41M-8-49V-41" strokeWidth="4"/>
      <path d="M-83 12H15" stroke={gold} strokeWidth="5"/>
      <path d="M76 13H86" stroke={white} strokeWidth="6"/>
      <BoltMark x={-30} y={-14} s={.55}/>
    </g>
    {[-52,54].map(xx=><g key={xx} transform={pos(xx,25)}>
      <circle r="17" fill={ink} stroke={white} strokeWidth="3"/>
      <circle r="9" stroke={c} strokeDasharray="2 5" strokeWidth="4" transform={`rotate(${700*t})`}/>
    </g>)}
  </g>
}

// Operations and incident response
function Rollback({t}:{t:number}) {
  return <>
    <path d="M14 64Q80 111 140 72M14 107Q75 151 170 106M187 67Q213 92 269 89" stroke={cyan} opacity=".48"/>
    <Pylon x={61} y={136} s={.66} c={steel}/>
    <Pylon x={158} y={105} s={1.03}/>
    <Route d="M118 144H176L213 117H285" t={t}/>
    <Monitor x={355} y={111} s={1.19} c={accent}>
      <Chart t={t} irregular c={accent}/>
    </Monitor>
    <Warning x={462} y={56} t={t}/>
    <Route d="M581 114H485" t={t} c={gold}/>
    <Sheet x={615} y={132} s={.91}/>
    <Sheet x={593} y={127} s={.91} c={accent}/>
    <g transform={pos(576,94,1+.08*focus(t,1))}>
      <Clock x={0} y={0} t={t*.24} c={gold}/>
      <path d="M-60-7a61 61 0 0 1 106-33l-14-4m14 4v-14" stroke={gold} strokeWidth="3"/>
    </g>
    <circle cx="628" cy="161" r="26" fill={ink} stroke={gold}/>
    <Label x={628} y={171} c={gold} size={32}>?</Label>
  </>
}

function Conversation({x,y,s=1,c=cyan,t}:Motion) {
  return <g transform={pos(x,y,s)} stroke={c} strokeWidth="2.5">
    <path d="M-65-37H65Q78-37 78-24V24Q78 37 65 37H-30L-54 53V37H-65Q-78 37-78 24V-24Q-78-37-65-37Z" fill={ink}/>
    <circle cx="-46" cy="-6" r="10" fill={steel}/>
    <path d="M-62 17q16-22 32 0" fill={steel}/>
    <path d="M-14-13H56M-14 1H46M-14 15H28" strokeWidth="4" opacity=".8"/>
    <circle cx="57" cy="15" r={3+wave(t*2)} fill={c}/>
  </g>
}

function Trace({t}:{t:number}) {
  return <>
    <Route d="M141 92H232L267 119H330" t={t} c={accent}/>
    <Route d="M151 150H239L267 119" t={t+.12}/>
    <Conversation x={131} y={140} t={t} s={.87}/>
    <Conversation x={137} y={82+4*wave(t)} t={t} c={accent}/>
    <Route d="M390 113H455L518 48H624M455 113H624M455 113L518 178H624" t={t}/>
    <ellipse cx={350} cy={126} rx={100} ry={68} stroke={cyan} strokeDasharray="48 10 2 10" strokeDashoffset={-t*76} opacity=".7"/>
    <Storage x={350} y={100} t={t} s={1.14} c={accent}/>
    <Beacon x={455} y={113} t={t} s={.6}/>
    {[48,113,178].map((y,i)=><g key={y} transform={pos(594,y)}>
      <rect x="-62" y="-24" width="124" height="48" rx="8" fill={ink} stroke={i===1?gold:cyan}/>
      <circle cx="-38" r="10" stroke={accent} strokeWidth="3"/>
      <path d="M-34 0h18m-6 0v6" stroke={accent} strokeWidth="3"/>
      <path d="M-4-8H27M-4 2H42M-4 12H18" stroke={cyan} strokeWidth="3" opacity=".72"/>
      <path d="M-51-20H51" stroke={white} opacity={.6*focus(t,2)} transform={pos(0,40*((t+i/3)%1))}/>
    </g>)}
  </>
}

function Address({t}:{t:number}) {
  return <>
    {[57,116,175].map((y,i)=><g transform={pos(125+9*wave(t+i*.25),y)} key={y}>
      <rect x="-79" y="-22" rx="9" width="158" height="44" fill={ink} stroke={i===1?cyan:accent}/>
      <path d="M-62-6H-18M-62 6H-5" stroke={white} strokeWidth="4" opacity=".75"/>
      <Link2 x={23} y={-16} width={32} height={32} color={gold} strokeWidth={2.5}/>
    </g>)}
    <Route d="M212 57H245L308 116H433L490 67H564M212 116H300M212 175H245L308 116M433 116L490 164H564" t={t} c={gold}/>
    <g transform={pos(360,111)}>
      {[72,87].map((r,i)=><circle key={r} r={r} stroke={accent} strokeDasharray={i?'3 10':'44 15 5 15'} strokeDashoffset={t*(i?-35:72)} opacity=".55"/>)}
      <circle r="62" fill={ink} stroke={accent} strokeWidth="3"/>
      <Warning x={0} y={-16} s={1.07} t={t}/>
      <Label x={0} y={38} size={23}>10:40</Label>
    </g>
    <g transform={pos(578,114)} stroke={cyan}>
      <circle r="64" fill={ink}/>
      <path d="M-44-3V-9a44 44 0 0 1 88 0V-3" strokeWidth="6"/>
      <path d="M-50-1h13v27h-13q-13 0-13-13T-50-1ZM50-1H37v27h13q13 0 13-13T50-1ZM45 27q-2 22-33 20" strokeWidth="3" fill={steel}/>
      <path d="M14 46H2" stroke={white} strokeWidth="7"/>
      <Phone x="-23" y="-22" width="46" height="46" color={white}/>
      {[-1,1].map(side=><path key={side} transform={`scale(${side} 1)`} d="M74-13q15 24 0 48M84-23q22 31 0 68" opacity={.6+.3*wave(2*t)} strokeWidth="3"/>)}
    </g>
  </>
}

function Notices({t}:{t:number}) {
  return <>
    <Route d="M190 110H316" t={t} c={accent}/>
    <Route d="M531 110H430" t={t+.25}/>
    <Monitor x={131} y={118} s={.89} c={accent}>
      <CodeXml x="-51" y="-52" width="97" height="85" color={white} strokeWidth="1.6"/>
    </Monitor>
    <Warning x={207} y={58} t={t} c={gold} s={.9}/>
    <g transform={pos(585,106)} stroke={cyan}>
      <path d="M-58-32V42L-34 62H34L58 42V-32" fill={ink} strokeWidth="3"/>
      <ellipse cy="-32" rx="58" ry="15" fill={steel}/>
      <path d="M-47 51L-53 88M47 51L53 88M-52 85L43 55M-43 55L52 85" strokeWidth="4"/>
      <path d="M0-11C-47 45-4 54 0 54S47 45 0-11Z" fill={cyan} fillOpacity=".34" strokeWidth="3"/>
      <path d="M-13 31q-1 10 9 13" strokeWidth="4" stroke={white}/>
      <path d="M61 29H72V53H82" strokeWidth="6"/>
      <path d="M82 62v7" transform={pos(0,(t*65)%24)} strokeWidth="5" opacity={1-((t*65)%24)/24}/>
    </g>
    <Warning x={632} y={65} t={t+.23} c={rose} s={.9}/>
    <g transform={pos(361,120)} stroke={accent}>
      <rect x="-69" y="-82" width="138" height="170" fill={steel} rx="11" strokeWidth="3"/>
      <rect x="-58" y="-70" width="116" height="147" fill={ink} rx="4"/>
      <rect x="-30" y="-92" width="60" height="29" fill={ink} strokeWidth="3" rx="6"/>
      <path d="M-12-78H12" stroke={white} strokeWidth="4"/>
      {[-31,5,41].map((y,i)=><g key={y} transform={pos(0,y)} stroke={i===1?cyan:i===2?accent:gold}>
        <rect x="-46" y="-11" width="21" height="21" rx="4"/>
        <path d="M-42 0l5 6 8-13" pathLength="1" strokeDasharray="1" strokeDashoffset={1-ease(3*t-i+.4)} strokeWidth="3"/>
        <path d="M-11-4H43M-11 6H28" strokeWidth="4" opacity=".85"/>
      </g>)}
    </g>
  </>
}

function Pause({t}:{t:number}) {
  const halted = ease((t-1.6)*2)
  return <>
    <Sheet x={110} y={110} c={gold} s={1.24}/>
    <Warning x={154} y={154} t={t} c={rose}/>
    <Route d="M168 108H283" t={t} c={gold}/>
    <g opacity={1-.77*halted}>
      {[49,115,181].map((y,i)=><g key={y}>
        <Route d={`M425 115H475L536 ${y}H588`} t={t+i/7} c={rose}/>
        <Conversation x={609} y={y} c={rose} t={t} s={.68}/>
      </g>)}
    </g>
    <g transform={pos(354,115)}>
      <circle r="86" stroke={accent} opacity=".42" strokeWidth="10" pathLength="120" strokeDasharray="0.6 1.4"/>
      <circle r="86" stroke={gold} strokeWidth="8" pathLength="100" strokeDasharray="100" strokeDashoffset={-32+26*progress(t/2)} transform="rotate(-90)"/>
      <circle r="71" fill={ink} stroke={accent} strokeWidth="3"/>
      <Label x={0} y={-17} size={25}>10:50</Label>
      <g transform={pos(0,23,1+.17*halted)} fill={rose} stroke="none">
        <rect x="-22" y="-18" width="15" height="36" rx="4"/>
        <rect x="7" y="-18" width="15" height="36" rx="4"/>
      </g>
    </g>
    <g opacity={halted}><path d="M493 32V198" stroke={cyan} strokeWidth="5"/><Seal x={493} y={115} t={t}/></g>
  </>
}

function Investigation({t}:{t:number}) {
  const scanX = 197 + 263*ease(t/2.5) + 9*wave(t)
  return <>
    <path d="M79 178H635" stroke={cyan} opacity=".5"/>
    <Sheet x={100} y={95} c={gold}/>
    <Sheet x={116} y={106} c={accent}/>
    <path d="M93 121H141" stroke={gold} strokeWidth="6"/>
    <Route d="M145 121H264L291 87H419L444 115H534" t={t} c={gold}/>
    <g transform={pos(342,99,.87)}>
      <Storage x={0} y={0} t={t}/>
      <path d="M-10 3H17M-10 30H17" strokeWidth="5" stroke={gold}/>
    </g>
    {[0,1,2].map(i=><Conversation key={i} x={557+i*18} y={73+i*30} s={.87} t={t} c={i===2?accent:cyan}/>)}
    <rect x={544} y={109} width={109} height={42} rx={10} stroke={gold} fill={ink}/>
    <Label x={598} y={138} size={26} c={gold}>212</Label>
    {[115,343,582].map((x,i)=><Beacon key={x} x={x} y={178} s={.53} t={t+.2*i} c={i===1?cyan:gold}/>)}
    <Label x={115} y={209}>23:10</Label>
    <Label x={582} y={209}>10:40</Label>
    <g transform={pos(scanX,105+8*wave(.7*t))}>
      <Link2 x="-19" y="-19" width="38" height="38" color={gold}/>
      <Lens x={0} y={0} s={1.12}/>
    </g>
  </>
}

function Recovery({t}:{t:number}) {
  const restore = ease((t-1)*1.4)
  return <>
    <Route d="M145 126H282M438 126H574" t={-t} c={cyan}/>
    <g transform={pos(130,113)}>
      <Storage x={0} y={-2} t={t} s={1.1} c={cyan}/>
      <Seal x={55} y={39} t={t} c={cyan}/>
    </g>
    <g opacity={1-.52*restore} transform={pos(588,113)}>
      <Storage x={0} y={-2} t={t} s={1.1} c={rose}/>
      <Warning x={52} y={41} t={t} c={gold} s={1.2}/>
    </g>
    <g transform={pos(359,114)}>
      <circle r={88} stroke={accent} strokeDasharray="2 9" opacity=".65"/>
      <Clock x={0} y={0} t={-(.5+.42*restore+.05*wave(t))} s={1.28} c={white}/>
      <g transform={`rotate(${-190*restore-26*t})`} stroke={cyan} strokeWidth="5">
        <path d="M75 0A75 75 0 0 0-69-30l-3-21m3 21l19-3M-75 0A75 75 0 0 0 69 30l3 21m-3-21l-19 3"/>
      </g>
    </g>
  </>
}

// Threat modeling, assurance and remediation
function Operator({x,y,c=gold,s=1}:Mark) {
  return <g transform={pos(x,y,s)} stroke={c}>
    <path d="M-57 64V47Q-57 30-39 23L-14 13H14L39 23Q57 30 57 47V64Z" fill={steel} strokeWidth="3"/>
    <path d="M-16 4V20L0 37L16 20V4" fill={ink}/>
    <path d="M-32-29V-3Q-31 11-14 18Q0 24 14 18Q31 11 32-3V-29Z" strokeWidth="3" fill={ink}/>
    <path d="M-35-27Q-35-64 0-64T35-27Z" strokeWidth="3" fill={steel}/>
    <path d="M-9-40L-6-66H6L9-40M-42-27H42" strokeWidth="6" />
    <path d="M-32 26V63M32 26V63M-32 46H-16" strokeWidth="7" opacity=".65"/>
    <path d="M-15-12h3M12-12h3" stroke={white} strokeWidth="5"/>
  </g>
}

function Workshop({t}:{t:number}) {
  const nodes = [[241,68],[241,140],[349,105],[473,68],[473,140]]
  return <>
    <rect x={171} y={24} width={378} height={166} rx="12" fill={ink} stroke={cyan} strokeWidth="3"/>
    <path d="M181 178H538M206 188V209M512 188V209" stroke={cyan} strokeWidth="5"/>
    <Route d="M241 68H280L316 105H349L393 105L434 68H473" t={t}/>
    <Route d="M241 140H280L316 105H349L393 105L434 140H473" t={t+.3} c={gold}/>
    <path d="M295 36V166M414 36V166" strokeDasharray="4 6" stroke={white} opacity=".65"/>
    {nodes.map(([x,y],i)=><g key={i} transform={pos(x,y,i===2?1.2:1)}>
      <rect x="-21" y="-21" width="42" height="42" fill={steel} stroke={i===4?gold:cyan} strokeWidth="2.5" rx={i===2?21:7}/>
      {i===0?<Users x="-14" y="-14" width="28" height="28" color={white}/>:i===1?<FileCheck2 x="-14" y="-14" width="28" height="28" color={white}/>:i===2?<CodeXml x="-15" y="-15" width="30" height="30" color={white}/>:i===3?<LockKeyhole x="-14" y="-14" width="28" height="28" color={white}/>:<Flag x="-14" y="-14" width="28" height="28" color={gold}/>}
    </g>)}
    <Beacon x={295+119*ease(t-1)} y={104} c={gold} s={.57} t={t}/>
    <Operator x={96} y={139} s={1.05}/>
    <Operator x={624} y={139} s={1.05} c={cyan}/>
    <path d={`M137 181L174 144L${204+68*ease(t)} ${101+5*wave(t)}`} stroke={gold} strokeWidth="4"/>
  </>
}

function Calendar({x,y,c=cyan,s=1,children}:Mark & {children:ReactNode}) {
  return <g transform={pos(x,y,s)} stroke={c}>
    <rect x="-65" y="-64" width="130" height="128" rx="12" fill={ink} strokeWidth="3"/>
    <path d="M-63-36V-54Q-63-63-52-63H52Q63-63 63-54V-36Z" fill={c} opacity=".44"/>
    <path d="M-33-75V-52M33-75V-52" strokeWidth="9" stroke={white}/>
    <path d="M-64-35H64" strokeWidth="3"/>
    {children}
  </g>
}

function Update({t}:{t:number}) {
  return <>
    <Route d="M173 113H212L258 62H365L428 113H513" t={t}/>
    <Route d="M173 113H212L258 164H365L428 113H513" t={t+.25} c={gold}/>
    <Calendar x={123} y={114} c={accent}>
      <Label x={0} y={30} size={56}>30</Label>
      <path d="M-43 48H43" opacity=".35" strokeWidth="5"/>
      <path d="M-43 48H43" pathLength="1" strokeDasharray="1" strokeDashoffset={.2+t*.21} stroke={gold} strokeWidth="5"/>
    </Calendar>
    {[62,164].map((y,i)=><g key={y} transform={pos(314,y,1+.06*focus(t,i))} stroke={i?gold:cyan}>
      <path d="M-40-17H-48M-40 0H-48M-40 17H-48M40-17H48M40 0H48M40 17H48" strokeWidth="4"/>
      <rect x="-40" y="-30" width="80" height="60" rx="9" fill={ink} strokeWidth="3"/>
      <Label x={0} y={9} size={28}>v{i+1}</Label>
    </g>)}
    <Monitor x={559} y={112} c={cyan}>
      <path d="M-83 10L-56-10L-42-3L-20-27L8-12L30-23L56-7L79-29" stroke={cyan} strokeWidth="3"/>
      <path d="M-83 15L-56-4L-42 4L-20-19L8 14L30 4L56 17L79 1" stroke={gold} strokeWidth="3"/>
      <path d="M0-50V33" stroke={white} transform={pos(140*((t*.7+.55)%1)-70,0)} opacity=".7"/>
    </Monitor>
    <g transform={pos(626,164)}>
      <circle r="29" stroke={gold} fill={ink}/>
      <RefreshCcw x="-18" y="-18" width="36" height="36" color={gold} transform={`rotate(${-t*80})`}/>
    </g>
  </>
}

function Forecast({t}:{t:number}) {
  return <>
    <path d="M26 192l100-39 55 15 82-44 76 36 72-14 38 46Z" fill={steel} stroke={cyan} opacity=".35"/>
    <Pylon x={132} y={166} s={.5}/>
    <Pylon x={279} y={128} s={.94}/>
    <Pylon x={381} y={147} s={.66}/>
    <path d="M148 153Q203 175 248 104M309 104Q346 138 358 130M320 132Q341 153 352 150" stroke={cyan} opacity=".7"/>
    <Storm x={117+14*wave(t*.4)} y={89} t={t} s={.93}/>
    <Label x={55} y={200} c={gold}>48 h</Label>
    <Route d="M415 122H523" t={t}/>
    <Sheet x={574} y={111} s={1.35} c={accent}/>
    <Seal x={586} y={155} s={1.1} t={t} c={gold}/>
    <Lens x={534+69*ease(t/2.4)} y={82+12*wave(t)} s={.87}/>
  </>
}

function Rehearsal({t}:{t:number}) {
  const stop = ease(t-1.5)
  return <>
    <rect x={42} y={28} width={452} height={174} rx={17} stroke={accent} strokeWidth="2.5" fill={steel} fillOpacity=".33" strokeDasharray="9 8" strokeDashoffset={-22*t}/>
    <path d="M72 164H471" stroke={cyan} strokeWidth="2" opacity=".5"/>
    <path d="M76 179H469" stroke={white} strokeDasharray="12 14" strokeDashoffset={85*t} opacity=".53"/>
    <g transform={pos(129,102,.83)}>
      <Calendar x={10} y={-3} s={.86} c={gold}><path d="M-35 8H35M-35 28H35" strokeWidth="4"/></Calendar>
      <Calendar x={-10} y={13} s={.87}><ListChecks x="-33" y="-19" width="66" height="66" color={white}/></Calendar>
    </g>
    <Truck x={301+64*ease(.75*t)} y={119} t={Math.min(1.5,t)} c={accent}/>
    <path d="M470 52V162" stroke={gold} strokeWidth="7"/>
    <path d="M470 52V162" stroke={ink} strokeWidth="7" strokeDasharray="8 11"/>
    <g transform={pos(470,87,1+.14*stop)}>
      <path d="M-13-32H13L32-13V13L13 32H-13L-32 13V-13Z" fill={rose} stroke={white} strokeWidth="2.5"/>
      <path d="M-12 0H12" stroke={ink} strokeWidth="8"/>
    </g>
    <path d="M537 186H684M541 186V119L578 101V186M648 186V127H677V186" fill={steel} stroke={cyan} opacity=".65"/>
    <Pylon x={612} y={113} s={1.04}/>
  </>
}

function Findings({t}:{t:number}) {
  const y = 87+53*ease(t*.9)
  return <>
    <Route d={`M184 114H360L449 59H584M360 114L449 171H584`} t={t} c={accent}/>
    {seq(4).map(i=><Sheet key={i} x={110+i*15} y={127-i*9} s={1.12} c={i===3?accent:cyan}/>)}
    <rect x={134} y={113} width={72} height={49} rx={8} fill={steel} stroke={gold}/>
    <Label x={170} y={148} size={29} c={gold}>06</Label>
    <g transform={pos(339,114)}>
      <rect x="-63" y="-80" width="126" height="160" rx={9} fill={ink} stroke={cyan}/>
      {seq(6).map(i=><g transform={pos(0,i*23-58)} key={i} stroke={[gold,rose,cyan,cyan,gold,rose][i]}>
        <circle cx="-38" r="5"/><path d={`M-18 0H${i%2?42:25}`} strokeWidth="4"/>
      </g>)}
    </g>
    <Lens x={335+9*wave(.7*t)} y={y}/>
    <Clock x={543} y={59} t={t*.12} s={.86} c={gold}/>
    <Label x={612} y={68} size={29} c={gold}>?</Label>
    <Truck x={598} y={164} t={t} s={.72} c={rose}/>
  </>
}

function Remediation({t}:{t:number}) {
  const p = ease(t/2.6)
  return <>
    <path d="M28 193H689" stroke={cyan} opacity=".45" strokeWidth="3"/>
    <path d="M33 207H687" strokeDasharray="20 29" strokeDashoffset={-93*t} stroke={white} opacity=".65"/>
    <Pylon x={88} y={144} s={.68} c={cyan}/>
    <Storm x={128+21*p} y={81} s={.83} t={t}/>
    <Truck x={239+119*p} y={148} s={.9} t={t} c={gold}/>
    <Route d="M265 66H368L418 109H503" t={t} c={gold}/>
    <g transform={pos(565,104)} stroke={cyan}>
      <rect x="-95" y="-78" width="190" height="156" fill={ink} rx={13}/>
      {[rose,gold,gold,cyan].map((c,i)=><g key={i} transform={pos(0,32*i-47)} stroke={c}>
        <circle cx="-64" r="9" fill={c} fillOpacity=".28"/>
        <path d="M-40 0H71" strokeWidth="10" opacity=".18"/>
        <path d="M-40 0H71" strokeWidth="10" pathLength="100" strokeDasharray="100" strokeDashoffset={i*22+38*ease(t-i*.68)}/>
        <path d="M-68 0l3 4 6-7" stroke={white} strokeWidth="3" opacity={ease(t-i*.68)}/>
      </g>)}
    </g>
    <Seal x={650} y={158} t={t} s={1.1}/>
  </>
}

const openings:Record<string,({t}:{t:number})=>ReactNode> = {
  '5.1': Rollback, '5.2': Trace, '5.3': Address, '5.4': Notices, '5.5': Pause,
  '5.6': Investigation, '5.7': Recovery, '6.1': Workshop, '6.2': Update,
  '6.3': Forecast, '6.4': Rehearsal, '6.5': Findings, '6.6': Remediation
}

export function Intro56({refId,t}:{refId:string;t:number}) {
  const id = useId()
  const Scene = openings[refId]
  if (!Scene) return null
  return <g fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <radialGradient id={id}>
        <stop stopColor={accent} stopOpacity=".16"/>
        <stop offset="1" stopColor={accent} stopOpacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="360" cy="115" rx="352" ry="113" fill={`url(#${id})`}/>
    <Scene t={t}/>
  </g>
}
