import { useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { getState, subscribe } from './store'
import { DEFAULT_EMOJI, moduleLabel } from './i18n'
import { budgetColor } from './lib/cats'
import { BUDGET_EMOJI, GROCERY_EMOJI } from './lib/categories'
import type { ModuleId, State } from './types'

/*
 * Our own pictograms: one hand, one line, the style of the bottom bar. Sections, categories and settings are drawn
 * with them; Settings → Look can switch the whole app back to emoji. What people write themselves stays as written.
 */
export const PATHS: Record<string, ReactNode> = {
  rainbow: <path d="M3 18.5a9 9 0 0 1 18 0M6.4 18.5a5.6 5.6 0 0 1 11.2 0M9.8 18.5a2.2 2.2 0 0 1 4.400 0" />,
  warn: <><path d="M10.300 4.600 2.900 17.600a2 2 0 0 0 1.700 3h14.800a2 2 0 0 0 1.700-3L13.700 4.600a2 2 0 0 0-3.400 0Z" /><path d="M12 9.500v4.200" /><circle cx="12" cy="17" r=".9" fill="currentColor" /></>,
  today: <><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 9.8h17M8 3v4M16 3v4" /><circle cx="8.5" cy="14" r=".9" fill="currentColor" /><circle cx="12" cy="14" r=".9" fill="currentColor" /><circle cx="15.5" cy="14" r=".9" fill="currentColor" /></>,
  tasks: <><circle cx="5.5" cy="7" r="1.8" /><circle cx="5.5" cy="12.5" r="1.8" /><circle cx="5.5" cy="18" r="1.8" /><path d="M10 7h10M10 12.5h10M10 18h10" /></>,
  cart: <><path d="M2.5 4h2.6l2.3 11h11l2-8H6.3" /><circle cx="9" cy="19.5" r="1.4" /><circle cx="17" cy="19.5" r="1.4" /></>,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  back: <path d="M15 4.5 7.5 12l7.5 7.5" />,
  fwd: <path d="M9 4.5 16.5 12 9 19.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  gear: <><path d="M10.3 3.2a1.8 1.8 0 0 1 3.4 0l.3.9a1.8 1.8 0 0 0 2.5 1l.8-.4a1.8 1.8 0 0 1 2.4 2.4l-.4.8a1.8 1.8 0 0 0 1 2.5l.9.3a1.8 1.8 0 0 1 0 3.4l-.9.3a1.8 1.8 0 0 0-1 2.5l.4.8a1.8 1.8 0 0 1-2.4 2.4l-.8-.4a1.8 1.8 0 0 0-2.5 1l-.3.9a1.8 1.8 0 0 1-3.4 0l-.3-.9a1.8 1.8 0 0 0-2.5-1l-.8.4a1.8 1.8 0 0 1-2.4-2.4l.4-.8a1.8 1.8 0 0 0-1-2.5l-.9-.3a1.8 1.8 0 0 1 0-3.4l.9-.3a1.8 1.8 0 0 0 1-2.5l-.4-.8a1.8 1.8 0 0 1 2.4-2.4l.8.4a1.8 1.8 0 0 0 2.5-1l.3-.9Z" /><circle cx="12" cy="12" r="3" /></>,
  dice: <><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="9" cy="9" r="1.1" fill="currentColor" /><circle cx="15" cy="15" r="1.1" fill="currentColor" /><circle cx="15" cy="9" r="1.1" fill="currentColor" /><circle cx="9" cy="15" r="1.1" fill="currentColor" /></>,
  trash: <><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" /></>,
  photo: <><rect x="3" y="5" width="18" height="14" rx="3" /><circle cx="9" cy="10" r="1.8" /><path d="m3.5 17 5-4.5 4 3.5 3-2.5 5 4" /></>,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  pencil: <path d="M4.5 19.5 5.3 15.6 15.8 5.1a2 2 0 0 1 2.9 0l.2.2a2 2 0 0 1 0 2.9L8.4 18.7 4.5 19.5ZM13.8 7.1l3.1 3.1" />,
  star: <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.6Z" />,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  // sections
  wallet: <><path d="M18.5 8V6.6a2 2 0 0 0-2-2H6.2a2.2 2.2 0 0 0 0 4.4H18a2.5 2.5 0 0 1 2.5 2.5V17a2.5 2.5 0 0 1-2.5 2.5H6.500A2.5 2.5 0 0 1 4 17V6.8" /><circle cx="16.3" cy="14.2" r="1.1" fill="currentColor" /></>,
  screen: <><rect x="3" y="4.5" width="18" height="12.5" rx="2.8" /><path d="M10.3 8.200v5.100l4.3-2.550zM8 20.300h8" /></>,
  pot: <><path d="M5 10.500h14V16a3.5 3.5 0 0 1-3.5 3.500h-7A3.5 3.5 0 0 1 5 16zM2.8 12.500H5M19 12.500h2.200M9.3 3.500c-1 1.2 1 2.2 0 3.800M14.3 3.500c-1 1.2 1 2.2 0 3.8" /></>,
  note: <><circle cx="7" cy="17.5" r="2.6" /><circle cx="17.2" cy="15.6" r="2.6" /><path d="M9.6 17.500V6.300l10.2-2v11.300M9.6 9.800l10.2-2" /></>,
  paw: <><path d="M12 12.300c2.7 0 5.2 2.6 5.2 5 0 1.8-1.4 2.5-2.9 2.1-.9-.2-1.5-.4-2.3-.4s-1.4.2-2.3.4c-1.5.4-2.9-.3-2.9-2.1 0-2.4 2.5-5 5.2-5z" /><ellipse cx="5" cy="11.3" rx="1.7" ry="2.1" /><ellipse cx="9.2" cy="6.5" rx="1.8" ry="2.3" /><ellipse cx="14.8" cy="6.5" rx="1.8" ry="2.3" /><ellipse cx="19" cy="11.3" rx="1.7" ry="2.1" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.200V12l3.3 2.1" /></>,
  list: <><rect x="5" y="4.8" width="14" height="15.7" rx="2.6" /><path d="M9.3 3.200h5.400v3.200H9.300zM8.8 11h6.400M8.8 15h4.2" /></>,
  pinheart: <><path d="M12 21c4.5-4.1 7-7.2 7-10.800a7 7 0 0 0-14 0C5 13.8 7.5 16.9 12 21z" /><path d="M12 13.300c-1.9-1.3-2.9-2.2-2.9-3.500a1.5 1.5 0 0 1 2.9-.6 1.5 1.5 0 0 1 2.9.6c0 1.3-1 2.2-2.9 3.500z" fill="currentColor" stroke="none" /></>,
  plane: <path d="M15.5 10h4.200a2 2 0 0 1 0 4h-4.200L11.6 20.500H8.700L10.6 14H6.800l-1.9 2.200H2.600L4 12 2.6 7.800h2.300L6.8 10h3.800L8.7 3.500h2.900z" />,
  drop: <><path d="M12 3.200c3.5 4.3 6 7.3 6 10.600a6 6 0 0 1-12 0c0-3.3 2.5-6.3 6-10.600z" /><path d="M9.2 14.300a2.9 2.9 0 0 0 2.3 2.7" /></>,
  gift: <><rect x="3.3" y="7.8" width="17.4" height="4" rx="1.3" /><path d="M5 11.800V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6.200M12 7.800V20M12 7.800C8.8 7.8 7.2 6.5 7.2 5c0-2 3.7-2 4.8 2.800zM12 7.800c3.2 0 4.8-1.3 4.8-2.8 0-2-3.7-2-4.8 2.800z" /></>,
  heart: <path d="M12 20c-5.2-3.7-8.3-6.6-8.3-10.400A4.5 4.5 0 0 1 12 7.300a4.5 4.5 0 0 1 8.3 2.300c0 3.8-3.1 6.7-8.3 10.400z" />,
  hearts: <><path d="M9.3 19c-4.2-2.9-6.6-5.3-6.6-8.300a3.6 3.6 0 0 1 6.6-1.9 3.6 3.6 0 0 1 6.6 1.900c0 3-2.4 5.4-6.6 8.300z" /><path d="M13.9 5.600a3.2 3.2 0 0 1 5.7-.2c1.7 2.8-.2 5.4-1.9 7.4" /></>,
  flame: <><path d="M12.3 3c.6 3.2 5.7 5.2 5.7 10.600A6 6 0 0 1 12 20.700a6 6 0 0 1-6-6.500c0-2.5 1.3-4 2.3-5.2.3 1.4.9 2.2 1.9 2.700C10 8.2 10.3 5.3 12.3 3z" /><path d="M12 20.700c-1.7 0-2.8-1.2-2.8-2.8 0-1.7 1.6-2.5 2.8-4 1.2 1.5 2.8 2.3 2.8 4 0 1.6-1.1 2.8-2.8 2.800z" /></>,
  people: <><circle cx="8.7" cy="8" r="3.3" /><path d="M2.8 19.500c0-3.4 2.5-5.7 5.9-5.700s5.9 2.3 5.9 5.700M15.3 5.200a3 3 0 0 1 0 5.800M17 14.200c2.5.6 4.2 2.5 4.2 5.3" /></>,
  person: <><circle cx="12" cy="8" r="3.7" /><path d="M4.8 20c0-3.9 3-6.5 7.2-6.500s7.2 2.6 7.2 6.5" /></>,
  // money
  fork: <path d="M6.5 3.500v5.200a2.5 2.5 0 0 0 5 0V3.500M9 3.500v17M17.5 13.500V20.500M17.5 13.500h-3V9.800c0-3 1-5.2 3-6.300z" />,
  house: <path d="M3.8 11.3 12 4.300l8.2 7M6 9.500V18a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9.500M9.8 20v-5h4.400v5" />,
  car: <><path d="M4 16.800v-4.300l2-5A2.3 2.3 0 0 1 8.1 6h7.800A2.3 2.3 0 0 1 18 7.500l2 5v4.300zM4.2 12h15.600M5.7 16.800v2.200M18.3 16.800v2.2" /><circle cx="7.7" cy="14.4" r=".9" fill="currentColor" /><circle cx="16.3" cy="14.4" r=".9" fill="currentColor" /></>,
  ticket: <path d="M3.5 8.500A1.7 1.7 0 0 1 5.2 6.800h13.600a1.7 1.7 0 0 1 1.7 1.700v1.600a2 2 0 0 0 0 3.800v1.600a1.7 1.7 0 0 1-1.7 1.700H5.200a1.7 1.7 0 0 1-1.7-1.700v-1.600a2 2 0 0 0 0-3.800zM14.3 7v1.500M14.3 11.200v1.600M14.3 15.500V17" />,
  health: <><rect x="3.8" y="3.8" width="16.4" height="16.4" rx="5" /><path d="M12 8v8M8 12h8" /></>,
  repeat: <path d="M4.5 11.200a7.6 7.6 0 0 1 13.3-4.100L20 9.300M20 4.600v4.700h-4.700M19.5 12.800a7.6 7.6 0 0 1-13.3 4.100L4 14.700M4 19.400v-4.700h4.7" />,
  briefcase: <><rect x="3.3" y="7.5" width="17.4" height="12" rx="2.6" /><path d="M9 7.500V6.200a1.9 1.9 0 0 1 1.9-1.900h2.200A1.9 1.9 0 0 1 15 6.200v1.300M3.5 12.300c5.4 2.5 11.6 2.5 17 0M12 13.200v1.5" /></>,
  coin: <><circle cx="12" cy="12" r="8.5" /><path d="M14.7 9.400c-.5-.9-1.5-1.4-2.7-1.4-1.5 0-2.6.7-2.6 1.9 0 2.8 5.4 1.3 5.4 4.2 0 1.2-1.2 2-2.8 2-1.3 0-2.4-.5-2.9-1.500M12 6.300V8M12 16v1.7" /></>,
  cash: <><rect x="2.8" y="6.5" width="18.4" height="11" rx="2.3" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>,
  piggy: <><path d="M4.5 12.600c0-3.3 3.2-5.6 7.2-5.6 1.1 0 2.1.2 3 .5l2.6-2v3.300c.9.7 1.6 1.6 1.9 2.500H21v4h-1.900c-.5.9-1.2 1.7-2.1 2.300v1.900h-3v-1c-1.4.3-3 .3-4.4 0v1h-3v-2.300c-1.3-1.1-2.1-2.7-2.1-4.600z" /><path d="M9.3 10c1.3-.4 2.7-.4 3.9 0" /><circle cx="15.7" cy="11.7" r=".9" fill="currentColor" /></>,
  scales: <path d="M12 4v16M8 20h8M5.5 7h13M5.5 7 2.9 13a2.9 2.9 0 0 0 5.2 0zM18.5 7l-2.6 6a2.9 2.9 0 0 0 5.2 0z" />,
  // shelves of a shop
  apple: <path d="M12 8c-1.5-1.1-3.2-1.2-4.6-.3C5.6 8.9 5 11.2 5.6 14c.7 3.3 2.5 6 4.3 6 .9 0 1.3-.5 2.1-.5s1.2.5 2.1.5c1.8 0 3.6-2.7 4.3-6 .6-2.8 0-5.1-1.8-6.3-1.4-.9-3.1-.8-4.6.3zM12 8c0-2 .9-3.7 2.9-4.5" />,
  cheese: <><path d="M3.3 13.3 14.5 5.200c3.5.3 6.2 3.8 6.2 8.100zM3.3 13.300v4.400a1.5 1.5 0 0 0 1.5 1.500h14.400a1.5 1.5 0 0 0 1.5-1.500v-4.4" /><circle cx="9.2" cy="16.3" r=".9" fill="currentColor" /><circle cx="14.8" cy="10" r="1.3" /></>,
  meat: <path d="M9 14.900c-1.7-2-.9-5.9 1.9-8.6 2.9-2.7 6.6-3.2 8.4-1.300s1.2 5.7-1.5 8.500c-2.7 2.7-6.4 3.5-8.4 1.800M9.2 15 6.9 17.300a1.8 1.8 0 1 0-2.5 1.5 1.8 1.8 0 1 0 3.3.8l1.9-3.5" />,
  bread: <path d="M6.3 11A3.5 3.5 0 0 1 7.4 4.300h9.200A3.5 3.5 0 0 1 17.7 11v7a1.8 1.8 0 0 1-1.8 1.800H8.100A1.8 1.8 0 0 1 6.3 18zM10 8.300v2.500M14 8.300v2.5" />,
  snow: <path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.7 4.6 12 6.900l2.3-2.300M9.7 19.400l2.3-2.3 2.3 2.300M4 11l3-1-.7-3.100M20 13l-3 1 .7 3.100M20 11l-3-1 .7-3.100M4 13l3 1-.7 3.1" />,
  cup: <path d="M5.8 8.500h12.400l-1.4 10.200a2 2 0 0 1-2 1.800H9.200a2 2 0 0 1-2-1.800zM12 8.500l1.3-5H16M6.5 13h11" />,
  jar: <path d="M7.3 3.500h9.400v3.300H7.300zM8 6.800c-1.7.9-2.6 2.3-2.6 3.900V18A2.5 2.5 0 0 0 7.9 20.500h8.200a2.5 2.5 0 0 0 2.5-2.500v-7.300c0-1.6-.9-3-2.6-3.900M5.5 11.700h13M5.5 16h13" />,
  spray: <path d="M9 10.500h4.500V18a2.5 2.5 0 0 1-2.5 2.500H7.500A2 2 0 0 1 5.5 18.500V14c0-1.9 1.3-3.5 3.5-3.500zM9 10.500V7.500M13.5 10.500V7.500M6.5 7.500h7V3.500h-4a3 3 0 0 0-3 3zM17 4h.01M17 7h.01M20 2.800h.01M20 5.500h.01M20 8.200h.01" />,
  bag: <path d="M5.5 8.500h13l1 10a1.9 1.9 0 0 1-1.9 2H6.400a1.9 1.9 0 0 1-1.9-2zM8.5 11.300V7.200a3.5 3.5 0 0 1 7 0v4.1" />,
  basket: <path d="M3.5 10h17l-1.7 8.200a2 2 0 0 1-2 1.600H7.200a2 2 0 0 1-2-1.600zM7.5 10 11 4.300M16.5 10 13 4.300M9.5 13.500v3M14.5 13.500v3M12 13.500v3" />,
  // the rest of the app
  bell: <path d="M5.5 17h13c-1.2-1.3-1.7-2.8-1.7-5.500a4.8 4.8 0 0 0-9.6 0c0 2.7-.5 4.2-1.7 5.500zM10 20h4M12 6.700V4.5" />,
  palette: <><path d="M12 3.500a8.5 8.5 0 0 0 0 17c1.5 0 2-.9 1.7-2-.4-1.5.4-2.7 2-2.700h1.600c2 0 3.2-1.4 3.2-3.5 0-4.9-3.8-8.8-8.5-8.800z" /><circle cx="8" cy="11.5" r="1.1" fill="currentColor" /><circle cx="11" cy="7.7" r="1.1" fill="currentColor" /><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor" /></>,
  compass: <><circle cx="12" cy="12" r="8.5" /><path d="m15.3 8.7-2 4.6-4.6 2 2-4.600z" /></>,
  chat: <path d="M12 4.500c-5 0-8.7 3.1-8.7 7.2 0 2.3 1.2 4.3 3 5.600L5.8 20.500l3.9-1.800c.7.1 1.5.2 2.3.2 5 0 8.7-3.1 8.7-7.200S17 4.5 12 4.500z" />,
  letter: <><rect x="3.3" y="5.5" width="17.4" height="13" rx="2.6" /><path d="m4.5 7.5 7.5 5.8 7.5-5.8" /></>,
  trophy: <path d="M7.5 4h9v6.500a4.5 4.5 0 0 1-9 0zM7.5 5.700H4.300c0 3.2 1.2 5 3.4 5.500M16.5 5.700h3.200c0 3.2-1.2 5-3.4 5.500M12 15v3.200M8.3 20.200h7.400M9.5 20.200c0-1.3.9-2 2.5-2s2.5.7 2.5 2" />,
  medal: <><circle cx="12" cy="15" r="5.3" /><path d="M9 10.5 5.8 3.700h4.100L12 8l2.1-4.300h4.100L15 10.500M12 12.900v4.2" /></>,
  spark: <path d="M10.5 5.500c.7 4.3 1.9 5.5 6.2 6.2-4.3.7-5.5 1.9-6.2 6.2-.7-4.3-1.9-5.5-6.2-6.2 4.3-.7 5.5-1.9 6.2-6.200zM18 3.500c.3 1.9.9 2.4 2.7 2.7-1.8.3-2.4.8-2.7 2.7-.3-1.9-.9-2.4-2.7-2.7 1.8-.3 2.4-.8 2.7-2.700z" />,
  bolt: <path d="M13 3.5 5.5 13.500h5.300L10.5 20.5 18.5 10h-5.800z" />,
  puzzle: <path d="M9.3 6.200a2.2 2.2 0 1 1 4.4 0c0 .4-.1.8-.3 1.100h3.300a1.3 1.3 0 0 1 1.3 1.300v3a2.2 2.2 0 1 1 0 4.100v2.500a1.3 1.3 0 0 1-1.3 1.300H6a1.3 1.3 0 0 1-1.3-1.300V8.600A1.3 1.3 0 0 1 6 7.300h3.600c-.2-.3-.3-.7-.3-1.100z" />,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.8 12h16.400M12 3.500c2.5 2.5 3.7 5.3 3.7 8.500s-1.2 6-3.7 8.500c-2.5-2.5-3.7-5.3-3.7-8.500S9.5 6 12 3.500z" /></>,
  disk: <path d="M5.8 4h9.900L20 8.300v9.900a1.8 1.8 0 0 1-1.8 1.800H5.800A1.8 1.8 0 0 1 4 18.200V5.800A1.8 1.8 0 0 1 5.8 4zM8 4v4.500h6.500V4M7.5 20v-6h9v6" />,
  cap: <path d="M2.5 9.5 12 5l9.5 4.500L12 14zM6.3 11.500v4.300c1.5 1.6 3.5 2.4 5.7 2.400s4.2-.8 5.7-2.400v-4.300M21.5 9.500V15" />,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.600c.2-1.4 1.2-2.2 2.5-2.2 1.4 0 2.5.9 2.5 2.2 0 1.8-2.5 2-2.5 3.9" /><circle cx="12.1" cy="16.4" r=".8" fill="currentColor" /></>,
  lock: <><rect x="5" y="10.5" width="14" height="9.5" rx="2.6" /><path d="M8 10.500V7.800a4 4 0 0 1 8 0v2.700M12 14v2.5" /></>,
  key: <><circle cx="8" cy="15.5" r="4" /><path d="m11 12.7 8-8M16 7.800l2.7 2.700M13.5 10.200l1.7 1.7" /></>,
  bulb: <path d="M9 16.500c0-1.7-2.7-2.9-2.7-6.500a5.7 5.7 0 0 1 11.4 0c0 3.6-2.7 4.8-2.7 6.500zM9.5 20h5M12 16.500v-4" />,
  broom: <path d="M19.5 4 13 10.700M9.3 9.500l5.3 5.300c-1 3-3.7 5-8 5.200H4c.2-5.3 2.2-9.3 5.3-10.500zM7.5 19.800c.3-1.5.9-2.8 1.9-3.8" />,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.7" /><circle cx="12" cy="12" r="1.2" fill="currentColor" /></>,
  camera: <><path d="M4.8 7.500h2.700L9 5h6l1.5 2.500h2.700A1.8 1.8 0 0 1 21 9.300v8a1.8 1.8 0 0 1-1.8 1.800H4.800A1.8 1.8 0 0 1 3 17.300v-8a1.8 1.8 0 0 1 1.8-1.800z" /><circle cx="12" cy="13" r="3.5" /></>,
  book: <path d="M12 6.500C10.3 5.2 8 4.7 4.5 4.700A1 1 0 0 0 3.5 5.700v11.800a1 1 0 0 0 1 1c3.5 0 5.8.5 7.5 1.8 1.7-1.3 4-1.8 7.5-1.800a1 1 0 0 0 1-1V5.700a1 1 0 0 0-1-1c-3.5 0-5.8.5-7.5 1.800zM12 6.500v13.8" />,
  carrot: <path d="M14.2 7.500c2.3 1.2 3 3.2 1.8 5.2-1.7 2.8-6 6-11.2 7.5 1.5-5.2 4.7-9.5 7.5-11.2.6-.4 1.2-.6 1.9-.5zM14.5 8.500l5-5M15.5 8.300c.3-2 1.3-3.5 3-4.500M15.9 8.700c2-.3 3.5-1.3 4.5-3M9.5 13l1.8 1.8" />,
  map: <path d="M9 5 3.5 7v12.500L9 17.500l6 2 5.5-2V5L15 7zM9 5v12.500M15 7v12.5" />,
  pin: <><path d="M12 21c4.5-4.1 7-7.2 7-10.800a7 7 0 0 0-14 0C5 13.8 7.5 16.9 12 21z" /><circle cx="12" cy="10.2" r="2.5" /></>,
  suitcase: <><rect x="4" y="7.5" width="16" height="12" rx="2.6" /><path d="M9 7.500V5.800A1.8 1.8 0 0 1 10.8 4h2.400A1.8 1.8 0 0 1 15 5.800v1.700M8.5 7.500v12M15.5 7.500v12" /></>,
  bed: <path d="M3.5 18.500V6M3.5 15.500h17v3M20.5 15.500v-2a3 3 0 0 0-3-3H10v5M6.7 12.500h.01" />,
  theatre: <><path d="M4 5.500c2.5 1.1 5.5 1.1 8 0v6.200c0 3-1.7 5-4 5.8-2.3-.8-4-2.8-4-5.800zM6.5 9.500h.01M9.5 9.500h.01M6.5 13c1 .8 2 .8 3 0" /><path d="M14.5 9c1.8.5 3.8.4 5.5-.4v5.600c0 3-1.7 5-4 5.8-1.1-.4-2-1-2.7-1.800M17 13h.01M15 17c1-.8 2-.8 3 0" /></>,
  export: <path d="M12 15V4.500M7.8 8.5 12 4.300l4.2 4.200M5 13.500V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4.5" />,
  import: <path d="M12 4.500V15M7.8 11l4.2 4.2 4.2-4.200M5 13.500V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4.5" />,
  tag: <><path d="M4 5.500v5.700c0 .5.2 1 .6 1.400l7 7a2 2 0 0 0 2.8 0l5.2-5.200a2 2 0 0 0 0-2.800l-7-7a2 2 0 0 0-1.4-.6H5.500A1.5 1.5 0 0 0 4 5.500z" /><circle cx="8.3" cy="8.3" r="1.2" fill="currentColor" /></>,
  eye: <><path d="M2.8 12C5 8.2 8.2 6.3 12 6.300s7 1.9 9.2 5.700c-2.2 3.8-5.4 5.7-9.2 5.700S5 15.8 2.8 12z" /><circle cx="12" cy="12" r="2.7" /></>,
  moon: <path d="M19.5 14.300A8 8 0 0 1 9.7 4.500a8 8 0 1 0 9.8 9.800z" />,
  half: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.500a8.5 8.5 0 0 1 0 17z" fill="currentColor" /></>,
  monitor: <><rect x="3" y="4.5" width="18" height="12" rx="2.4" /><path d="M9 20h6M12 16.500V20" /></>,
  phone: <><rect x="6.5" y="3" width="11" height="18" rx="2.8" /><path d="M10.8 18h2.4" /></>,
  buzz: <><rect x="8" y="4" width="8" height="16" rx="2.2" /><path d="M4.8 8v8M2.3 10v4M19.2 8v8M21.7 10v4" /></>,
  letters: <path d="M3.5 18 8.3 6l4.8 12M5.2 14h6.200M20.5 18v-7.500M20.5 14.200c0 2.2-1.3 3.8-3 3.800s-2.8-1.6-2.8-3.7 1.1-3.8 2.8-3.8 3 1.6 3 3.700z" />,
  window: <><rect x="4" y="4" width="16" height="16" rx="3.2" /><path d="M12 4v16M4 12h16" /></>,
  slow: <path d="M4 15.500c0-4.5 3-7.5 7-7.500s6.5 3 6.5 7.500zM17.5 13.500c.5-2.5 1.2-4 2.3-4 1 0 1.5.8 1.5 1.8 0 2.2-1.7 4.2-3.8 4.200M6.5 15.500V18M14.5 15.500V18M9 8.300l2 3.5 2.7-3" />,
  folders: <path d="M3.5 17.500V7.300a1.8 1.8 0 0 1 1.8-1.800h4l2 2.300h7.400a1.8 1.8 0 0 1 1.8 1.800v7.900a1.8 1.8 0 0 1-1.8 1.800H5.300a1.8 1.8 0 0 1-1.8-1.800zM3.5 11.500h17" />,
  tools: <path d="M14.5 6.500a4 4 0 0 1 5-1l-2.6 2.6 1.8 1.800L21 7.500a4 4 0 0 1-5.5 4.800L8 19.800a2 2 0 0 1-3-3l7.5-7.500a4 4 0 0 1 2-2.800z" />,
  hourglass: <path d="M6.5 3.500h11M6.5 20.500h11M7.8 3.500c0 4.5 4.2 5.5 4.2 8.500s-4.2 4-4.2 8.500M16.2 3.500c0 4.5-4.2 5.5-4.2 8.500s4.2 4 4.2 8.5" />,
  stopwatch: <><circle cx="12" cy="13.2" r="7.3" /><path d="M12 9.300v3.900l2.3 1.500M9.8 3h4.400M12 3v2.9" /></>,
  history: <path d="M4 12a8 8 0 1 0 2.5-5.800L4 8.500M4 4v4.500h4.500M12 7.800V12l3 1.8" />,
  hat: <path d="M7 14.500c-2.3 0-4-1.6-4-3.7 0-2.1 1.7-3.7 3.9-3.700C7.8 5 9.7 3.8 12 3.800s4.2 1.2 5.1 3.300c2.2 0 3.9 1.6 3.9 3.700s-1.7 3.7-4 3.700v5.700H7zM7 17h10" />,
  wave: <path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0" />,
  smile: <><circle cx="12" cy="12" r="8.5" /><path d="M8.3 13.800c1 1.5 2.2 2.2 3.7 2.200s2.7-.7 3.7-2.200M9 9.500h.01M15 9.500h.01" /></>,
  cake: <path d="M4.5 12.500A2 2 0 0 1 6.5 10.500h11a2 2 0 0 1 2 2V19.500h-15zM4.5 15.300c1.3 1.2 2.5 1.2 3.8 0 1.2 1.2 2.5 1.2 3.7 0 1.2 1.2 2.5 1.2 3.7 0 1.3 1.2 2.5 1.2 3.8 0M12 10.500V7.500M12 4.500v.01" />,
  bug: <path d="M8 10a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM8 12.500h8M4 9l4 1.800M4 17.500l4-1.700M20 9l-4 1.800M20 17.500l-4-1.700M9.5 6.5 8 4M14.5 6.5 16 4" />,
  gone: <><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></>,
  ruler: <path d="m3.5 15.5 12-12 5 5-12 12zM7.5 11.500l2 2M10.5 8.500l1.5 1.500M13.3 5.700l2 2" />,
  mic: <path d="M9 6.500a3 3 0 0 1 6 0V12a3 3 0 0 1-6 0zM5.5 11.500c0 3.7 2.7 6.3 6.5 6.300s6.5-2.6 6.5-6.300M12 17.800v2.7" />,
  cards: <><rect x="8.5" y="3.5" width="11" height="15" rx="2.3" /><path d="M5.5 7.500v10.700a2.3 2.3 0 0 0 2.3 2.300h7.700M14 8.200c-1 1.3-2 2-2 3a1.2 1.2 0 0 0 2 .8 1.2 1.2 0 0 0 2-.8c0-1-1-1.7-2-3z" /></>,
  receipt: <path d="M5.5 3.5 7.7 5l2.1-1.500L12 5l2.2-1.500L16.3 5l2.2-1.500v17L16.3 19l-2.1 1.500L12 19l-2.2 1.500L7.7 19l-2.2 1.500zM9 9.500h6M9 13.500h6" />,
  exchange: <path d="M4 8.500h14.500M15 5l3.5 3.500L15 12M20 15.500H5.500M9 12l-3.5 3.500L9 19" />,
  ring: <><circle cx="12" cy="14.5" r="5.8" /><path d="m9.5 9.2-1.7-3 1.9-2.400h4.600l1.9 2.4-1.7 3" /></>,
  leaf: <path d="M5 19c0-9 5-14 15-14 0 10-5 15-12.5 14M5 19c1.5-4.5 4.5-7.5 9-9" />,
  web: <path d="M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M12 7.5 8.1 9.700v4.600l3.9 2.2 3.9-2.200V9.700zM12 3.500c-2.3 2-4.7 3.4-7.4 4.2.7 2.9.7 5.7 0 8.6 2.7.8 5.1 2.2 7.4 4.2 2.3-2 4.7-3.4 7.4-4.2-.7-2.9-.7-5.7 0-8.600C16.7 6.9 14.3 5.5 12 3.500z" />,
  hands: <path d="M8 13.5 4.8 10.300a1.4 1.4 0 0 1 2-2l3.7 3.700M10.5 12 7.3 7a1.4 1.4 0 0 1 2.4-1.500l3.3 5.200M13 10.700l-1.7-4.200a1.4 1.4 0 0 1 2.6-1l2.3 6.3 1.3-2.200a1.5 1.5 0 0 1 2.7 1.200l-1.8 5.200A6.5 6.5 0 0 1 7.7 18.500L5 15.800a1.4 1.4 0 0 1 2-2" />,
  umbrella: <path d="M12 4.500c-5 0-8.5 3.5-8.5 7.7 1.7-1.5 3.3-1.5 4.6 0 1.3-1.5 2.6-1.5 3.9 0 1.3-1.5 2.6-1.5 3.9 0 1.3-1.5 2.9-1.5 4.6 0 0-4.2-3.5-7.7-8.5-7.700zM12 3v1.500M12 12.200v6.300a2 2 0 0 1-4 0" />,
  hidden: <path d="M4 4l16 16M9.5 6.700c.8-.2 1.6-.4 2.5-.4 3.8 0 7 1.9 9.2 5.7-.8 1.4-1.7 2.5-2.7 3.400M15 17.200c-1 .3-2 .5-3 .5-3.8 0-7-1.9-9.2-5.700a12 12 0 0 1 3.8-4.100M10 10a2.8 2.8 0 0 0 4 4" />,
  rocket: <><path d="M9 14.800c-.6-5 2.2-9.6 9.8-11.3.7 7.6-3.6 11-9 11.900zM9.2 11H5.500l-2 3.2 4 .600M13 15.500v3.300l-3.2 2-.8-3.8" /><circle cx="14.3" cy="9" r="1.5" /><path d="M6.5 17c-1.5.5-2.3 1.8-2.5 3.5 1.7-.2 3-1 3.5-2.5" /></>,
  touch: <path d="M9 13V5.500a1.6 1.6 0 0 1 3.2 0V11l4.9 1.100a2.3 2.3 0 0 1 1.8 2.500l-.4 3.300A3 3 0 0 1 15.5 20.500H12.300a3 3 0 0 1-2.5-1.300L6 13.800a1.5 1.5 0 0 1 2.4-1.700zM6.5 8A4.3 4.3 0 1 1 14.7 7" />,
  shirt: <path d="M9 4 4 6.5 2.8 11l3.4 1V19A1.5 1.5 0 0 0 7.7 20.500h8.600a1.5 1.5 0 0 0 1.5-1.500v-7l3.4-1L20 6.5 15 4c-.5 1.5-1.6 2.3-3 2.300S9.5 5.5 9 4z" />,
  box: <rect x="4" y="4" width="16" height="16" rx="4.5" />,
  fox: <><path d="M4 4.5 8.5 7.500a9.5 9.5 0 0 1 7 0L20 4.500c.6 3 .4 5.7-.7 8.200L12 20.5 4.7 12.700C3.6 10.2 3.4 7.5 4 4.500z" /><path d="M9 12h.01M15 12h.01M11 17.500l1 1 1-1" /></>,
  stamp: <><rect x="4.5" y="3.5" width="15" height="17" rx="2.5" /><circle cx="12" cy="10" r="3.5" /><path d="M8.5 17h7M8.5 10h7" /></>,
  thread: <path d="M7 4.500h.01M7 12h.01M7 19.500h.01M7 7v2.500M7 14.500V17M11 4.500h8M11 12h8M11 19.500h5" />,
  run: <path d="M13.5 5a1.6 1.6 0 1 0 3.2 0 1.6 1.6 0 0 0-3.2 0M7 11l3.3-2.7 3.7.7-2.5 5 3 2.500V21M11.5 14 9.5 17.500H5M14 9l2 3h3.5" />,
}

export function Icon({ name, style, className }: { name: string; style?: CSSProperties; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'back' || name === 'fwd' ? 2.6 : 1.9}
      strokeLinecap="round" strokeLinejoin="round" style={style} className={className} aria-hidden>
      {PATHS[name]}
    </svg>
  )
}

