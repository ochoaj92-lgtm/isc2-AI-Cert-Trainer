// Each frame is a function of the narration position, including the moving traces.
const ice = '#96eaff', amber = '#ffc269', pink = '#f58a9f', white = '#dffaff'
const ink = '#102537', blue = '#17354a', accent = 'currentColor'
const glass = 'url(#introGlass)', metal = 'url(#introMetal)'
const at = (x: number, y: number, s = 1) => `translate(${x} ${y}) scale(${s})`
const seq = (n: number) => Array.from({length:n}, (_,i) => i)
const pulse = (t: number) => (1 + Math.cos(t * Math.PI * 2)) / 2
const phase = (t: number, i: number) => Math.min(1, Math.max(0, (t - i + .08) * 6), Math.max(0, (i + 1.08 - t) * 6))
type Time = {t: number}

function Trace({ d, t, color = accent }: Time & { d: string, color?: string }) {
  return <g stroke={color}>
    <path d={d} opacity=".45" strokeWidth="2"/>
    <path d={d} pathLength="100" strokeDasharray="5 45" strokeWidth="4" strokeDashoffset={-108*t}/>
  </g>
}

function Signal({x,y,t,c = amber}:{x:number,y:number,c?:string}&Time) {
  const p = t * 3 % 1
  return <g transform={at(x,y)} stroke={c}>
    <circle r={10+17*p} opacity={1-p} strokeWidth="2"/>
    <circle r="9" fill={ink}/><circle r="4" fill={c}/>
  </g>
}

function Warning({t}:Time) {
  return <g stroke={pink} strokeWidth="3.5">
    <path d="M0-29 32 25H-32Z" fill={ink}/>
    <path d="M0-29 32 25H-32Z" fill={pink} opacity={.08+.26*pulse(t*3)}/>
    <path d="M0-11V5M0 15v1" strokeWidth="6" stroke={white}/>
  </g>
}

function Tower({t}:Time) {
  return <g stroke={ice} strokeWidth="2.8">
    <path d="M-42 73L-12-18-5-79H5L12-18 42 73M-19 3H19M-30 36H30M-42 73H42"/>
    <path d="M-29 36L40 73M29 36L-40 73M-29 36L19 3-12-18M29 36L-19 3 12-18M-9-49 12-18M9-49-12-18"/>
    <path d="M-6-69L-47-49H47L6-69M-10-39L-57-18H57L10-39" fill={glass}/>
    {[-1,1].map(s=><path key={s} d="M44-49v15M54-18v15" transform={`scale(${s} 1)`} stroke={amber} strokeDasharray="2 4" strokeWidth="6"/>)}
    <circle cy="-80" r={3+2*pulse(3*t)} stroke="none" fill={pink}/>
  </g>
}

function Plant({t}:Time) {
  return <g stroke={ice}>
    <path d="M-94 48L-2 28 96 47 2 77Z" fill={blue}/>
    <path d="M-68-16L27 0V62L-68 46Z" fill={glass}/>
    <path d="M27 0L69-12V49L27 62Z" fill={ink}/>
    <path d="M-70-16L-28-28 69-12 27 0Z" fill={metal}/>
    {seq(8).map(i=><path key={i} d="M0 0v41l-5 3v-40Z" transform={at(-55+10*i,-5+1.6*i)} fill={blue}/>)}
    {[-40,0,40].map(x=><g key={x} transform={at(x,-15+x*.15)}>
      <path d="M0 0V-51" strokeWidth="6"/><path d="M0-6V-46" strokeWidth="19" stroke={accent} strokeDasharray="4 7"/>
      <circle cy="-51" r="4" fill={amber}/>
    </g>)}
    <path d="M51 2L36 31H46L42 48 59 19H49Z" stroke="none" fill={amber} opacity={.65+.35*pulse(2*t)}/>
  </g>
}

