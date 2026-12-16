import { useId, type ReactNode } from 'react'

const a = 'currentColor', ice = '#96eaff', gold = '#ffc269', red = '#f58a9f', white = '#dffaff', ink = '#102537', steel = '#17354a'
const wave = (v:number) => Math.sin(2*Math.PI*v)
const ease = (v:number) => {
  const k = Math.max(0,Math.min(1,v))
  return k*k*(3-2*k)
}
const row = (n:number,render:(i:number)=>ReactNode) =>
  Array.from({length:n},(_,i)=><g key={i}>{render(i)}</g>)

function at(x:number,y:number,scale=1,angle=0) {
  return 'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')'
}

function Text({x=0,y=0,color=white,size=22,children}:{x?:number;y?:number;color?:string;size?:number;children:ReactNode}) {
  return <text x={x} y={y} textAnchor="middle" fill={color} stroke="none"
    fontWeight="700" fontSize={size} fontFamily="monospace">{children}</text>
}

// One moving pulse per link. Path lengths stay normalized even for bent pipes.
function wire(d:string,t:number,c=ice,width=3) {
  return <g stroke={c} strokeWidth={width}>
    <path d={d} opacity=".4"/>
    <path d={d} pathLength={100} strokeDasharray="12 88" strokeDashoffset={-200*t}/>
  </g>
}
function disk(x:number,y:number,r:number,c=ice){
  return <g><circle cx={x} cy={y} r={r*2} fill={c} fillOpacity=".16" stroke="none"/>
    <circle cx={x} cy={y} r={r} fill={c} stroke="none"/></g>
}

