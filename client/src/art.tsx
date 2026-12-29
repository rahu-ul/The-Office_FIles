const N = '#0B1020', C = '#151D2E', G = '#D6B46A', S = '#7897C7', W = '#F4F1E9', R = '#B94A48'
const Svg = ({ box, className, children }: { box: string; className?: string; children: any }) => <svg viewBox={box} aria-hidden className={className} preserveAspectRatio="xMidYMid slice">{children}</svg>
const blinds = (w: number) => Array.from({ length: 14 }, (_, i) => <rect key={i} y={8 + i * 11} width={w} height="4" fill={S} opacity=".12" />)

const people: Record<string, [string, string, string, string, string]> = {
  'Priya Nair': ['#b87952', '#17100f', 'M30 66Q24 16 60 18t32 50l4 52-18-6 2-50Q62 58 44 46q-4 20-2 68l-18 6z', '#7a2f45', ''],
  'Marcus Reed': ['#7a4a32', '#0d0a0a', 'M36 52q-2-32 24-32t24 32q-8-16-24-16T36 52z', '#2e3440', 'M39 58h17v11H39zM64 58h17v11H64zM56 62h8'],
  'Elena Petrova': ['#efc6a8', '#d9b36c', 'M28 88Q22 18 62 20t30 68q-14 6-16-4V52Q60 50 46 40q-6 14-4 46-4 8-14 2z', '#2f6f73', 'M28 60q-6 0-4 16'],
  'Dev Kapoor': ['#c68d63', '#24160f', 'M35 54q-10-22 8-26 4-14 24-8 22 0 18 34-6-18-18-16-14 10-32 16zM40 72q4 30 20 30t20-30q-8 12-20 10t-20-10z', '#6b6f45', ''],
}

export function Portrait({ name, className = 'portrait-card' }: { name: string; className?: string }) {
  const [skin, hair, style, coat, extra] = people[name] ?? people['Dev Kapoor']
  return (
    <Svg box="0 0 120 140" className={className}>
      <rect width="120" height="140" fill={C} />{blinds(120)}
      <path d="M10 140q4-42 50-42t50 42z" fill={coat} /><path d="M46 100l14 26 14-26z" fill={W} /><path d="M51 82h18v22l-9 8-9-8z" fill={skin} />
      <ellipse cx="60" cy="62" rx="24" ry="30" fill={skin} /><path d="M60 32a24 30 0 0 1 0 60q14-30 0-60z" fill={N} opacity=".22" />
      <path d={style} fill={hair} />
      <path d="M45 58h11M64 58h11M53 80q7 3 14 0M60 62l-3 11h5" stroke={N} strokeWidth="2" fill="none" />
      <circle cx="50" cy="63" r="2" fill={N} /><circle cx="70" cy="63" r="2" fill={N} />
      <path d={extra} stroke={G} strokeWidth="2" fill="none" />
    </Svg>
  )
}