function Bot({t}:Time) {
  const gaze = 3*Math.sin(t*8)
  return <g transform={at(0,Math.sin(t*9)*4)} stroke={ice} strokeWidth="2.7">
    <ellipse cy="63" rx="54" ry="7" stroke="none" fill={accent} opacity=".17"/>
    <path d="M-37 48Q-35 21 0 21T37 48Z" fill={glass}/>
    <path d="M0-37V-59" stroke={white}/><circle cy="-60" r="6" fill={amber} stroke={amber}/>
    <rect x="-68" y="-17" width="136" height="32" rx="10" fill={blue}/>
    <rect x="-57" y="-41" width="114" height="79" rx="30" fill={metal}/>
    <rect x="-48" y="-31" width="96" height="57" rx="23" fill={ink} stroke={blue}/>
    <g transform={at(gaze,-3)} fill={accent} stroke={accent}>
      {[-21,21].map(x=><rect key={x} x={x-5} y="-12" width="10" height="21" rx="5"
        transform={`scale(1 ${1-.85*pulse(t*1.5+.25)**48})`}/>)}
      <path d="M-6 10Q0 16 6 10" fill="none"/>
    </g>
    <path d="M38 21Q25 45 9 41" stroke={ink} strokeWidth="4"/>
    <rect x="-8" y="37" width="23" height="8" rx="4" fill={amber} stroke="none"/>
  </g>
}

function Person({t,helmet=false}:Time & {helmet?:boolean}) {
  return <g strokeWidth="2.5" stroke={ice}>
    <path d="M-70 78Q-67 24-23 22L18 25Q61 29 66 78Z" fill={glass}/>
    <path d="M-22 23V0H14V27L-4 53Z" fill={blue}/>
    <path d="M-31-24Q-34-58 5-53Q32-52 32-23L41-6 29-3Q28 21 7 18L-17 8Z" fill={ink}/>
    <path d="M-44-8Q-50-64-1-66Q31-65 36-41Q10-34-10-38L-20-11-22 11Q-43 7-44-8Z" fill={blue}/>
    <circle cx="20" cy="-18" r="3" fill={white}/>
    {helmet?<path d="M-50-28Q-47-72-6-72T38-37L54-32V-25H-50ZM-6-70v29" fill={amber} stroke={ink}/>:
      <path d="M-32-5V-25Q-31-69 4-65" stroke={accent} strokeWidth="7"/>}
    <rect x="-39" y="-18" width="21" height="33" rx="9" fill={accent}/>
    <path d="M-30 9Q-18 30 23 17" stroke={white} strokeWidth="3"/>
    <rect x="18" y="12" width="15" height="8" rx="3" fill={amber} stroke="none"/>
    <path d="M-36 27L-5 63 26 30M-5 63V78M23 61H44" stroke={accent}/>
    <circle cx="23" cy="15" r={2+2*pulse(t*6)} fill={white} stroke="none"/>
  </g>
}

function Page({t,mask=false}:Time & {mask?: boolean}) {
  return <g stroke={ice} strokeWidth="2.5">
    <path d="M-55-72H23L55-40V72H-55Z" fill={glass}/>
    <path d="M23-72V-40H55Z" fill={metal}/>
    <path d="M-36-48H1" strokeWidth="7" stroke={accent}/>
    {seq(5).map(i=><path key={i} d={`M-36 ${i*16-20}H${i===4?11:34}`}
      stroke={mask&&i%2 ? amber : white} opacity={mask&&i%2?.95:.65} strokeWidth={mask&&i%2 ? 9 : 3}/>)}
    <g transform={at(0,-29+84*pulse(2*t))}>
      <rect x="-54" y="-10" width="108" height="10" fill={accent} opacity=".15" stroke="none"/>
      <path d="M-54 0H54" stroke={accent}/>
    </g>
  </g>
}

function Bubble({t,short=false,c=ice}:Time & {short?:boolean,c?:string}) {
  return <g stroke={c} strokeWidth="2.5">
    <path d="M-67-38H67Q80-38 80-25V22Q80 34 66 34H-30L-54 50V34H-67Q-80 34-80 22V-25Q-80-38-67-38Z" fill={glass}/>
    {[0,1,2].slice(0,short?1:3).map(i=><path key={i} d={`M-59 ${short?-1:i*15-17}h${(short?54:i===2?73:115)*(.78+.22*pulse(t*2-i*.15))}`} strokeWidth="6"/>)}
  </g>
}

function PulseLine({t}:Time) {
  const wave = 'M-68 0H-39L-28-14-19 4-9-36 3 26 16-6 23 0H68'
  return <g>
    <path d={wave} stroke={pink} strokeWidth="4.5"/>
    <path d={wave} pathLength="100" stroke={white} strokeWidth="5" strokeDasharray="4 96" strokeDashoffset={-285*t}/>
  </g>
}