function plate(x:number,y:number,w:number,h:number,c=ice) {
  return <g>
    <rect x={x+4} y={y+6} width={w} height={h} rx={12} fill={steel} stroke={c} strokeOpacity=".4"/>
    <rect x={x} y={y} width={w} height={h} rx={12} fill={ink} stroke={c}/>
    <path d={`M${x+12} ${y+8}h${w-24}`} stroke={c} opacity=".22"/>
  </g>
}
function tick(x:number,y:number,size=1,c=ice) {
  return <path transform={at(x,y,size)} d="M-15 0l10 10 21-22" strokeWidth={5} stroke={c}/>
}
function cross(x:number,y:number,size=1) {
  return <path transform={at(x,y,size)} d="M-12-12L12 12M-12 12L12-12" strokeWidth={5} stroke={red}/>
}
function avatar(x:number,y:number,c=ice,s=1) {
  return <g transform={at(x,y,s)} stroke={c} fill={steel}>
    <path d="M-28 28v-6Q-26 6 0 6T28 22v6Z"/>
    <circle cy="-12" r="14"/><path d="M-11-15q12 4 20-5"/>
  </g>
}
function bot(x:number,y:number,t:number,s=1,c=ice) {
  return <g transform={at(x,y+wave(t)*3,s)} stroke={c}>
    <path d="M0-30v-11M-39-3v13M39-3v13" strokeWidth="6"/>
    {disk(0,-42,5,gold)}
    <rect x="-34" y="-28" width="68" height="56" rx="16" fill={steel}/>
    <rect x="-25" y="-16" width="50" height="28" rx="10" fill={ink}/>
    {[-11,11].map(x=><path key={x} d={`M${x} -7v${8-7*Math.max(0,wave(t*2))**20}`} strokeWidth="6" stroke={white}/>)}
    <path d="M-9 20h18"/>
  </g>
}
function stack(x:number,y:number,s=1,c=a) {
  return <g transform={at(x,y,s)} stroke={c}>
    {row(3,i=><g transform={at(0,24-i*24)}>
      <path d="M-50-12v24a50 14 0 0 0 100 0v-24" fill={steel}/>
      <path d="M-38-6v22M-31-3v22" opacity=".3" strokeWidth="4"/>
      <ellipse cy="-12" rx="50" ry="14" fill={ink}/>
      {disk(31,10,3,ice)}
    </g>)}
    <ellipse cy="-36" rx="30" ry="7" opacity=".42"/>
  </g>
}
function rack(x:number,y:number,t:number,s=1) {
  return <g transform={at(x,y,s)} stroke={ice}>
    <path d="M-42-66l15-10h84l-15 10M42-66l15-10V56L42 66" fill={steel}/>
    <rect x="-42" y="-66" width="84" height="132" rx="5" fill={ink}/>
    {row(5,i=><g transform={at(0,-48+i*24)}>
      <rect x="-34" y="-9" width="68" height="18" rx="4" fill={steel} strokeOpacity=".45"/>
      <path d="M-24 0h22" strokeWidth="5" opacity=".55"/>
      {disk(22,0,3,wave(t*3+i*.27)>0?gold:ice)}
    </g>)}
  </g>
}
function documentCard(x:number,y:number,s=1,c=white) {
  return <g transform={at(x,y,s)} stroke={c}>
    <path d="M-34-43h48l20 20v66h-68Z" fill={ink}/>
    <path d="M14-43v20h20" fill={steel}/>
    <path d="M-21-20h19M-21-6h42M-21 8h42M-21 22h24" opacity=".68" strokeWidth="4"/>
  </g>
}
function keyShape(x:number,y:number,s=1,c=gold,angle=0) {
  return <g transform={at(x,y,s,angle)} stroke={c} fill={ink}>
    <path d="M-4-6H47V11H36V5H25V14H14V6H-4A20 20 0 1 1-4-6Z" fill={steel}/>
    <circle cx="-25" r="7"/>
  </g>
}
function bubble(x:number,y:number,s=1,c=ice) {
  return <g transform={at(x,y,s)} stroke={c}>
    <path d="M-37-24h74q8 0 8 8v30q0 8-8 8H-12l-17 14V22h-8q-8 0-8-8v-30q0-8 8-8Z" fill={steel}/>
    {[-18,0,18].map(v=><circle key={v} cx={v} r="3" fill={c}/>)}
  </g>
}
function chip(x:number,y:number,s=1,c=ice) {
  return <g transform={at(x,y,s)} stroke={c}>
    {row(4,i=><g transform={'rotate('+90*i+')'} strokeWidth={4}>
      {row(6,j=><path d={`M${j*13-32.5}-42v-14`}/>)}
    </g>)}
    <rect x="-43" y="-43" width="86" height="86" rx="8" fill={steel}/>
    <rect x="-34" y="-34" width="68" height="68" rx="6" fill={ink} strokeOpacity=".6"/>
    <path d="M-23 12L-17-19 13-23 24 8 0 21ZM-17-19L0 21 13-23-23 12 24 8Z" opacity=".52" strokeWidth="1.6"/>
    {[[-23,12],[-17,-19],[13,-23],[24,8],[0,21]].map(([u,v])=>
      <circle key={u} cx={u} cy={v} r="4" fill={white} stroke="none"/>)}
  </g>
}
function terminal(x:number,y:number,w:number,h:number,c=ice){
  return <g transform={at(x,y)}>
    <path d={`M-20 ${h/2-4}v24h40v-24M-47 ${h/2+20}h94`} stroke={c} fill={steel}/>
    {plate(-w/2,-h/2,w,h,c)}
  </g>
}
function tower(x:number,y:number,s=1) {
  return <g transform={at(x,y,s)} stroke={ice}>
    <path d="M-36 74L-10-16V-48L0-73 10-48V-16L36 74M-51 74H51"/>
    <path d="M-29 52L20 22H-20L29 52ZM-20 22L10-16H-10L20 22M-34 74L29 52M34 74L-29 52"/>
    {row(2,i=><g transform={at(0,i*33-50)}><path d="M-52 0H52L16-11H-16Z" fill={steel}/>
      <path d="M-49 0v11M49 0v11" stroke={gold} strokeWidth={5}/></g>)}
  </g>
}
function cloud(x:number,y:number,s=1) {
  return <path transform={at(x,y,s)} d="M-47 32a24 24 0 0 1-5-48 39 39 0 0 1 74-11 24 24 0 0 1 36 11 25 25 0 0 1-2 48Z" fill={steel} stroke={white}/>
}
function calendar(x:number,y:number,c=a){
  return <g transform={at(x,y)} stroke={c}>
    {plate(-63,-56,126,112,c)}
    <path d="M-60-24H60M-34-66v23M34-66v23" strokeWidth={5}/>
    {row(12,i=><rect x={i%4*27-49} y={Math.floor(i/4)*20-13} width={15} height={11} rx="2"
      fill={i===6?c:steel} strokeOpacity={i===6?1:.4}/>)}
  </g>
}

