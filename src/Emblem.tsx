// The mission insignia is drawn in layers so the glow and traces remain sharp at every size.
export function Emblem() {
  const lines = [
    'M188 206L100 164H61L17 142',
    'M198 198L116 157V124L73 102H24',
    'M194 192L154 172V124L130 112V83',
    'M171 219H107L63 197H28',
    'M172 230L129 251H48L10 270',
    'M235 245L161 282H128L92 300',
    'M252 250L212 270V303',
    'M304 234L356 260H417L472 286',
    'M319 229L392 229L431 249H499',
    'M318 211H392L451 181H486',
    'M317 203L385 169V145L429 123H475',
    'M300 191L359 161V96L422 64H496',
    'M293 178L337 156V74L405 40V6',
    'M309 243L365 271H386L454 305',
  ]
  return (
    <svg className="emblem" viewBox="0 0 470 300" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="pulse">
          <stop stopColor="#00ffc8" stopOpacity=".46" />
          <stop offset="1" stopColor="#00978d" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rim" x2=".7" y2="1">
          <stop stopColor="#dcfffc" />
          <stop offset=".22" stopColor="#50ffda" />
          <stop offset=".49" stopColor="#22dbce" />
          <stop offset=".8" stopColor="#018995" />
          <stop offset="1" stopColor="#53ffdf" />
        </linearGradient>
        <linearGradient id="shell" x2=".3" y2=".96">
          <stop stopColor="#09566a" />
          <stop offset=".24" stopColor="#25c5bd" />
          <stop offset=".39" stopColor="#01556d" />
          <stop offset=".8" stopColor="#093043" />
          <stop offset="1" stopColor="#1bc8af" />
        </linearGradient>
        <linearGradient id="glass" x2=".6" y2="1">
          <stop stopColor="#16bfaf" />
          <stop offset=".47" stopColor="#086265" />
          <stop offset="1" stopColor="#032137" />
        </linearGradient>
        <linearGradient id="metal" x2=".4" y2="1">
          <stop stopColor="#efffff" />
          <stop offset=".51" stopColor="#98ffea" />
          <stop offset="1" stopColor="#2feaca" />
        </linearGradient>
        <linearGradient id="foot" x2="1" y2="0">
          <stop stopColor="#034a5b" />
          <stop offset=".24" stopColor="#188793" />
          <stop offset=".25" stopColor="#0e4b61" />
          <stop offset=".5" stopColor="#07354b" />
          <stop offset=".5" stopColor="#082539" />
          <stop offset=".82" stopColor="#0b4054" />
          <stop offset="1" stopColor="#031c31" />
        </linearGradient>
        <pattern id="space" width="64" height="32" patternUnits="userSpaceOnUse">
          <path d="M0 16 32 0 64 16 32 32Z" stroke="#1ac7bf" opacity=".16" strokeWidth=".7" />
          <circle cx="32" r="1" fill="#19aa99" opacity=".36" />
        </pattern>
        <pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".65" fill="#9effea" />
        </pattern>
        <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <path
          id="plate"
          d="M136 219 226 176Q245 167 264 176L354 219Q365 225 354 231L264 274Q245 283 226 274L136 231Q125 225 136 219Z"
        />
        <path
          id="shield"
          d="M239 32Q273 54 310 58L309 100Q309 163 241 204Q178 172 173 108L170 64Q208 57 239 32Z"
        />
      </defs>
      <ellipse cx="244" cy="157" rx="207" ry="170" fill="url(#pulse)" opacity=".63" />
      <rect width="470" height="300" fill="url(#space)" />
      {lines.map((line, i) => (
        <g key={i}>
          <path
            d={line}
            stroke="#26e8ce"
            opacity={i % 3 === 1 ? 0.58 : 0.24}
            strokeWidth={i % 2 ? 1 : 1.3}
          />
          <path
            d={line}
            pathLength="100"
            strokeDasharray="7 93"
            strokeDashoffset={-((i * 13) % 86)}
            stroke="#4bffe5"
            strokeWidth="1.4"
            opacity={i % 2 ? 0.84 : 0.54}
          />
        </g>
      ))}
      {[
        [92, 219],
        [129, 83],
        [116, 124],
        [385, 168],
        [419, 232],
        [367, 260],
        [336, 116],
        [135, 251],
        [73, 102],
        [401, 138],
        [389, 88],
        [211, 270],
        [154, 136],
        [44, 164],
        [232, 12],
        [319, 33],
        [364, 203],
        [183, 72],
      ].map(([x, y], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r={i % 2 ? 5 : 7} filter="url(#bloom)" fill="#23ffda" opacity=".7" />
          <circle r={i % 2 ? 1.5 : 2} fill="#a7fff5" />
          {i % 3 === 0 && <path d="M0-6V6M-4 0H4" stroke="#65ffed" />}
        </g>
      ))}
      <g strokeLinejoin="round">
        <use href="#plate" y="9" fill="#061928" stroke="#22a8a7" strokeWidth="1.2" />
        <use href="#plate" y="3" stroke="#40f8c7" strokeWidth="3" filter="url(#bloom)" />
        <use href="#plate" y="3" stroke="#4fffd4" strokeWidth="1.5" />
        <use href="#plate" y="-2" fill="url(#foot)" stroke="#0d6879" strokeWidth="9" />
        <use href="#plate" y="-9" fill="#082b3a" stroke="#2c9ba0" strokeWidth="1.6" />
        <use
          href="#plate"
          transform="translate(245 216) scale(.91) translate(-245 -225)"
          stroke="#23c3b1"
          strokeDasharray="23 8 10 8 30 12"
          strokeWidth="1.4"
        />
        <use
          href="#plate"
          transform="translate(245 212) scale(.79) translate(-245 -225)"
          fill="url(#foot)"
          stroke="#145464"
          strokeWidth="6"
        />
        <use
          href="#plate"
          transform="translate(245 206) scale(.79) translate(-245 -225)"
          fill="#0b3b48"
          stroke="#33f7d1"
          strokeWidth="1.7"
        />
        <ellipse cx="244" cy="206" rx="79" ry="37" fill="url(#pulse)" />
        <ellipse
          cx="244"
          cy="206"
          rx="56"
          ry="24"
          stroke="#6bffdf"
          strokeDasharray="6 9 16 7 24 3"
          opacity=".8"
        />
        <ellipse cx="244" cy="206" rx="36" ry="15" stroke="#82ffef" />
        <ellipse cx="244" cy="205" rx="25" ry="7" fill="#21ffca" filter="url(#bloom)" />
      </g>
      <g className="hover-shield">
        <use href="#shield" x="10" fill="url(#shell)" stroke="#72e7d7" strokeWidth="1" />
        <use href="#shield" x="6" fill="url(#shell)" stroke="#0d7884" strokeWidth="1" />
        <use href="#shield" fill="url(#rim)" stroke="#cffff5" strokeWidth="1.5" />
        <path
          d="M239 41Q270 61 302 65L301 100Q301 158 241 194Q185 164 181 107L178 70Q211 63 239 41Z"
          fill="url(#glass)"
          stroke="#006161"
          strokeWidth="1.5"
        />
        <path
          d="M239 41 241 194Q185 164 181 107L178 70Q211 63 239 41"
          fill="#65ffe2"
          opacity=".18"
        />
        <path
          d="M239 41 241 194Q301 158 301 100L302 65Q270 61 239 41"
          fill="url(#dots)"
          opacity=".22"
        />
        <path
          d="M239 48Q268 67 296 70L295 103Q295 154 241 187Q191 159 187 107L185 75Q213 68 239 48Z"
          stroke="#6bfdde"
          strokeWidth="1.3"
        />
        <path
          d="M173 64Q207 57 239 32L310 58 302 65Q270 61 239 41Q211 63 178 70Z"
          fill="#bdfff2"
          opacity=".32"
        />
        <g transform="rotate(-3 240 118)">
          <path d="M223 112V98a17 17 0 0 1 34 0v14" stroke="#043c49" strokeWidth="12" />
          <path d="M221 111V97a17 17 0 0 1 34 0v14" stroke="url(#metal)" strokeWidth="8" />
          <rect x="213" y="106" width="56" height="43" rx="7" fill="#063f50" />
          <rect x="210" y="104" width="56" height="42" rx="6" fill="url(#metal)" stroke="#94ffed" />
          <path d="M235 125a6 6 0 1 1 6 0l1 10h-8Z" fill="#075063" />
        </g>
      </g>
    </svg>
  )
}