function Screen({t}:Time) {
  return <g stroke={ice} strokeWidth="2.5">
    <rect x="-99" y="-65" width="198" height="122" rx="9" fill={ink}/>
    <path d="M-99-42H99M-48 72H48M-17 57L-24 72H24L17 57Z" fill={blue}/>
    {[0,1,2].map(i=><circle key={i} cx={-83+12*i} cy="-53" r="3.5" fill={[pink,amber,accent][i]} stroke="none"/>)}
    {seq(10).map(i=><path key={i} d={`M${-80+i*17} 38v-${10+30*pulse(i*.19+t*2)}`} stroke={accent} opacity=".45" strokeWidth="9"/>)}
    <g transform="translate(0 -4) scale(1.17 .9)"><PulseLine t={t}/></g>
  </g>
}

// A substation feeds a prediction while the assistant drafts the customer response.
function Forecast({t}:Time) {
  const x = (t*2)%1
  return <>
    <path d="M16 181H704M40 196H233" stroke={ice} opacity=".35"/>
    <Trace d="M15 38Q27 78 44 65M127 65Q165 104 188 66M16 70Q21 103 35 94M137 94Q164 127 224 72" t={t}/>
    <g transform={at(86,111,.94)}><Tower t={t}/></g>
    <g transform={at(224,132,.91)}><Plant t={t}/></g>
    <g transform={at(272,54,.83+phase(t,0)*.12)}><Warning t={t}/></g>
    <Trace d="M290 138H326L359 105H410" t={t} color={amber}/>
    <g transform={at(435,109,1)}>
      <path d="M-80-62V58H87" stroke={ice} opacity=".65"/>
      {seq(5).map(i=><path key={i} d={`M-80 ${-52+i*22}H91`} stroke={ice} opacity=".17"/>)}
      <path d="M-80-25H91" stroke={amber} strokeDasharray="5 7" strokeWidth={phase(t,1)*2+2}/>
      <path d="M-79 38L-46 22-24 29-7 1 9 12 38-21 54-14 84-57V58H-79Z" fill="url(#introFade)"/>
      <path d="M-79 38L-46 22-24 29-7 1 9 12 38-21 54-14 84-57" stroke={accent} strokeWidth="4"/>
      <path d={`M${-79+162*x}-62v120`} stroke={white} opacity=".42"/>
      <Signal x={84} y={-57} t={t} c={pink}/>
    </g>
    <g transform={at(623,76,.94)}><Bubble t={t} c={accent}/></g>
    <g transform={at(626,154,.83)}><Bot t={t}/></g>
  </>
}

function Outage({t}:Time) {
  return <>
    <g transform={at(105,138)} stroke={ice} strokeWidth="3">
      <path d="M-73 55V-14L0-69 73-14V55Z" fill={glass}/>
      <path d="M-88-6L0-81 88-6M-84 55H89" strokeWidth="6"/>
      <path d="M-17 55V-1H17V55M-55 0h22v24h-22ZM31 0h22v24H31Z" fill={ink}/>
      <path d="M-7-78L-18-44H-3L-11-21 18-56H3L14-78Z" stroke={amber} fill={amber} opacity={.45+.55*pulse(4*t)}/>
    </g>
    <g transform={at(199,57)}><circle r="31" fill={blue} stroke={ice}/><text y="11" fill={white} fontSize="37" textAnchor="middle">?</text></g>
    <Trace t={t} d="M183 136H270L310 96H502L549 55H650"/>
    {[0,1,2].map(i=><g key={i} transform={at(219+33*i,136-9*i-4*pulse(t*4+i/3))}>
      <rect x="-12" y="-17" width="24" height="34" rx="5" fill={blue} stroke={[amber,ice,accent][i]}/>
      <path d="M-5-6H6M-5 2H3" stroke={white}/>
    </g>)}
    <g transform={at(385,116,1.13)}><Bot t={t}/></g>
    <g transform={at(592,67,1.11)}><Bubble t={t} c={accent}/></g>
    {seq(6).map(i=><rect key={i} x={492+i*33} y={138-4*pulse(t*2-i/7)} width="25" height="36" rx="6"
      fill={i===Math.floor(t*12)%6?amber:blue} stroke={ice}/>)}
    <path d="M488 190H686" stroke={ice} opacity=".45"/>
  </>
}

