// All the drawings. Everything is plain SVG, coloured by the CSS variables in style.css.
(function (root) {
  'use strict';
  const mirror = s => s + `<g transform="scale(-1 1)">${s}</g>`;

  // ---------- costumes: [behind the head, over the head] ----------
  const COSTUME = {
    parcel: ['', `<path d="M-58-46Q-56-102 0-102Q56-102 58-46Q0-66-58-46Z" fill="#8a5a2b"/><path d="M0-102Q56-102 58-46Q30-56 0-57Z" fill="#6f451d"/><path d="M-66-42Q0-74 66-42Q40-26 0-26Q-40-26-66-42Z" fill="#4e2f12"/><rect x="-15" y="-90" width="30" height="22" rx="3" fill="#f3c65a"/><path d="M-15-80H15M0-90V-68" stroke="#8a5a2b" stroke-width="3"/>
      <g transform="translate(44 62) rotate(-8)"><rect x="-30" y="-20" width="64" height="50" rx="3" fill="#d79a55"/><path d="M34-20V30H2V-20Z" fill="#c28542"/><rect x="-6" y="-20" width="13" height="50" fill="#f0d3a4"/><rect x="-26" y="10" width="16" height="11" fill="#fff"/></g>`],
    bank: ['', `<path d="M-46-54Q-50-106 0-106Q50-106 46-54Z" fill="#26222f"/><path d="M0-106Q50-106 46-54H8Q14-84 0-106Z" fill="#15121c"/><path d="M-46-62H46V-52H-46Z" fill="#6d5fd0"/><path d="M-74-56Q0-40 74-56Q64-40 0-38Q-64-40-74-56Z" fill="#26222f"/>
      <path d="M-34 88L0 78L34 88L20 112H-20Z" fill="#fff"/><path d="M-8 84H8L5 94L12 124H-12L-5 94Z" fill="#c22f2a"/><circle cx="28" cy="-12" r="19" fill="#fff" fill-opacity=".2" stroke="#e0a93a" stroke-width="4"/><path d="M44-2Q56 30 48 66" fill="none" stroke="#e0a93a" stroke-width="2"/>`],
    family: [`<g fill="#fff">${[...Array(15)].map((_, i) => { const a = Math.PI * (1.12 - i * 1.24 / 14); return `<circle cx="${(Math.cos(a) * 82).toFixed(1)}" cy="${(-Math.sin(a) * 82 - 4).toFixed(1)}" r="16"/>`; }).join('')}</g>`,
      `<path d="M-62-34Q-62-98 0-98Q62-98 62-34Q30-60 0-60Q-30-60-62-34Z" fill="#c9b6ea"/><path d="M0-98Q62-98 62-34Q30-60 0-60Z" fill="#b19bdb"/><g fill="none" stroke="#e0a93a" stroke-width="4"><circle cx="-28" cy="-10" r="20" fill="#fff" fill-opacity=".22"/><circle cx="28" cy="-10" r="20" fill="#fff" fill-opacity=".22"/><path d="M-8-12Q0-18 8-12"/></g>
      <path d="M0 84Q-34 66-36 88Q-34 108 0 90Q34 108 36 88Q34 66 0 84Z" fill="#c9b6ea"/><circle cy="87" r="8" fill="#b19bdb"/>`],
    tech: ['', `<path d="M-68-6Q-72-88 0-88Q72-88 68-6" fill="none" stroke="#22304f" stroke-width="10"/><rect x="-84" y="-24" width="24" height="44" rx="11" fill="#3b6fd6"/><rect x="60" y="-24" width="24" height="44" rx="11" fill="#2b56b0"/><path d="M-72 18Q-70 60-34 60" fill="none" stroke="#22304f" stroke-width="5"/><ellipse cx="-30" cy="60" rx="11" ry="7" fill="#22304f"/>`],
    official: ['', `<path d="M-72-66Q-66-108 0-108Q66-108 72-66Q40-52 0-52Q-40-52-72-66Z" fill="#27356b"/><path d="M0-108Q66-108 72-66Q40-52 0-52Z" fill="#1c2750"/><path d="M-54-60Q0-44 54-60L52-42Q0-28-52-42Z" fill="#12183a"/><path d="M-50-42Q0-28 50-42Q34-18 0-18Q-34-18-50-42Z" fill="#0c0f26"/><path d="M0-96L6-84L19-83L9-74L12-61L0-68L-12-61L-9-74L-19-83L-6-84Z" fill="#f3c65a"/>`],
    prize: ['', `<path d="M-30-52L4-122L34-54Q0-40-30-52Z" fill="#f5c04a"/><path d="M4-122L34-54Q20-48 8-47Z" fill="#dc9f22"/><path d="M-20-72L24-78M-12-90L16-96" stroke="#d2433a" stroke-width="7"/><circle cx="4" cy="-120" r="11" fill="#d2433a"/><g><rect x="-84" y="-70" width="10" height="10" fill="#fff" transform="rotate(20 -80 -65)"/><rect x="62" y="-80" width="10" height="10" fill="#f5c04a" transform="rotate(40 67 -75)"/><circle cx="-60" cy="-92" r="5" fill="#8fd0ea"/><circle cx="82" cy="-34" r="5" fill="#fff"/><rect x="-92" y="-18" width="9" height="9" fill="#8fd0ea"/></g>`],
    money: ['', `<path d="M-42-56L-46-122Q0-132 46-122L42-56Z" fill="#26222f"/><path d="M4-128Q28-128 46-122L42-56H6Z" fill="#15121c"/><path d="M-43-72Q0-64 43-72V-56H-43Z" fill="#d2433a"/><path d="M-70-58Q0-40 70-58Q60-42 0-40Q-60-42-70-58Z" fill="#26222f"/><g transform="translate(58 58)"><circle r="25" fill="#c98d1e"/><circle cx="-2" cy="-2" r="23" fill="#f5c04a"/><circle cx="-2" cy="-2" r="16" fill="none" stroke="#c98d1e" stroke-width="3"/><path d="M4-8Q-9-13-9-2Q-9 9 4 4" fill="none" stroke="#c98d1e" stroke-width="4"/></g><path d="M0 34Q-16 24-34 36Q-44 40-46 28M0 34Q16 24 34 36Q44 40 46 28" fill="none" stroke="#26222f" stroke-width="6" stroke-linecap="round"/>`],
    romance: ['', `<path d="M-34-58Q-10-82 34-60Q12-56-2-46Q-12-58-34-58Z" fill="#33303f"/><path d="M-50 58Q0 48 50 50" fill="none" stroke="#3f7d4c" stroke-width="6" stroke-linecap="round"/><path d="M4 52Q12 34 28 38Q22 52 4 52Z" fill="#4f9660"/><g transform="translate(60 44)"><circle r="22" fill="#d2433a"/><path d="M-22 0A22 22 0 0 0 22 0Q10 10 0 4Q-10 12-22 0Z" fill="#a82a26"/><path d="M-9-4Q0-16 9-5Q4 6-4 3Q-7 0-1-4" fill="none" stroke="#7c1d1b" stroke-width="3.5" stroke-linecap="round"/></g>`],
    blackmail: ['', `<path d="M-60-40Q-62-100 0-100Q62-100 60-40Q0-58-60-40Z" fill="#26222f"/><path d="M0-100Q62-100 60-40Q30-50 0-50Z" fill="#15121c"/><path d="M-64-44Q0-66 64-44V-28Q0-48-64-28Z" fill="#3a3448"/>`, `<path d="M-70-18Q-30-36 0-18Q30-36 70-18Q62 12 28 8Q8 6 0-2Q-8 6-28 8Q-62 12-70-18Z" fill="#15121c"/>`],
    generic: [`<g fill="#fff">${[[-70, -30], [-74, 4], [-66, 38], [70, -30], [74, 4], [66, 38], [-44, 66], [44, 66], [0, 82], [-50, -62], [50, -62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="27"/>`).join('')}</g>`,
      `<g fill="#fff"><circle cx="-34" cy="-62" r="21"/><circle cx="0" cy="-72" r="25"/><circle cx="34" cy="-62" r="21"/><circle cx="-14" cy="-52" r="15"/><circle cx="16" cy="-52" r="15"/></g><path d="M12-52Q26-46 38-52Q52-48 54-62Q46-44 34-44Q22-38 12-52Z" fill="#d9d3e2"/><path d="M-66-42Q-100-46-102-24Q-84-14-64-28Z" fill="#f3d9d2"/><path d="M66-42Q100-46 102-24Q84-14 64-28Z" fill="#e2bfb8"/>`]
  };
  COSTUME.account = COSTUME.generic;

  const wolf = type => {
    const [behind, over, under = ''] = COSTUME[type] || COSTUME.generic, hideEars = type === 'generic' || type === 'account';
    return `${behind}
    <path d="M-100 130Q-92 62-40 52H40Q92 62 100 130Z" fill="#4a4d63"/><path d="M8 52H40Q92 62 100 130H8Z" fill="#3b3d51"/>
    ${hideEars ? '' : `<path d="M-68-22Q-88-84-70-104Q-40-88-22-50Z" fill="#5f6480"/><path d="M-62-38Q-74-74-66-88Q-48-76-36-54Z" fill="#d98f93"/><path d="M68-22Q88-84 70-104Q40-88 22-50Z" fill="#4a4d63"/><path d="M62-38Q74-74 66-88Q48-76 36-54Z" fill="#b8737a"/>`}
    <path d="M-66-28Q-60-66 0-66Q60-66 66-28Q86-2 72 12Q84 26 62 36Q42 78 0 86Q-42 78-62 36Q-84 26-72 12Q-86-2-66-28Z" fill="#6d728f"/>
    <path d="M0-66Q60-66 66-28Q86-2 72 12Q84 26 62 36Q42 78 0 86Q22 10 0-66Z" fill="#585c77"/>
    <path d="M0-26Q12-2 48 6Q46 62 0 80Q-46 62-48 6Q-12-2 0-26Z" fill="#c9cbdc"/><path d="M0-26Q12-2 48 6Q46 62 0 80Q20 30 0-26Z" fill="#adb0c8"/>
    ${under}
    <path d="M-50-14Q-30-32-10-6Q-30 4-50-14Z" fill="#ffe27a"/><path d="M50-14Q30-32 10-6Q30 4 50-14Z" fill="#ffe27a"/><ellipse cx="-27" cy="-12" rx="4" ry="8" fill="#1b1736"/><ellipse cx="27" cy="-12" rx="4" ry="8" fill="#1b1736"/>
    <path d="M-54-26Q-32-38-8-12M54-26Q32-38 8-12" fill="none" stroke="#33354a" stroke-width="7" stroke-linecap="round"/>
    <path d="M-40 34Q-22 46 0 38Q22 46 40 34Q34 68 0 70Q-34 68-40 34Z" fill="#5c1f2b"/><path d="M-37 37L-30 52L-22 42L-14 54L-6 41L0 52L6 41L14 54L22 42L30 52L37 37Q20 46 0 38Q-20 46-37 37Z" fill="#fff"/><path d="M-18 62Q0 52 18 62Q10 69 0 69Q-10 69-18 62Z" fill="#e0686c"/>
    <path d="M-24 10Q-22-4 0-4Q22-4 24 10Q18 28 0 30Q-18 28-24 10Z" fill="#1b1736"/><path d="M-14 4Q-8-1 2 1" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/>
    ${over}`;
  };

  const sheep = `<g fill="#fff"><path d="M-104 130Q-100 70-60 62H60Q100 70 104 130Z"/>${[[-62, -30], [-70, 8], [-60, 44], [62, -30], [70, 8], [60, 44], [-36, -62], [0, -74], [36, -62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="30"/>`).join('')}</g>
    <path d="M56 30A30 30 0 0 0 99 14Q96 60 104 130H30Q70 90 56 30Z" fill="#dfe3f0"/>
    <path d="M-46-26Q-98-40-102-10Q-78 6-46-8Z" fill="#4c4560"/><path d="M46-26Q98-40 102-10Q78 6 46-8Z" fill="#3a344c"/>
    <path d="M-46-36Q0-56 46-36Q54 20 24 56Q0 72-24 56Q-54 20-46-36Z" fill="#5a5270"/><path d="M0-48Q26-48 46-36Q54 20 24 56Q14 64 0 65Q18 10 0-48Z" fill="#4c4560"/>
    <g fill="#fff"><circle cx="-26" cy="-46" r="16"/><circle cx="0" cy="-52" r="19"/><circle cx="26" cy="-46" r="16"/></g>
    <circle cx="-20" cy="-2" r="10" fill="#fff"/><circle cx="20" cy="-2" r="10" fill="#fff"/><circle cx="-18" cy="0" r="5.5" fill="#1b1736"/><circle cx="18" cy="0" r="5.5" fill="#1b1736"/>
    <path d="M-10 28Q0 22 10 28Q6 37 0 37Q-6 37-10 28Z" fill="#e9a9a4"/><path d="M0 37V43M-14 44Q-6 52 0 43Q6 52 14 44" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M-52 74Q0 100 52 74L58 94Q0 122-58 94Z" fill="#d2433a"/><path d="M20 92L42 84L50 128H26Z" fill="#a82a26"/>`;

  const dog = `<path d="M-100 130Q-90 66-46 56H46Q90 66 100 130Z" fill="#2c2a38"/><path d="M-34 130Q-40 70 0 62Q40 70 34 130Z" fill="#fff"/>
    <path d="M-48-46Q-80-96-94-66Q-104-34-76-6Q-60-18-48-46Z" fill="#2c2a38"/><path d="M48-46Q80-96 94-66Q104-34 76-6Q60-18 48-46Z" fill="#1d1b27"/>
    <path d="M-62-30Q-54-72 0-72Q54-72 62-30Q74 14 52 38Q36 72 0 76Q-36 72-52 38Q-74 14-62-30Z" fill="#2c2a38"/><path d="M0-72Q54-72 62-30Q74 14 52 38Q36 72 0 76Z" fill="#1d1b27"/>
    <path d="M-9-72Q0-76 9-72Q8-30 24-4Q48 10 42 36Q34 70 0 74Q-34 70-42 36Q-48 10-24-4Q-8-30-9-72Z" fill="#fff"/><path d="M9-72Q8-30 24-4Q48 10 42 36Q34 70 0 74Q26 30 4-72Z" fill="#e3e4ee"/>
    <circle cx="-31" cy="-15" r="11" fill="#b9793a"/><circle cx="31" cy="-15" r="11" fill="#b9793a"/><circle cx="-30" cy="-14" r="6.5" fill="#1b1736"/><circle cx="30" cy="-14" r="6.5" fill="#1b1736"/><circle cx="-33" cy="-18" r="3" fill="#fff"/><circle cx="27" cy="-18" r="3" fill="#fff"/>
    <path d="M-42-35Q-32-42-22-36M42-35Q32-42 22-36" stroke="#b9793a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M-18 40Q0 50 18 40Q20 78 0 80Q-20 78-18 40Z" fill="#e0686c"/><path d="M0 46V68" stroke="#b94a50" stroke-width="3"/>
    <path d="M0 26V36M-32 32Q-16 50 0 36Q16 50 32 32" fill="none" stroke="#1b1736" stroke-width="5" stroke-linecap="round"/>
    <path d="M-19 10Q-16 0 0 0Q16 0 19 10Q12 25 0 26Q-12 25-19 10Z" fill="#1b1736"/><path d="M-10 6Q-5 3 2 4" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M-50 82Q0 104 50 82L53 96Q0 118-53 96Z" fill="#d2433a"/><circle cy="108" r="12" fill="#f5c04a"/>`;

  const fog = `<g fill="#6f688c"><path d="M-96 130Q-86 58-40 48H40Q86 58 96 130Z"/><path d="M-52-20Q-60-84-44-92Q-24-78-14-56H14Q24-78 44-92Q60-84 52-20Q60 50 0 62Q-60 50-52-20Z"/></g><g fill="#fff"><circle cx="-20" cy="-14" r="6"/><circle cx="20" cy="-14" r="6"/></g>
    <g fill="#e6e2f0"><ellipse cx="-46" cy="34" rx="82" ry="17" opacity=".75"/><ellipse cx="50" cy="8" rx="76" ry="13" opacity=".6"/><ellipse cx="-30" cy="-46" rx="64" ry="11" opacity=".55"/><ellipse cx="40" cy="66" rx="90" ry="20" opacity=".85"/><ellipse cx="-60" cy="92" rx="90" ry="22" opacity=".9"/></g>`;

  // no face on purpose: all you can see is a hat, a coat and a big box
  const stranger = `<path d="M-108 130Q-100 60-50 44H50Q100 60 108 130Z" fill="#43609c"/><path d="M-50 44L-62 130H-40L-28 60ZM50 44L62 130H40L28 60Z" fill="#34508a"/>
    <path d="M-46-46Q-44-94 0-96Q44-94 46-46Z" fill="#8a5a34"/><path d="M-46-60H46L47-44H-47Z" fill="#5f3b20"/><ellipse cy="-42" rx="78" ry="12" fill="#8a5a34"/>
    <path d="M-60-32H60V74H-60Z" fill="#d9a066"/><path d="M-60-32H60V-20H-60Z" fill="#c4874c"/><path d="M-60 62H60V74H-60Z" fill="#c4874c"/>
    <path d="M-17 6Q-17-12 1-12Q19-12 19 5Q19 16 8 22Q2 26 2 33" fill="none" stroke="#5f3b20" stroke-width="11" stroke-linecap="round"/><circle cx="2" cy="50" r="7" fill="#5f3b20"/>
    <g fill="#d2433a"><path d="M-78 30Q-80 10-62 10Q-46 10-46 26V44Q-48 56-62 56Q-78 54-78 30Z"/><path d="M78 30Q80 10 62 10Q46 10 46 26V44Q48 56 62 56Q78 54 78 30Z"/></g><g fill="#fff"><path d="M-84 50L-54 62L-60 76L-90 62Z"/><path d="M84 50L54 62L60 76L90 62Z"/></g>`;
  const phone = `<path d="M-66 22Q-96 34-98 96Q-98 118-80 118H80Q98 118 98 96Q96 34 66 22Z" fill="#d2433a"/><path d="M20 22H66Q96 34 98 96Q98 118 80 118H36Q58 70 20 22Z" fill="#a82a26"/>
    <path d="M-52 22V6Q-52-2-44-2H-34Q-26-2-26 6V22ZM26 22V6Q26-2 34-2H44Q52-2 52 6V22Z" fill="#7d1f1c"/>
    <circle cy="68" r="36" fill="#fff"/>${[...Array(9)].map((_, i) => { const t = (i * 36 - 60) * Math.PI / 180; return `<circle cx="${(Math.cos(t) * 25).toFixed(1)}" cy="${(68 + Math.sin(t) * 25).toFixed(1)}" r="5.2" fill="#1b1736"/>`; }).join('')}<circle cy="68" r="12" fill="#f5c04a"/>
    <g transform="translate(0 -34) rotate(-7)"><path d="M-98 4Q-96-34 0-36Q96-34 98 4Q98 22 84 22H60Q48 22 46 8Q44-4 0-5Q-44-4-46 8Q-48 22-60 22H-84Q-98 22-98 4Z" fill="#d2433a"/><path d="M-98 4Q-98 22-84 22H-60Q-48 22-46 8Q-46 4-42 1Q-60 14-98 4ZM98 4Q98 22 84 22H60Q48 22 46 8Q46 4 42 1Q60 14 98 4Z" fill="#a82a26"/><path d="M-76-10Q-50-24 0-25" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/></g>
    <g fill="none" stroke="#f5c04a" stroke-width="7" stroke-linecap="round"><path d="M-70-78L-82-96M-38-88L-42-108M70-94L82-110M36-96L42-114"/></g>`;
  const SKY = { wolf: ['#ec6a4c', '#c9432f', '#8f2a24'], fog: ['#c4bdd8', '#a9a1c4', '#8c84ab'], stranger: ['#f7dfa4', '#e3b873', '#b98a4c'], phone: ['#a9b8ee', '#7f92d9', '#5d70bd'], clear: ['#bfe6f4', '#7dbb86', '#5b9c69'], dog: ['#f8cf6a', '#e2a93c', '#c78b22'], none: ['#c4bdd8', '#a9a1c4', '#8c84ab'] };
  function visitor(kind, type) { // the view through the glass
    const [a, b, c] = SKY[kind] || SKY.none;
    return `<rect x="-120" y="-120" width="240" height="240" fill="${a}"/><path d="M-120 20Q-90-14-56 8Q-30-20 0 6Q34-22 62 6Q92-14 120 18V120H-120Z" fill="${b}"/><path d="M-120 60Q-60 30 0 54Q60 30 120 60V120H-120Z" fill="${c}"/>
      <g transform="translate(0 14) scale(.93)">${kind === 'wolf' ? wolf(type) : kind === 'clear' ? sheep : kind === 'dog' ? dog : kind === 'stranger' ? stranger : kind === 'phone' ? phone : fog}</g>`;
  }

  // ---------- the hardware each safety step adds ----------
  const HW = {
    updates: [190, 380, 560].map(y => `<rect x="102" y="${y}" width="18" height="36" rx="3" fill="var(--brass)"/><path d="M111 ${y}V${y + 36}" stroke="var(--brass-d)" stroke-width="3"/>`).join(''),
    screen: `<rect x="293" y="384" width="28" height="84" rx="8" fill="var(--brass)"/><path d="M307 384h6a8 8 0 0 1 8 8v68a8 8 0 0 1-8 8h-6Z" fill="var(--brass-d)" opacity=".5"/><circle cx="307" cy="448" r="6" fill="#1b1736"/><path d="M304 448h6l2 13h-10Z" fill="#1b1736"/>`,
    email: `<rect x="250" y="222" width="66" height="34" rx="5" fill="var(--brass-d)"/><rect x="262" y="231" width="86" height="16" rx="8" fill="var(--brass)"/><circle cx="282" cy="231" r="7" fill="var(--brass)"/><rect x="334" y="218" width="16" height="42" rx="4" fill="var(--brass-d)"/>`,
    twostep: `<rect x="236" y="316" width="50" height="12" rx="6" fill="var(--brass-d)"/><circle cx="342" cy="322" r="8" fill="var(--brass-d)"/><g fill="none" stroke="var(--brass)" stroke-width="4">${[...Array(7)].map((_, i) => { const t = i / 6, x = 262 + t * 78, y = 322 + Math.sin(Math.PI * t) * 24; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="9" ry="5" transform="rotate(${i < 3 ? 30 : i > 3 ? -30 : 0} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')}</g>`,
    passwords: `<rect x="374" y="396" width="46" height="62" rx="7" fill="#3a3448"/><rect x="380" y="402" width="34" height="50" rx="4" fill="#544c68"/><g fill="var(--brass)">${[0, 1, 2, 3, 4, 5].map(i => `<circle cx="${389 + (i % 2) * 16}" cy="${413 + (i >> 1) * 14}" r="4.5"/>`).join('')}</g>`,
    find: `<circle class="glow" cx="42" cy="236" r="78" fill="url(#glow)"/><path d="M42 172V190M22 172H62" stroke="#3a3448" stroke-width="7" stroke-linecap="round"/><path d="M20 206L30 190H54L64 206Z" fill="#3a3448"/><path d="M22 206H62L56 262H28Z" fill="#ffe6a0"/><path d="M42 206H62L56 262H42Z" fill="#f8cf6a"/><path d="M22 206L28 262H56L62 206M42 206V262" fill="none" stroke="#3a3448" stroke-width="4"/>`,
    backup: `<path d="M84 26H356L388 92H52Z" fill="#fff"/><g fill="var(--awn)">${[0, 1, 2, 3].map(i => { const a = 84 + i * 77.7, b = 52 + i * 96; return `<path d="M${a} 26H${a + 38.9}L${b + 48} 92H${b}Z"/>`; }).join('')}</g>${[...Array(7)].map((_, i) => `<path d="M${52 + i * 48} 92H${100 + i * 48}V100A24 18 0 0 1 ${52 + i * 48} 100Z" fill="${i % 2 ? '#e9e3f0' : 'var(--awn-d)'}"/>`).join('')}`,
    safeword: `<rect x="376" y="286" width="42" height="74" rx="8" fill="var(--brass)"/><rect x="381" y="291" width="32" height="64" rx="5" fill="var(--brass-d)"/><path d="M388 302H406M388 309H406M388 316H406" stroke="#1b1736" stroke-width="3"/><circle cx="397" cy="338" r="9" fill="#fff"/>`
  };

  const door = `<svg id="door" viewBox="0 0 440 660" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="who">
    <title id="who">A blue front door with a brass peephole</title>
    <defs><radialGradient id="glow"><stop offset="0" stop-color="#ffd76e" stop-opacity=".85"/><stop offset="1" stop-color="#ffd76e" stop-opacity="0"/></radialGradient>
    <linearGradient id="fan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#f8c957"/></linearGradient>
    <clipPath id="glass"><circle r="106"/></clipPath></defs>
    <path d="M36 630H404V660H36Z" fill="var(--step-d)"/><path d="M58 606H382V632H58Z" fill="var(--step)"/><path d="M58 606H382V613H58Z" fill="var(--trim)"/>
    <path d="M84 86H356V608H84Z" fill="var(--trim)"/><path d="M340 100H356V608H340Z" fill="var(--trim-d)"/><path d="M70 70H370V92H70Z" fill="var(--trim)"/><path d="M70 88H370V94H70Z" fill="var(--trim-d)"/>
    <rect x="104" y="102" width="232" height="506" fill="var(--trim-d)"/>
    <path d="M110 108H330V152H110Z" fill="url(#fan)"/><path d="M220 152V108M220 152L150 108M220 152L290 108M220 152L110 126M220 152L330 126" stroke="var(--trim)" stroke-width="5"/><path d="M104 150H336V160H104Z" fill="var(--trim)"/>
    <rect x="110" y="160" width="220" height="448" fill="var(--door)"/><path d="M110 160H122V608H110Z" fill="var(--door-l)"/><path d="M322 160H330V608H322Z" fill="var(--door-d)"/>
    ${[[134, 184, 76, 184], [230, 184, 76, 184], [134, 436, 76, 144], [230, 436, 76, 144]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--door-d)"/><path d="M${x + 5} ${y + 5}H${x + w}V${y + h}H${x + 5}Z" fill="var(--door-l)"/><rect x="${x + 5}" y="${y + 5}" width="${w - 10}" height="${h - 10}" fill="var(--door)"/>`).join('')}
    <rect x="164" y="388" width="112" height="28" rx="5" fill="var(--brass)"/><rect x="172" y="396" width="96" height="11" rx="3" fill="var(--brass-d)"/>
    <circle cx="309" cy="404" r="12" fill="var(--brass-d)"/><circle cx="307" cy="402" r="10" fill="var(--brass)"/>
    ${Object.entries(HW).map(([k, s]) => `<g class="hw" data-hw="${k}">${s}</g>`).join('')}
    <g class="lens"><circle r="124" fill="#1b1736" opacity=".18" cx="5" cy="8"/><circle r="122" fill="var(--brass)"/><path d="M86-86A122 122 0 0 1-86 86A122 122 0 0 0 86-86Z" fill="var(--brass-d)"/><circle r="112" fill="var(--brass-d)"/><circle r="107" fill="#1b1736"/>
      <g clip-path="url(#glass)"><g id="visitor"></g><circle class="shut" r="108" fill="#1b1736"/><path d="M-84-50Q-62-88-20-96" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="9" stroke-linecap="round"/><circle cx="-92" cy="-26" r="5" fill="#fff" fill-opacity=".65"/></g></g>
  </svg>`;

  const api = { door, visitor, HW, wolf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Art = api;
})(typeof self !== 'undefined' ? self : this);