/** The pictogram that stands for an emoji of the interface. */
export const PIC_OF: Record<string, string> = { "🌈": "rainbow", "⚠": "warn", "↩": "repeat", "🚀": "rocket", "👆": "touch", "🎩": "shirt", "👕": "shirt", "⬜": "box", "🦊": "fox", "🛂": "stamp", "🧵": "thread", "📃": "list", "✔": "check", "☝": "target", "☀": "today", "🌅": "today", "🛒": "cart", "✅": "tasks", "☑": "tasks", "📅": "calendar", "🗓": "calendar", "📆": "calendar", "💰": "wallet", "🍿": "screen", "🎬": "screen", "📺": "screen", "🍳": "pot", "🍲": "pot", "🎧": "note", "🎵": "note", "🎶": "note", "🐾": "paw", "🕓": "clock", "⏰": "clock", "🕰": "history", "⏳": "hourglass", "📋": "list", "🧾": "list", "📝": "pencil", "✍": "pencil", "✏": "pencil", "💕": "pinheart", "✈": "plane", "🛫": "plane", "🩸": "drop", "🌸": "drop", "🎁": "gift", "💗": "heart", "❤": "heart", "💙": "heart", "🫶": "heart", "💞": "hearts", "🔥": "flame", "👥": "people", "👫": "people", "👤": "person", "🍽": "fork", "🏠": "house", "🏡": "house", "🚗": "car", "🚙": "car", "🎫": "ticket", "🎟": "ticket", "🩺": "health", "💊": "health", "🔁": "repeat", "🔄": "repeat", "💼": "briefcase", "🪙": "coin", "💶": "coin", "💸": "cash", "🐷": "piggy", "⚖": "scales", "🍎": "apple", "🥦": "apple", "🧀": "cheese", "🥩": "meat", "🍞": "bread", "🧊": "snow", "❄": "snow", "🥤": "cup", "🥫": "jar", "🧻": "spray", "🧼": "spray", "🧹": "spray", "🛍": "bag", "🧺": "basket", "🔔": "bell", "🎨": "palette", "🧭": "compass", "💬": "chat", "💭": "chat", "💌": "letter", "✉": "letter", "📧": "letter", "🏆": "trophy", "🥇": "medal", "🏅": "medal", "✨": "spark", "🪄": "spark", "⚡": "bolt", "🧩": "puzzle", "🌐": "globe", "🌍": "globe", "💾": "disk", "🎓": "cap", "❓": "help", "🔒": "lock", "🔑": "key", "💡": "bulb", "🎯": "target", "📷": "camera", "📸": "camera", "🖼": "photo", "📖": "book", "📚": "book", "🥕": "carrot", "🗺": "map", "📍": "pin", "📌": "pin", "🧳": "suitcase", "🎒": "suitcase", "🏨": "bed", "🛏": "bed", "🎭": "theatre", "📤": "export", "⬆": "export", "⬇": "import", "📥": "import", "🏷": "tag", "👁": "eye", "👀": "eye", "🌙": "moon", "🌗": "half", "🖥": "monitor", "📱": "phone", "📲": "phone", "📳": "buzz", "🔤": "letters", "🪟": "window", "🪞": "window", "🐢": "slow", "🗂": "folders", "🛠": "tools", "🔧": "tools", "⏱": "stopwatch", "👩‍🍳": "hat", "🧑‍🍳": "hat", "🙂": "smile", "🎂": "cake", "🐞": "bug", "⛔": "gone", "🔕": "gone", "🚫": "gone", "📐": "ruler", "🎙": "mic", "🃏": "cards", "💱": "exchange", "💍": "ring", "🌿": "leaf", "🪴": "leaf", "🕸": "web", "🙌": "hands", "🤝": "hands", "👋": "hands", "🏖": "umbrella", "🙈": "hidden", "🤫": "hidden", "🏃": "run", "🗑": "trash", "🔗": "link", "🔎": "search", "🔍": "search", "⭐": "star", "⚙": "gear", "🎲": "dice"}
export const picOf = (emoji: string): string | undefined => PIC_OF[emoji.replace(/\ufe0f/g, '')]