function Drift({t}:Time) {
  const drift = 15*pulse(t*2)
  return <>
    <g opacity=".36" transform={at(145,130,.73)}><Tower t={t}/></g>
    <g transform={at(73,118,.93)}><Tower t={t}/></g>
    <g transform={at(155,73,.95)}><Warning t={t}/></g>
    <path d="M244 28V181H687" stroke={ice}/>
    {seq(18).map(i=><path key={i} d={`M${249+i*25} 181v${i===7||i===12?10:5}`} stroke={ice} opacity=".65"/>)}
    <path d="M244 58H687M244 152H687" stroke={ice} opacity=".24"/>
    <path d="M244 100H687" stroke={amber} strokeDasharray="7 7" strokeDashoffset={-34*t}/>
    <g fill={white} textAnchor="end" fontSize="20">
      <text x="231" y="65">90%</text><text x="231" y="107" fill={amber}>85%</text>
      <text x="231" y="159" fill={pink}>79%</text>
    </g>
    <path d="M249 58H424L449 76 474 108 549 152 574 58H674V181H249Z" fill="url(#introFade)"/>
    <path d="M249 58H424L449 76 474 108 549 152 574 58H674" stroke={accent} strokeWidth="4"/>
    <path d="M469 100L474 108 549 152 563 100" stroke={pink} strokeWidth="5"/>
    <g fontSize="20" fill={white} textAnchor="middle"><text x="258" y="210">1</text><text x="424" y="210">8</text><text x="549" y="210">13</text><text x="675" y="210">18</text></g>
    <g transform={at([347,459,546][Math.floor(t)]+drift,0)}>
      <path d="M0 29V180" stroke={white} opacity=".6"/><path d="M-6 21H6L0 29Z" fill={white}/>
    </g>
    <Signal x={424} y={58} t={t} c={ice}/><Signal x={549} y={152} t={t} c={pink}/>
  </>
}

function Records({t}:Time) {
  return <>
    <Trace d="M128 118H591" t={t}/>
    <g transform={at(118,113,1)} stroke={ice}>
      <rect x="-90" y="-68" width="180" height="136" rx="9" fill={ink} strokeWidth="2.5"/>
      <path d="M-90-36H90M-28-68V68M34-68V68M-90 0H90M-90 34H90"/>
      {seq(3).map(i=><g key={i} transform={at(-79+62*i,-57)}>
        <rect width="31" height="8" rx="3" fill={accent}/>{seq(3).map(k=>
          <path key={k} d={`M1 ${37+k*34}h${i===1?21:30}`} opacity=".5" strokeWidth="4"/>)}
      </g>)}
      <rect x="-27" y="-65" width="60" height="130" stroke={amber} fill={amber} fillOpacity={.1+.25*phase(t,0)}/>
    </g>
    <g transform={at(350,114)}>
      <path d="M-72-62Q-89-62-89-44V-15L-103 0-89 15V44Q-89 62-72 62M72-62Q89-62 89-44V-15L103 0 89 15V44Q89 62 72 62" stroke={accent} strokeWidth="5" fill={ink}/>
      {seq(4).map(i=><g transform={at(-71,i*30-46)} key={i}>
        <path d="M0 0H40" stroke={amber} strokeWidth="8"/>
        <path d={`M55 0h${38+42*pulse(2*t+i/4)}`} stroke={ice} strokeWidth="7"/>
      </g>)}
    </g>
    <g transform={at(592,85,1.16)}><Bubble t={t}/></g>
    <g transform={at(575,146)}>
      <rect x="-88" y="-43" width="176" height="94" fill={ink} stroke={pink} rx="15"/>
      <PulseLine t={t}/>
    </g>
  </>
}

