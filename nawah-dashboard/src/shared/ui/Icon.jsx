/* ===== Icon set (stroke, 24x24) ===== */
const ICON_PATHS = {
  dashboard:'M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z',
  path:'M6 4v10a4 4 0 0 0 4 4h4M18 4v.01M6 4a2 2 0 1 1 0-.01M18 18a2 2 0 1 1 0 .01M14 18a4 4 0 0 0 4-4V8',
  code:'M8 7l-5 5 5 5M16 7l5 5-5 5M13 4l-2 16',
  trophy:'M8 4h8v4a4 4 0 1 1-8 0V4ZM6 5H4a2 2 0 0 0 0 4h2M18 5h2a2 2 0 0 1 0 4h-2M9 16h6M10 16l-.5 4h5l-.5-4M8 20h8',
  community:'M17 20v-2a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v2M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 20v-2a3 3 0 0 0-2.2-2.9M15.5 4.2a3.5 3.5 0 0 1 0 6.6',
  store:'M3 9l1.5-5h15L21 9M3 9v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9M3 9h18M9 13h6',
  user:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  certificate:'M12 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM9.5 13.5L8 21l4-2 4 2-1.5-7.5',
  search:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
  bell:'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  fire:'M12 3s4 4 4 8a4 4 0 0 1-8 0c0-1 .5-2 1-2.5C9 11 12 9 12 3ZM12 21a5 5 0 0 0 5-5c0-2-1-3.5-2-4.5',
  flag:'M5 21V4M5 4l9 0 -1.5 3L14 10H5',
  play:'M6 4l14 8-14 8V4Z',
  playCircle:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM10 9l5 3-5 3V9Z',
  check:'M5 12l4.5 4.5L19 7',
  checkCircle:'M9 12l2 2 4-4M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  lock:'M6 11V8a6 6 0 1 1 12 0v3M5 11h14v10H5V11Z',
  clock:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
  star:'M12 3l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9L6.7 19.5l1.1-6L3.4 9.3l6-.8L12 3Z',
  bolt:'M13 2L4 14h7l-1 8 9-12h-7l1-8Z',
  arrowL:'M19 12H5M11 6l-6 6 6 6',
  arrowR:'M5 12h14M13 6l6 6-6 6',
  chevL:'M15 6l-6 6 6 6',
  chevR:'M9 6l6 6-6 6',
  chevD:'M6 9l6 6 6-6',
  plus:'M12 5v14M5 12h14',
  heart:'M12 20s-7-4.6-9.2-9C1.3 8 3 4.5 6.3 4.5c2 0 3 1.2 3.7 2.3C10.7 5.7 11.7 4.5 13.7 4.5 17 4.5 18.7 8 17.2 11 15 15.4 12 20 12 20Z',
  message:'M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-6.5A8 8 0 1 1 21 12Z',
  send:'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7Z',
  book:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM4 5v14',
  layers:'M12 3l9 5-9 5-9-5 9-5ZM3 13l9 5 9-5M3 17l9 5 9-5',
  target:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  terminal:'M4 4h16v16H4V4ZM7 9l3 3-3 3M13 15h4',
  cpu:'M6 6h12v12H6V6ZM9 9h6v6H9V9M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3',
  sparkle:'M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6L12 3ZM19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z',
  settings:'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 13a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1A1.6 1.6 0 0 0 7 19.4a1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H1a2 2 0 0 1 0-4h.1A1.6 1.6 0 0 0 2.6 7a1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 7 2.6h.1A1.6 1.6 0 0 0 9 1.1V1a2 2 0 0 1 4 0v.1A1.6 1.6 0 0 0 15 2.6a1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.1a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.4 1Z',
  logout:'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  calendar:'M3 9h18M7 3v3M17 3v3M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  users:'M17 20v-2a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v2M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM21 20v-2a3 3 0 0 0-2.2-2.9',
  rocket:'M5 16c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.8-.8.7-2 0-2.8a2 2 0 0 0-3 0ZM9 15l-3-3c1-5 5-9 11-9 0 6-4 10-9 11ZM15 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z',
  grid:'M4 4h7v7H4V4ZM13 4h7v7h-7V4ZM4 13h7v7H4v-7ZM13 13h7v7h-7v-7Z',
  download:'M12 3v12M7 11l5 4 5-4M5 21h14',
  eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  globe:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.5 2.5 3.8 5.7 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.7-3.8-9S9.5 5.5 12 3Z',
  filter:'M3 5h18l-7 8v6l-4-2v-4L3 5Z',
  more:'M12 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2ZM12 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5',
  refresh:'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
};

export function Icon({name, size=24, stroke=1.7, fill='none', style, className}){
  const d = ICON_PATHS[name] || ICON_PATHS.target;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill==='solid'?'currentColor':'none'}
      stroke={fill==='solid'?'none':'currentColor'} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round"
      className={className} style={style} aria-hidden="true">
      <path d={d}/>
    </svg>
  );
}

export function BrandMark({size=38}){
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#15141B"/>
      <path d="M12 26V14l8 8 0-8M20 14l8 8" stroke="#5BE49B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="28" cy="13" r="2.4" fill="#12B886"/>
    </svg>
  );
}

export { ICON_PATHS };