export const lineIcons = (s: Pick<State, 'design'> = getState()) => (s.design.icons ?? 'line') === 'line'
const useLine = () => useSyncExternalStore(subscribe, () => lineIcons())

/** An emoji of the interface: drawn, when we have it and pictograms are on. */
export function G({ e }: { e: string }) {
  const p = useLine() ? picOf(e) : undefined
  return p ? <Icon name={p} className="pic" /> : <>{e}</>
}
const LEAD = /^(\p{Extended_Pictographic}\ufe0f?(?:\u200d\p{Extended_Pictographic}\ufe0f?)*)(\s+|$)/u
/** «🐷 Goals» with the first emoji drawn. */
export function lead(x: ReactNode): ReactNode {
  const m = typeof x === 'string' ? x.match(LEAD) : null
  return m && picOf(m[1]) ? <><G e={m[1]} />{m[2] ? ' ' : ''}{(x as string).slice(m[0].length)}</> : x
}

const MOD_PIC: Record<ModuleId, string> = {
  today: 'today', groceries: 'cart', tasks: 'tasks', calendar: 'calendar', budget: 'wallet', watch: 'screen', recipes: 'pot', pet: 'paw',
  travel: 'plane', dates: 'pinheart', inbox: 'clock', lists: 'list', couple: 'hearts', cycle: 'drop', music: 'note', wishlist: 'gift', us: 'flame',
}
/** The sign of a section: drawn, or its emoji. An emoji people picked for it themselves stays theirs. */
export function ModIcon({ id }: { id: ModuleId }) {
  const line = useLine()
  const s = getState()
  const own = s.modules[id]?.emoji
  return line && (!own || own === DEFAULT_EMOJI[id]) ? <Icon name={MOD_PIC[id]} className="pic" /> : <>{moduleLabel(s, id).emoji}</>
}