function Manual({t}:Time) {
  return <>
    <Trace d="M191 118H506" t={t} color={pink}/>
    <g transform={at(137,112)} stroke={ice} strokeWidth="2.5">
      <path d="M-110-53Q-54-70 0-45Q52-70 110-53V79Q50 57 0 83Q-53 57-110 79Z" fill={blue}/>
      {[-1,1].map(s=><g key={s} transform={`scale(${s} 1)`}>
        <path d="M0-53Q49-80 103-61V64Q52 43 0 70Z" fill={glass}/>
        {seq(6).map(i=><path key={i} d={`M15 ${-34+16*i}q34-14 73-7`} opacity=".72" strokeWidth="3"/>)}
      </g>)}
      <path d="M15 13Q48-1 88 6" stroke={pink} strokeWidth="9" opacity={.5+.5*pulse(3*t)}/>
      <path d="M-90-67V-19L-77-29-64-19V-67Z" fill={amber} stroke="none"/>
    </g>
    <g transform={at(365,117,1.04)}><Bot t={t}/></g>
    <g transform={at(504,113)} stroke={amber}>
      <path d="M0-83V83" strokeWidth="7" strokeDasharray="8 7" strokeDashoffset={t*40}/>
      <rect x="-20" y="-26" width="40" height="52" fill={ink} rx="9"/>
      <path d="M-8-8L8 8M8-8L-8 8" strokeWidth="5"/>
    </g>
    <g transform={at(614,114,.94)}><Plant t={t}/></g>
    <Trace d="M557 160L534 203H462L431 148" t={t} color={ice}/>
    <path d="M433 162L429 145 444 156" stroke={ice} strokeWidth="2.5"/>
  </>
}

function Barriers({t}:Time) {
  return <>
    <path d="M25 173L533 69 699 114 179 221Z" fill={blue} opacity=".5" stroke={ice}/>
    <g transform={at(75,116,.72)}><Page t={t}/></g>
    <Trace d="M66 158L665 86" t={t} color={ice}/>
    {[0,1,2].map(i=><g key={i} transform={at(200+i*157,136-i*21)} stroke={i===2?amber:accent} strokeWidth="3">
      <path d="M-43 56V-81L45-54V83Z" fill={ink}/>
      <path d="M-43 56V-81L45-54V83Z" fill={i===2?amber:accent} opacity={.14+.29*phase(t,i)}/>
      <path d="M-52-78V61L38 88" opacity=".44"/>
      <path d="M-41 0L43 26" transform={at(0,-63+110*pulse(2*t-i/4))} opacity=".69"/>
      <g transform="skewY(16)" stroke={white} strokeWidth="4">
        {i===0?<path d="M-24-23H24L7 0V22L-7 28V0Z"/>:i===1?<path d="M-24 0L-4 20 25-22"/>:
          <path d="M-22-5H22V26H-22ZM-13-5V-16A13 13 0 0 1 13-16V-5M0 7V15"/>}
      </g>
    </g>)}
    <g transform={at(646,105,.78)}><Bot t={t}/></g>
    {seq(3).map(i=><g key={i} transform={at(167+i*157,191-i*21)}>
      <path d="M-10 0L0-7 10 0 0 7Z" fill={i===Math.floor(t)?amber:ice}/>
    </g>)}
  </>
}

function Requests({t}:Time) {
  return <>
    {[2,1,0].map(i=><g key={i} transform={at(92+9*i,126-7*i,.92)+` rotate(${i*7-10})`}><Page t={t}/></g>)}
    <circle cx="158" cy="74" r="26" stroke={amber} fill={blue}/>
    <text x="158" y="82" textAnchor="middle" fontSize="24" fill={amber}>12</text>
    <path d="M180 196V152H333V121H487V84H677V196Z" fill="url(#introFade)" stroke={ice} strokeWidth="2"/>
    <Trace t={t} d="M181 152H333V121H487V84H677" color={amber}/>
    <g transform={at(255,92,.68)}><Page t={t}/></g>
    <g transform={at(414,64,.81)}><Bubble t={t}/></g>
    <g transform={at(589,66,.67)}><Plant t={t}/></g>
    {seq(3).map(i=><path key={i} transform={at(208+i*153,177)} d="M0 0H95" stroke={[ice,amber,pink][i]} strokeWidth="9" opacity={.4+.6*phase(t,i)}/>)}
  </>
}