function opening(refId:string,t:number) {
  const mid=ease((t-.82)*1.8), end=ease((t-1.84)*1.9), loop=t%1
  switch(refId) {
    case '3.1': return <>
      {wire('M22 56 Q75 83 147 56 Q182 72 226 55',t,ice)}
      {wire('M22 90 Q75 117 147 90 Q182 106 226 89',t+.4,a)}
      {tower(98,104)}
      {terminal(330,106,222,128)}
      {row(4,i=><path d={`M233 ${67+i*26}h194`} opacity=".16"/>)}
      {wire('M234 108h26l12-22 16 42 15-25h19l13-41 18 82 14-40h20l10-16 12 20h18',t*.8,ice,4)}
      {wire('M440 106H552',t*1.5,mid>.5?red:ice)}
      <g transform={at(493,106,1+mid*.18)}><circle r="20" fill={ink} stroke={red}/><Text y={9} color={red} size={26}>?</Text></g>
      {documentCard(585,91-mid*15,.95,a)}
      {documentCard(630+mid*13,100-mid*7,.95,ice)}
      {documentCard(609,113,.95)}
      {row(3,i=><g opacity={.5+.5*end}>{avatar(555+i*55,192-end*17,[ice,gold,red][i],.73)}</g>)}
    </>
    case '3.2': return <>
      <path d="M39 105l77-66 77 66v81H39Z" fill={steel}/>
      <path d="M25 110L116 29l91 81M76 57V38h-16v33" strokeWidth="6"/>
      <circle cx={116} cy={126} r="44" fill={ink} stroke={ice}/>
      <path d="M88 127a28 28 0 0 1 56 0" strokeWidth="7" stroke={a}/>
      <path d="M116 126v-24" transform={`rotate(${wave(t)*58} 116 126)`} stroke={white} strokeWidth="4"/>
      {disk(116,126,5,gold)}
      <path d="M103 146h26" stroke={gold} strokeWidth="4"/>
      {wire('M193 142H249M480 142H547',t,a)}
      {plate(234,40,257,147,a)}
      {row(14,i=>{
        const h=[21,22,24,66,84,60,29,24,31,35,80,96,88,37][i]+wave(t+i*.15)*6
        return <rect x={250+i*16} y={169-h} width={10} height={h} rx="3" stroke="none" fill={i===Math.floor(loop*14)?gold:ice} opacity={.65+.33*mid}/>
      })}
      <path d={`M${254+loop*212} 53v123`} stroke={gold} strokeDasharray="3 5"/>
      <g transform={at(606,117,1+end*.14)} stroke={ice}>
        <path d="M-60 60V-24L0-62 60-24V60ZM-65-24H65M-68 60H68M-64 69H64" fill={ink}/>
        {row(4,i=><rect x={i*30-53} y="-13" width="16" height="61" fill={steel}/>)}
        {disk(0,-41,6,gold)}
      </g>
    </>
    case '3.3': return <>
      <g transform={at(120,78+wave(t)*7)}>
        <path d="M-31 4L-90-18M31 4L90-18M-29 17l-12 28M29 17l12 28" strokeWidth="6"/>
        {[-80,80].map(x=><g key={x} transform={at(x,-24)}>
          <path d="M0-7v12" strokeWidth="8"/><ellipse cy="-9" rx={20+12*wave(t*7)} ry="4" fill={ice}/>
        </g>)}
        <path d="M-53-10Q0-29 53-10L29 20H-29Z" fill={steel}/>
        <rect x="-22" y="16" width="44" height="32" rx="8" fill={ink}/>
        {disk(0,32,10,ice)}
      </g>
      <path d={`M120 ${126+wave(t)*7}L234 162V79Z`} stroke="none" fill={ice} opacity=".12"/>
      {plate(233,24,206,180)}
      <g transform={at(336,114,1,-18)}>
        <path d="M-12-78h24V78h-24Z" fill={steel}/>
        {row(5,i=><path d="M-26-10H26L52 6V11H-52V6Z" transform={at(0,(i-2)*27)} fill={ink} stroke={white}/>)}
        <path d="M12-44l-12 14 16 9L2-9 22 9l-18 16" stroke={red} strokeWidth={5}/>
      </g>
      <circle cx="352" cy="107" r={37+wave(t*2)*4} stroke={red} strokeDasharray="8 6"/>
      {wire('M444 114h56',t,red)}
      {row(3,i=>documentCard(531+i*42,99+mid*(i-1)*12,1,[a,ice,white][i]))}
      <circle cx="579" cy="139" r="44" fill={ink} stroke={red} strokeWidth="5"/>
      <Text x={579} y={149} color={red} size={33}>2%</Text>
      <g opacity={.45+.55*end}>{avatar(660,162,red,.88)}<Text x={659} y={123} color={red}>?</Text></g>
    </>
    case '3.4': return <>
      {stack(145,115,1.4)}
      {bubble(86,75,.9,white)}
      {bubble(187,115,.87,ice)}
      <g transform={at(173,140,1+wave(t)*.06)}>
        <circle r="37" stroke={gold} strokeWidth="5" fill={ink}/>
        <Text size={27} y={11} color={gold}>•••</Text>
        <path d="M27 27l33 33" stroke={gold} strokeWidth="11"/>
      </g>
      {wire('M211 61h50l45 48h114M211 160h45l47-51',t*1.3)}
      <circle cx="339" cy="109" r="32" fill={ink} stroke={red}/>
      <Text x={339} y={121} color={red} size={36}>!</Text>
      {row(3,i=>rack(459+i*78,111+6*wave(t*.45+i*.3)*mid,t+i,.83))}
      <g transform={at(435+end*18,196)} stroke={gold}>
        <path d="M-28 0H217l-13-10m13 10-13 10" strokeWidth="4"/>
      </g>
    </>
    case '3.5': return <>
      {calendar(112,112,ice)}
      <g transform={at(112,128,1,wave(t)*4)}>
        <circle r="35" fill={ink} stroke={gold}/><Text y={8} color={gold} size={25}>FRI</Text>
      </g>
      {wire('M176 114H290M423 114H576',t*2)}
      {chip(350,114,1.38,a)}
      <g transform={at(499,114,1+mid*.14)}>
        <path d="M0-80V80" strokeDasharray="6 8" stroke={red}/>
        <path d="M0-35L31-22v22q0 22-31 36Q-31 22-31 0v-22Z" fill={ink} stroke={end>.65?ice:red}/>
        <g opacity={1-end}><Text y={11} size={32} color={red}>?</Text></g>
        <g opacity={end}>{tick(0,0)}</g>
      </g>
      {rack(612,112,t)}
      {wire('M610 183v19H367l-13-13',-t,gold)}
      <path d="M355 202l-1-13 13 2" stroke={gold}/>
    </>
    case '3.6': return <>
      <path d="M95 17a30 30 0 1 0 36 40A32 32 0 0 1 95 17" fill={gold} stroke="none"/>
      {row(8,i=>disk(43+i*23,27+((i*19)%40),1.8+wave(t+i*.2)*.7,white))}
      {terminal(120,128,148,94)}
      {avatar(119,127,ice,1.14)}
      {wire('M193 128h64M468 128h72',t*2,a)}
      {plate(251,34,219,159)}
      <Text x={359} y={77} color={red} size={31}>{620+Math.round(12*(1+wave(t)))} / h</Text>
      {row(15,i=><path d={`M${267+i*13} 175v-${i<3?10:69+wave(t+i*.24)*7}`} stroke={i<3?ice:red} strokeWidth={7}/>)}
      <path d="M260 154h196" strokeDasharray="4 7" stroke={gold}/>
      <g opacity={.35+end*.65} strokeDasharray="4 3">{chip(606+end*31,97-20*end,.94,red)}</g>
      {chip(579,135,.98,ice)}
    </>
    case '3.7': return <>
      <circle cx="98" cy="63" r="27" fill={gold} stroke="none"/>
      {cloud(127,94,1.1)}
      {row(9,i=><path d={`M${68+15*i} ${136+((t*104+i*16)%43)}l-6 13`} stroke={ice} strokeWidth={4}/>)}
      {wire('M218 108H278M462 108H560',t*1.4)}
      {terminal(370,105,208,140)}
      <g transform={at(370,103+wave(t)*4)} stroke={mid>.6?red:ice}>
        <path d="M0-49l51 25v54L0 55l-51-25v-54Z" fill={steel}/>
        <path d="M-51-24L0 3 51-24M0 3v52M-27-36L24-10v25" fill="none"/>
        <path d="M-20 17L0-23 20 17Z" fill={ink} stroke={red}/><Text color={red} y={12} size={24}>!</Text>
      </g>
      {documentCard(592,106,1.4,a)}
      {documentCard(618,118,1.25,ice)}
      <circle cx={643} cy={152} r={26+end*5} fill={ink} stroke={gold}/>
      <Text x={643} y={163} color={gold} size={33}>?</Text>
    </>
    case '4.1': return <>
      {row(3,i=>{
        const y=46+i*69, bend=115+(i-1)*28
        return <>
          {wire(`M142 ${y}H210L260 ${bend}H300`,t+i*.21,i===1?ice:gold)}
          {wire(`M418 ${bend}H462L512 ${y}H575`,t+i*.21,i===0?red:ice)}
          {disk(210,y,4)}{disk(512,y,4,i===0?red:ice)}
        </>
      })}
      {avatar(110,45,white,.83)}
      {bubble(110,111,1+.09*wave(t),ice)}
      {bot(110,188,t,.71,gold)}
      <g transform={at(360,115)}>
        <circle r="73" strokeDasharray="2 8" transform={`rotate(${36*t})`} strokeOpacity=".64"/>
        <rect x="-57" y="-57" width="114" height="114" rx="25" fill={ink} strokeWidth="3"/>
        {bot(0,6,t,1.4,a)}
      </g>
      {stack(610,48,.66,red)}
      {keyShape(610,115,.81)}
      {calendarSmall(610,181)}
      {[248,478].map(x=><g key={x} stroke={end>.6?white:ice} opacity={.28+.72*end}>
        <path d={`M${x} 17v196`} strokeDasharray="5 6" strokeDashoffset={-40*t}/>
        <rect x={x-11} y="104" width="22" height="22" transform={`rotate(45 ${x} 115)`} fill={ink}/>
      </g>)}
      {disk(146+mid*134,115,6,ice)}
    </>
    case '4.2': return <>
      {terminal(114,107,152,108)}
      {wire('M51 111h17l11-15 13 34 16-51 16 59 14-27h39',t/(1+t),red,4)}
      {wire('M192 108H256M467 108H527',t*1.5,gold)}
      {plate(246,48,218,127,gold)}
      <path d="M257 47v-16h180v16M267 177v11h151v-11" stroke={gold}/>
      {row(10,i=><path d={`M${272+i*14} 187v-6`} strokeWidth="5"/>)}
      {row(2,i=><g transform={at(306+i*99,112,1,t*520*(i?1:-1))}>
        <circle r="45" fill={steel} stroke={ice}/>
        {row(8,j=><path transform={`rotate(${j*45})`} d="M0-12Q-13-21-3-39L15-35Q4-32 8-9Z" fill={ice} fillOpacity=".42" stroke={ice} strokeWidth={1.5}/>)}
        <circle r="10" fill={ink}/>
      </g>)}
      {rack(563,118,t,.94)}{rack(629,115-end*9,t+.1,.94)}
      <g transform={at(609,120,1+end*.14)}>
        <path d="M7-41L-25 5H-4L-14 43 25-7H5Z" fill={gold} stroke={ink} strokeWidth="4"/>
      </g>
      <path d="M260 205h191" stroke={steel} strokeWidth="8"/>
      <path d={`M260 205h${117+wave(t)*20+40*mid}`} stroke={red} strokeWidth="8"/>
    </>
    case '4.3': return <>
      {avatar(88,138,ice,1.45)}
      {bubble(137,64,1.07,white)}
      {wire('M126 143H201L239 105H282',t,ice)}
      {row(3,i=>documentCard(313+i*41,98-12*wave(.55*t+i*.26),1.13,i===1?red:ice))}
      <g transform={at(358,149,1+.12*wave(t))}>
        <circle r="25" fill={ink} stroke={red}/>{cross(0,0,1.04)}
      </g>
      {wire('M443 110H541',t*.85)}
      {chip(599,100,1.16,gold)}
      <rect x="562" y="152" width="74" height="19" rx="5" fill={ink} stroke={red}/>
      {row(6,i=><path d={`M${570+i*11} 158v7`} stroke={red}/>)}
      {wire('M601 174v24H190v-42',t,mid>.5?gold:ice)}
      {row(4,i=><g transform={at(231+109*i,198,.85+.23*end)}>
        <rect x="-11" y="-11" width="22" height="22" rx="5" fill={ink} stroke={ice}/>
        <g opacity={ease((t-1.8-i*.15)*3.2)}>{tick(0,0,.53)}</g>
      </g>)}
    </>
    case '4.4': return <>
      <g transform={at(115,72,1+wave(t)*.025)}>
        {cloud(0,0,1.15)}
        {row(9,i=><path d={`M${-64+16*i} ${48+((t*117+i*19)%50)}l-8 17`} stroke={ice} strokeWidth={4}/>)}
        <path d="M4 8l-32 52h21l-13 45 55-67H8L24 8Z" fill={gold} stroke={ink} strokeWidth={3}/>
      </g>
      <Text x={116} y={211} color={gold} size={25}>10×</Text>
      {wire('M218 115H391',2*t)}
      {row(4,i=>{
        const p=(i*.25+t*.9)%1
        return <g opacity={Math.sin(Math.PI*p)}>{bubble(204+176*p,105+17*wave(p+i*.2),.62,i%2?ice:white)}</g>
      })}
      <g transform={at(414,114)}>
        <path d="M-25 90V-90H25V90" strokeWidth="5"/>
        {row(6,i=><rect x="-18" y={-78+i*27} width="36" height="21" rx="4" stroke="none"
          fill={i<2+mid*4?red:steel}/>)}
        <circle r="34" fill={ink} stroke={red}/>
        <path d={`M0-20V0L${18*wave(t*2+.16)} ${18*wave(t*2-.09)}`} stroke={white} strokeWidth="4"/>
      </g>
      {wire('M349 92V31L364 16H475L493 34V115H564',t*1.55,red,3+end*2)}
      {bot(602,111,t,1.48)}
      {bubble(648,58,.81,red)}
      <g opacity={.45+end*.55}>{wire('M545 188h120',t,red)}{cross(602,188,.86)}</g>
    </>
    case '4.5': return <>
      {row(3,i=><g opacity={i===0?1:1-end*.68}>
        {avatar(94,43+i*70,[ice,white,gold][i],.87)}
        {wire(`M125 ${43+i*70}H180L233 114H291`,t+i*.3,i===0?ice:gold)}
      </g>)}
      <g transform={at(343,114)}>
        <circle r="70" stroke={gold} strokeDasharray="3 7" transform={`rotate(${90*t})`}/>
        <circle r="59" fill={ink} stroke={ice}/>
        {bot(0,3,t,1.1,ice)}
        {keyShape(2,52,.73)}
      </g>
      {wire('M402 114h98',t,ice)}
      <g transform={at(577,112,1,-4+end*4)}>
        <path d="M-84-62H84V-15a15 15 0 0 0 0 30v47H-84V15a15 15 0 0 0 0-30Z" fill={ink} stroke={white}/>
        <path d="M37-61V61" stroke={white} opacity=".72" strokeDasharray="4 6"/>
        {row(7,i=><path d={`M48 ${i*11-34}h19`} strokeWidth={i%3===0?5:2}/>)}
        <Text x={-24} y={-22} size={21}>#214</Text>
        <path d="M-64-6h79M-64 8h56" opacity=".6"/>
        <path d="M-62 35q27-42 21-7t21-1t14 8l19-8" stroke={ice} strokeWidth="3" strokeDasharray="100 100" pathLength={100} strokeDashoffset={100-end*100}/>
      </g>
      <g transform={at(638,173)}>
        <circle r="28" fill={ink} stroke={end>.5?ice:red}/>
        <g opacity={1-end}><Text y={11} color={red} size={32}>?</Text></g>
        <g opacity={end}>{tick(0,0)}</g>
      </g>
    </>
    case '4.6': return <>
      {bot(106,118,t,1.65)}
      <path d="M43 179h120m-105 10h91" stroke={ice} opacity=".5"/>
      {wire('M162 112H288',t)}
      {keyShape(218+wave(t)*16,78,.89,gold,-9+wave(t)*5)}
      <g transform={at(346,112)}>
        <path d="M0-76L61-50V4Q61 48 0 81Q-61 48-61 4V-50Z" fill={steel} strokeWidth="4"/>
        <path d="M0-61L49-41V4Q49 40 0 66Q-49 40-49 4V-41Z" fill={ink} strokeOpacity=".6"/>
        <path d="M-22-4v-16a22 22 0 0 1 44 0V-4" stroke={white} strokeWidth="5"/>
        <rect x="-30" y="-6" width="60" height="45" rx="8" fill={steel} stroke={white}/>
        {disk(0,12,5,gold)}<path d="M0 16v8" strokeWidth="5"/>
      </g>
      {wire('M407 107H455L515 51H574',t,red)}
      {wire('M407 119H455L515 175H574',t,ice,3+mid*2)}
      {stack(606,53,.74,red)}
      {calendarSmall(607,172)}
      <circle cx={503} cy={62} r="20" fill={ink} stroke={red}/>{cross(503,62,.79)}
      <g transform={at(503,164,.9+end*.2)}><circle r="21" fill={ink} stroke={ice}/>{tick(0,0,.85)}</g>
    </>
    case '4.7': return <>
      {terminal(159,108,227,140,gold)}
      {row(3,i=><g transform={at(155,68+i*40)}>
        {keyShape(-67,0,.54,i===0?red:gold)}
        <path d="M-25-5h69M-25 7h42" stroke={white} strokeWidth="4" opacity=".6"/>
        {disk(75,0,5,i===0||mid>.52?red:ice)}
      </g>)}
      <rect x="54" y={49+loop*82} width="210" height="33" rx="5" fill={gold} fillOpacity=".09" stroke={gold} strokeOpacity=".72"/>
      {wire('M271 114h55m107 0h109',t,red)}
      {row(3,i=><g transform={at(384,48+65*i)}>
        <circle r="29" stroke={red} strokeDasharray="4 5" transform={`rotate(${40*t})`}/>
        <g opacity={.66-.36*mid}>{avatar(0,-1,white,.7)}</g>
        <path d="M-23 23L23-23" stroke={red} strokeWidth="4"/>
        {wire('M29 0H69L106 '+((1-i)*65),t*.85+i*.17,red)}
      </g>)}
      <g transform={at(590,111)}>
        {row(2,i=><circle r={71+((t*43+12*i)%24)} opacity={.13+.27*end} strokeDasharray="2 8" transform={`rotate(${i*22+t*27})`}/>)}
        {bot(0,-5,t,1.33,ice)}
        <path d="M-43 49H-15L-5 31 4 61 13 49H43" stroke={ice} strokeWidth="4"/>
      </g>
    </>
  }
}
function calendarSmall(x:number,y:number) {
  return <g transform={at(x,y,.56)}>{calendar(0,0,ice)}</g>
}

export function Intro34({refId,t}:{refId:string;t:number}){
  const halo=useId()
  return <g stroke={a} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <defs><radialGradient id={halo}>
      <stop stopColor={a} stopOpacity=".18"/>
      <stop offset="1" stopColor={a} stopOpacity="0"/>
    </radialGradient></defs>
    <ellipse cx={120+222*(ease((t-.6)*1.6)+ease((t-1.6)*1.6))} cy="114" rx="193" ry="114" fill={'url(#'+halo+')'} stroke="none"/>
    {opening(refId,t)}
  </g>
}