const CAT_PIC: Record<'grocery' | 'budget', Record<string, string>> = {
  grocery: { produce: 'apple', dairy: 'cheese', meat: 'meat', bakery: 'bread', frozen: 'snow', drinks: 'cup', pantry: 'jar', household: 'spray', pet: 'paw', other: 'bag' },
  budget: { groceries: 'cart', eating: 'fork', home: 'house', transport: 'car', fun: 'ticket', pet: 'paw', health: 'health', travel: 'plane', gifts: 'gift', subscriptions: 'repeat', salary: 'briefcase', other: 'coin' },
}
/** The sign of a category; categories of our own keep the emoji picked for them. */
export function CatIcon({ kind, id }: { kind: 'grocery' | 'budget'; id: string }) {
  const line = useLine()
  const s = getState()
  const c = (kind === 'grocery' ? s.groceryCats : s.budgetCats).find((x) => x.id === id)
  const p = CAT_PIC[kind][id]
  return line && p && (!c || c.emoji === CAT_EMOJI[kind][id]) ? <Icon name={p} className={'pic' + (kind === 'budget' ? ' tinted' : '')} style={kind === 'budget' ? { '--c': budgetColor(s, id) } as CSSProperties : undefined} /> : <>{c?.emoji ?? '🛍️'}</>
}
const CAT_EMOJI = { grocery: GROCERY_EMOJI, budget: BUDGET_EMOJI }