function Authority({t}:Time) {
  const needle = -40+83*pulse(1.1*t)
  return <>
    <path d="M18 189H700" stroke={ice} opacity=".4"/>
    <g transform={at(121,107)} stroke={ice} strokeWidth="2">
      <path d="M-98-26L0-77 98-26V-16H-98Z" fill={glass}/>
      <path d="M-69-30L0-65 69-30Z" fill={blue}/>
      <circle cy="-42" r="8" fill={amber}/>
      {seq(4).map(i=><g key={i} transform={at(-65+43*i,0)}>
        <rect x="-11" y="-13" width="22" height="73" fill={metal}/>
        <path d="M-16-12H16M-16 60H16" stroke={accent} strokeWidth="5"/>
      </g>)}
      <path d="M-89 64H89V73H98V82H-98V73H-89Z" fill={glass}/>
    </g>
    <g transform={at(353,131)} strokeWidth="3">
      {seq(29).map(i=><path key={i} d="M0-94V-78"
        transform={`rotate(${-112+i*8})`} stroke={i<14?accent:i<22?amber:pink} strokeWidth="5"/>)}
      <path d="M-63 22A67 67 0 1 1 63 22" stroke={ice} opacity=".72"/>
      <g transform={`rotate(${needle})`}><path d="M0-75L-7 8H7Z" fill={white}/></g>
      <circle r="10" fill={ink} stroke={amber}/>
      <path d="M-44 32H44M-18 43H18" stroke={accent}/>
    </g>
    <g transform={at(585,109)}>
      <rect x="-95" y="-72" width="190" height="140" rx="4" fill={glass} stroke={ice}/>
      <rect x="-85" y="-62" width="170" height="120" rx="3" stroke={accent}/>
      <path d="M-56-35H56M-57-11H26M-57 8H-11M-57 27H-24" stroke={white} strokeWidth="6"/>
      <g transform={at(44,31,1+.04*pulse(3*t))} stroke={amber}>
        <path d="M-25 6L-28 64-9 55 1 69 11 55 27 64 24 6" fill={blue}/>
        <circle r="35" fill={ink} strokeWidth="7" strokeDasharray="4 6"/>
        <circle r="30" fill={glass} strokeWidth="3"/>
        <path d="M-15-2L-4 10 17-10" stroke={white} strokeWidth="5"/>
      </g>
    </g>
  </>
}

function Fairness({t}:Time) {
  const angle = -6 + phase(t,1)*3 + Math.sin(t*6)*1.3
  return <>
    <g transform={at(80,138,.89)}><Person t={t}/></g>
    <g transform={at(645,140,.87)+' scale(-1 1)'}><Person t={t} helmet/></g>
    <g transform={at(194,66,.98)}><Bubble t={t}/></g>
    <g transform={at(528,66,.98)+' scale(-1 1)'}><Bubble t={t} short c={pink}/></g>
    <g transform={at(360,91,.93)}><Bot t={t}/></g>
    <g transform={at(360,158)} stroke={accent}>
      <path d="M0 0L-24 51H24Z" fill={glass} strokeWidth="2"/>
      <g transform={`rotate(${angle})`}>
        <path d="M-184 0H184" strokeWidth="6"/>
        {[-153,153].map(x=><g key={x} transform={at(x,0)}>
          {seq(x<0?4:1).map(i=><rect key={i} x="-36" y={-13-i*10} width="72" height="7" rx="2" fill={x<0?ice:pink} stroke="none"/>)}
        </g>)}
      </g>
      <circle r="11" stroke={white} fill={blue} strokeWidth="3"/>
    </g>
  </>
}

function Exposure({t}:Time) {
  return <>
    <g transform={at(113,109,1.09)}><Plant t={t}/></g>
    <g transform={at(167,61,.77)}><Warning t={t}/></g>
    <g transform={at(351,112)}>
      {[0,1,2].map(i=>{
        const r = 102*((t*1.15+i/3)%1)
        return <circle key={i} r={r} stroke={pink} strokeWidth="2.5" opacity={1-r/109}/>
      })}
      {seq(8).map(i=><g key={i} transform={`rotate(${45*i})`}>
        <path d="M0-16V-79" stroke={ice} strokeDasharray="5 6" strokeDashoffset={-100*t}/>
        <g transform={`translate(0 -81) rotate(${-45*i})`}>
          <path d="M-16-3L0-17 16-3V14H-16Z" fill={blue} stroke={ice} strokeWidth="2"/>
          <rect x="-5" y="-4" width="10" height="14" fill={pulse(2*t-i/7)>.6?pink:amber}/>
        </g>
      </g>)}
      <circle r="17" fill={pink}/><circle r="7" fill={white}/>
    </g>
    <Trace d="M188 120H246M558 111H457" color={pink} t={t}/>
    <g transform={at(592,92,.99)}><Bot t={t}/></g>
    <g transform={at(591,184)}>
      <rect x="-68" y="-19" width="136" height="38" rx="19" fill={blue} stroke={ice} strokeWidth="2"/>
      <circle cx={-48+96*phase(t,2)} r="14" fill={phase(t,2)>.5?pink:accent}/>
      <path d="M-20 0H20" stroke={white} strokeDasharray="2 7" opacity=".5"/>
    </g>
  </>
}

