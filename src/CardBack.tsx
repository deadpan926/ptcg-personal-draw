import { useId } from 'react'
import { imageBase, pages } from './site'

// Preload once so the short flip doesn't wait for a fresh image request.
// Leave the vector back visible if no local image can be decoded.
function preloadBack([ext, ...rest]: string[]) {
  if (!ext) return
  const image = new Image()
  image.onload = () => {
    document.documentElement.style.setProperty('--card-back-art', 'url("' + image.src + '")')
  }
  image.onerror = () => preloadBack(rest)
  image.src = imageBase + 'img/card-back.' + ext
}
if (!pages) preloadBack(['jpeg', 'jpg', 'png'])

// Local artwork sits above the engraving, below the animated reflection.
// Resolve from the page at runtime so replacing the file doesn't require a build.
export function CardBack() {
  const id = useId()
  const metal = 'url(#' + id + 'metal)'
  return <span className="card-back" aria-hidden="true">
    <svg viewBox="0 0 300 420" fill="none">
      <defs>
        <linearGradient id={id + 'metal'} x1="0" x2="1" y1="0" y2=".88">
          <stop stopColor="#fff3af"/><stop offset=".17" stopColor="#a46e38"/>
          <stop offset=".35" stopColor="#ffe9b1"/><stop offset=".5" stopColor="#fffbd5"/>
          <stop offset=".69" stopColor="#cd8b44"/><stop offset=".86" stopColor="#fff5c8"/>
          <stop offset="1" stopColor="#c39049"/>
        </linearGradient>
        <radialGradient id={id + 'sky'}>
          <stop stopColor="#1b94ee"/><stop offset=".26" stopColor="#103d81"/>
          <stop offset=".62" stopColor="#101f45"/><stop offset="1" stopColor="#040d22"/>
        </radialGradient>
        <pattern id={id + 'lace'} width="24" height="36" patternUnits="userSpaceOnUse">
          <path d="M0 0 24 36 M24 0 0 36 M12 0 24 18 12 36 0 18Z" stroke="#75c9ff" strokeOpacity=".15" strokeWidth=".65"/>
        </pattern>
      </defs>
      <rect width="300" height="420" rx="15" fill={metal}/>
      <rect x="4" y="4" width="292" height="412" rx="12" fill={'url(#' + id + 'sky)'}/>
      <rect x="10" y="10" width="280" height="400" rx="9" fill={'url(#' + id + 'lace)'} stroke={metal}/>
      <g stroke={metal}>
        <path d="M16 50 50 16H250L284 50V370L250 404H50L16 370Z"/>
        <path d="M150 30 280 210 150 390 20 210Z M150 56 276 210 150 364 24 210Z" opacity=".48"/>
        {[0,180].map(angle => <g key={angle} transform={'rotate(' + angle + ' 150 210)'}>
          <path d="M16 44V16H44L29 22 22 29Z M284 44V16H256L271 22 278 29Z M104 16H196L160 21 150 31 140 21Z" fill={metal}/>
          <path d="M16 120 22 78 66 23 111 29 M284 120 278 78 234 23 189 29"/>
          <path d="M59 55 62 66 72 69 62 72 59 83 56 72 46 69 56 66Z M241 55 244 66 254 69 244 72 241 83 238 72 228 69 238 66Z" fill={metal}/>
          <path d="M150 40 159 75 150 107 141 75Z" fill="#081733"/>
          <path d="M150 51 154 74 150 92 146 74Z" fill="#b6f6ff"/>
        </g>)}
      </g>
      <g transform="translate(150 210)">
        <circle r="115" stroke={metal} strokeWidth="2"/>
        <circle r="110" stroke="#fff2b8" strokeDasharray="1 5" strokeWidth="5"/>
        <circle r="102" stroke={metal}/>
        {Array.from({length: 12}, (_, n) => <g key={n} transform={'rotate(' + n * 30 + ')'}>
          <path d="M-7-98 0-112 7-98 0-84Z" fill={metal}/>
          <path d="M-20-95 0-46 20-95" stroke="#a8e7ff" opacity=".48"/>
          <circle cy="-99" r="2.6" fill="#071b40"/>
        </g>)}
        <circle r="77" fill="#030e25" stroke={metal} strokeWidth="2"/>
        <circle r="69" stroke="#85e5ff" strokeDasharray="42 6 6 6" strokeWidth="1.4"/>
        <circle r="61" fill={'url(#' + id + 'sky)'}/>
        <path d="M28-94 -54 12 -10 12 -37 91 57-20 11-20Z" fill={metal} stroke="#091b3c" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M24-80 -15-3 -44 6Z M-25 71 7-6 45-15Z" fill="#fffbd8"/>
      </g>
    </svg>
    <span className="back-art"/>
  </span>
}