const roles = {
  investigator: <><path d="M35 240l18-118 32-18h30l32 18 18 118z" fill="#7a6444" /><path d="M85 104l15 40 15-40z" fill={W} /><path d="M85 104l-12 50 27-10 27 10-12-50" fill="#5c4a32" /><ellipse cx="100" cy="76" rx="22" ry="27" fill="#c68d63" /><path d="M62 62q38 14 76 0l-14-6-6-28H82l-6 28z" fill="#2b2620" /><circle cx="142" cy="156" r="24" fill={S} fillOpacity=".35" stroke={G} strokeWidth="6" /><path d="M159 173l22 26" stroke={G} strokeWidth="9" /></>,
  saboteur: <><path d="M25 240q0-100 40-128-8-84 35-84t35 84q40 28 40 128z" fill="#05070f" stroke={R} strokeWidth="3" /><path d="M76 70q24-28 48 0-2 40-24 46-22-6-24-46z" fill="#1d1418" /><path d="M80 76l16 6-14 4zM120 76l-16 6 14 4z" fill={R} /><path d="M58 160h58v48H58z" fill={W} transform="rotate(-9 87 184)" />{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${62 + i * 10} 204l${i - 3} 30`} stroke={W} strokeWidth="6" />)}<path d="M66 176h38" stroke={R} strokeWidth="7" /></>,
  analyst: <><path d="M38 240q2-110 62-110t62 110z" fill="#3b3352" /><ellipse cx="100" cy="86" rx="25" ry="31" fill="#efc6a8" /><circle cx="100" cy="46" r="18" fill="#8a3b22" /><path d="M72 92q-6-42 28-38t28 38q-10-30-44-24z" fill="#8a3b22" /><g fill="none" stroke={G} strokeWidth="3"><circle cx="89" cy="90" r="9" /><circle cx="112" cy="90" r="9" /><path d="M98 90h5" /></g><path d="M30 158l60-10 8 70-60 10zM110 148l60 10-8 70-60-10z" fill={W} /><path d="M42 172l36-6M45 188l36-6M122 166l36 6M119 182l36 6" stroke={N} strokeWidth="3" /><path d="M78 190q22-18 44 0" stroke={R} strokeWidth="3" fill="none" /></>,
  officer: <><path d="M22 240q6-108 78-108t78 108z" fill="#1f4a46" /><ellipse cx="100" cy="88" rx="26" ry="32" fill="#7a4a32" /><path d="M70 70q4-36 30-36t30 36z" fill="#10201f" /><path d="M66 70h68l6 10H60z" fill="#05070f" /><circle cx="100" cy="52" r="7" fill={G} /><path d="M84 138l16 40 16-40" stroke={G} strokeWidth="3" fill="none" /><path d="M86 174h28v36H86z" fill={W} /><path d="M140 150l36 12q0 46-36 66-36-20-36-66z" fill={N} stroke="#6FB7A8" strokeWidth="5" /><path d="M126 190l11 11 18-24" stroke="#6FB7A8" strokeWidth="6" fill="none" /></>,
}

export const RoleArt = ({ role, className }: { role: keyof typeof roles; className?: string }) => <Svg box="0 0 200 240" className={className}><rect width="200" height="240" fill={C} />{blinds(200)}<circle cx="100" cy="90" r="80" fill={G} opacity=".1" />{roles[role]}</Svg>

const scenes: Record<string, any> = {
  'Access log': <><rect x="38" y="6" width="44" height="60" rx="4" fill="#2b3552" /><rect x="44" y="12" width="32" height="14" fill="#6FB7A8" /><rect x="22" y="34" width="44" height="28" rx="3" fill={S} transform="rotate(-14 44 48)" /><path d="M28 50l32-8" stroke={N} strokeWidth="5" /></>,
  'Meeting record': <><ellipse cx="60" cy="48" rx="46" ry="15" fill="#5c432c" />{[24, 48, 72, 96].map(x => <path key={x} d={`M${x - 9} 36q0-14 9-14t9 14zM${x} 10a6 6 0 1 1-.1 0`} fill="#05070f" />)}<path d="M50 44h20v10H50z" fill={W} /></>,
  'Security report': <><path d="M0 52l40-14h40l40 14v20H0z" fill="#20283c" /><path d="M48 12h24v40H48z" fill="#05070f" /><path d="M60 24a5 5 0 1 1-.1 0M53 52q0-18 7-18t7 18z" fill={S} /><path d="M6 6h22v10H6zM28 9l8-3v10l-8-3" fill={W} /><circle cx="108" cy="10" r="4" fill={R} /></>,
  'Deleted message': <><rect x="36" y="2" width="48" height="68" rx="7" fill="#05070f" stroke={S} /><path d="M42 12h28v10H42zM52 28h26v10H52z" fill={S} /><path d="M42 44h30v10H42z" fill="none" stroke={R} strokeDasharray="3 2" /><path d="M44 46l26 8" stroke={R} strokeWidth="2" /></>,
  'Revision history': <>{[0, 1, 2].map(i => <path key={i} d={`M${24 + i * 14} ${6 + i * 5}h46v54h-46z`} fill={W} stroke={N} />)}<path d="M58 28h32M58 36h32M58 52h24" stroke={C} strokeWidth="2" /><path d="M56 44h36" stroke={R} strokeWidth="4" /></>,
  'Unverified tip': <><path d="M26 10l66-5 4 58-68 4z" fill="#efdc8a" /><path d="M36 24q10-7 18 0t20-2M36 36q14 6 28 0t20 1M38 48q10-5 26 0" stroke={N} strokeWidth="2" fill="none" /><path d="M52 2h20v12H52z" fill={W} opacity=".6" /></>,
}

export const EvidenceArt = ({ category }: { category: string }) => <Svg box="0 0 120 72" className="photo"><rect width="120" height="72" fill={C} /><ellipse cx="60" cy="20" rx="60" ry="36" fill={G} opacity=".14" />{scenes[category]}</Svg>

const puzzles = {
  code: <><rect x="120" y="8" width="80" height="64" rx="6" fill="#2b3552" />{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={140 + (i % 3) * 20} cy={24 + Math.floor(i / 3) * 18} r="6" fill={i === 4 ? G : S} />)}<path d="M20 40h70M230 40h70" stroke={S} strokeDasharray="4 4" /></>,
  memory: <><path d="M70 14h78l-8 14 10 12-12 26H70z" fill={W} /><path d="M164 12h86v56h-92l12-26-10-12z" fill={W} transform="rotate(4 205 40)" /><path d="M82 30h48M82 44h40M182 30h52M180 44h44" stroke={C} strokeWidth="3" /></>,
  timeline: <><path d="M20 58h280" stroke={R} strokeWidth="3" />{[60, 160, 260].map((x, i) => <g key={x}><circle cx={x} cy="30" r="20" fill={W} /><path d={`M${x} 30V16M${x} 30l${[10, 0, -11][i]} ${[4, 13, 2][i]}`} stroke={N} strokeWidth="3" /><circle cx={x} cy="58" r="5" fill={G} /></g>)}</>,
}

export const MissionArt = ({ id }: { id: keyof typeof puzzles }) => <Svg box="0 0 320 80" className="h-20 w-full rounded"><rect width="320" height="80" fill={N} />{puzzles[id]}</Svg>