function Consent({t}:Time) {
  return <>
    <Trace d="M163 124H333" t={t}/>
    {[2,1,0].map(i=><g key={i} transform={at(90+19*i,124-i*12,1.01)}>
      <Page t={t} mask/>
    </g>)}
    <g transform={at(350,109)}>
      <path d="M-9-72L43-40 58 14 27 61-21 84-64 37-76-18Z" fill="url(#introFade)" opacity=".5"/>
      <path d="M0-80Q29-57 78-51Q78 50 0 88Q-78 50-78-51Q-29-57 0-80Z" fill={glass} stroke={accent} strokeWidth="4"/>
      <rect x="-27" y="-7" width="54" height="48" rx="6" fill={amber}/>
      <path d="M-17-7V-24A17 17 0 0 1 17-24V-7" stroke={amber} strokeWidth="8"/>
      <path d="M0 9V24" stroke={blue} strokeWidth="8"/>
    </g>
    <g transform={at(577,86,1.23)}><Bubble t={t}/></g>
    <g transform={at(563+8*Math.sin(t*5),124+6*Math.cos(t*6))}>
      <path d="M31 30L80 75" stroke={ice} strokeWidth="17"/>
      <circle r="60" fill={ink} stroke={ice} strokeWidth="6"/>
      <path d="M-43-20Q-31-45-6-45" stroke={white} strokeWidth="4"/>
      <g transform={at(0,5,.74)}><PulseLine t={t}/></g>
    </g>
  </>
}

function Vendor({t}:Time) {
  return <>
    <Trace d="M126 120H607" t={t}/>
    <g transform={at(101,112,1.13)}>
      <Page t={t}/>
      <path d="M-24 54Q26 11-1 50Q6 37 9 43T33 34" stroke={amber} strokeWidth="4"/>
      <g transform={at(31+7*Math.sin(t*11),39)} stroke={ink}>
        <path d="M0 0L5-27 65-87 81-71 21-11Z" fill={amber} strokeWidth="3"/>
        <path d="M5-26L21-11M52-74L68-58" strokeWidth="4"/>
      </g>
    </g>
    <g transform={at(365,115)}>
      <path d="M-69 47C-128 45-133-32-78-36A64 64 0 0 1 39-51A41 41 0 0 1 87-18C139-9 122 47 83 47Z" fill={glass} stroke={ice} strokeWidth="3"/>
      <path d="M-51-20H50V34H-51ZM-51-20L0 12 50-20" fill={ink} stroke={white} strokeWidth="3"/>
      <Signal x={51} y={-20} t={t}/>
      <path d="M0 48V79H-66M0 79H66" stroke={accent} strokeWidth="3"/>
      {[-63,0,63].map(x=><rect key={x} x={x-9} y="69" width="18" height="18" rx="4" stroke={ice} fill={blue}/>)}
    </g>
    <g transform={at(610,124)}>
      {seq(3).map(i=><g key={i} transform={at(-74,i*43-60)}>
        <rect width="148" height="38" rx="6" fill={glass} stroke={ice} strokeWidth="2"/>
        {seq(6).map(k=><rect key={k} x={14+11*k} y="12" width="6" height="15" rx="1" fill={ice} opacity=".58"/>)}
        <circle cx="125" cy="20" r="6" fill={Math.floor(t*6)%3===i?amber:accent}/>
      </g>)}
      <text fontSize="24" y="-78" textAnchor="middle" fill={phase(t,2)>.5?amber:white}>{phase(t,2)>.5?'V2':'V1'}</text>
    </g>
  </>
}

function NightShift({t}:Time) {
  return <>
    <g stroke={ice}>
      <path d="M29 160V26H251V160M139 26V160" fill={ink} strokeWidth="2"/>
      <path d="M62 41A22 22 0 1 0 91 70A25 25 0 0 1 62 41Z" transform="translate(8 7) scale(.82)" fill={amber} stroke="none"/>
      <g transform={at(111,92,.49)}><Tower t={t}/></g>
      <path d="M29 160V117H74V139H94V102H125V127H166V113H186V160" fill={blue}/>
      {seq(12).map(i=><path key={i} d={`M${34+i*12} ${i%3 ? 145 : 136}h4`} stroke={amber} strokeWidth="5"/>)}
      <text x="167" y="53" fill={white} stroke="none" fontSize="22">02:00</text>
      <path d="M24 199H698" strokeWidth="5"/>
    </g>
    <g transform={at(194,126,.92)}><Person t={t}/></g>
    <g transform={at(376,115,1.14)}><Screen t={t}/></g>
    <g transform={at(593,163)} stroke={ice}>
      <path d="M-80-6V14L-4 34 85 12V-9L8-26Z" fill={ink}/>
      <path d="M-80-6L0 12 85-9 8-31Z" fill={blue}/>
      <ellipse rx="54" ry="17" cy="-14" stroke={amber} strokeWidth="5" fill={ink}/>
      <g transform={at(0,-18+phase(t,2)*10)}>
        <path d="M-40-27V-3C-40 14 40 14 40-3V-27Z" fill={pink} stroke={pink}/>
        <ellipse cy="-27" rx="41" ry="12" fill={pink} stroke={white} strokeWidth="2"/>
        <path d="M-20-29H14" stroke={white} strokeWidth="5"/>
      </g>
      <g transform={at(0,-108,.87)}><Warning t={t}/></g>
    </g>
  </>
}

function Verification({t}:Time) {
  return <>
    <g transform={at(91,116,.96)}><Person t={t} helmet/></g>
    <g transform={at(247,55,.79)}><Bubble t={t}/></g>
    <g transform={at(625,117,.95)+' scale(-1 1)'}><Person t={t}/></g>
    <g transform={at(478,53,.78)+' scale(-1 1)'}><Bubble t={t} short c={amber}/></g>
    <path d="M144 133H556" stroke={ice} strokeWidth="1.8" opacity=".44"/>
    {seq(49).map(i=>{
      const h=4+(5+30*pulse(i*.073-t*1.3))*pulse(t*5-i*.175)+6*pulse(t*4+i/3)
      return <path key={i} d={`M${168+i*8} ${133-h}v${2*h}`} stroke={i>=33?amber:i<=15?ice:accent} strokeWidth="4.3"/>
    })}
    <g transform={at(360,61,.74)}>
      <path d="M-42-31Q-66-4-27 33T38 45L48 30 22 9 6 18Q-17 5-19-12L-9-25-29-47Z" fill={accent} stroke={white} strokeWidth="3"/>
    </g>
    <g transform={at(360,194,.80)}>
      <path d="M-143 0H-44M44 0H143" stroke={pink} strokeWidth="2" strokeDasharray="5 8" strokeDashoffset={-70*t}/>
      <Warning t={t}/>
    </g>
  </>
}

const openings: Record<string, (props:Time) => React.JSX.Element> = {
  '1.1':Forecast, '1.2':Outage, '1.3':Drift, '1.4':Records, '1.5':Manual,
  '1.6':Barriers, '1.7':Requests, '2.1':Authority, '2.2':Fairness, '2.3':Exposure,
  '2.4':Consent, '2.5':Vendor, '2.6':NightShift, '2.7':Verification
}

export function Intro12({refId,t}:{refId:string;t:number}) {
  const Opening = openings[refId]
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round" fontWeight="650">
    <defs>
      <linearGradient id="introGlass" x1="0" y1="0" x2=".85" y2="1">
        <stop stopColor={blue}/><stop offset=".5" stopColor={ink}/>
        <stop offset="1" stopColor={blue}/>
      </linearGradient>
      <linearGradient id="introMetal" x1="0" y1="0" x2="1" y2=".45">
        <stop stopColor={white}/><stop offset=".43" stopColor={ice}/>
        <stop offset="1" stopColor={accent}/>
      </linearGradient>
      <linearGradient id="introFade" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={accent} stopOpacity=".43"/>
        <stop offset="1" stopColor={accent} stopOpacity=".07"/>
      </linearGradient>
      <radialGradient id="introLight">
        <stop stopColor={accent} stopOpacity=".22"/>
        <stop offset="1" stopColor={accent} stopOpacity="0"/>
      </radialGradient>
    </defs>
    {[118,360,602].map((x,i)=><ellipse key={x} cx={x} cy="115" rx="173" ry="113"
      fill="url(#introLight)" opacity={.22+.78*phase(t,i)}/>)}
    <Opening t={Math.max(0,Math.min(2.99999,t))}/>
  </g>
}
