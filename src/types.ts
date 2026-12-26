import type { IconId } from './lib/iconlist'
import type { WidgetCfg } from '../supabase/functions/api/widget'
export type UserId = 'a' | 'j'
export type Who = UserId | 'both'
export type Lang = 'ru' | 'en' | 'pl' | 'es' | 'it'
export type Country = 'PL' | 'ES'
export type Theme = 'auto' | 'light' | 'dark'

export type ModuleId =
  | 'today' | 'groceries' | 'tasks' | 'calendar' | 'budget' | 'watch' | 'recipes' | 'music'
  | 'pet' | 'travel' | 'dates' | 'inbox' | 'cycle' | 'wishlist' | 'us' | 'couple' | 'lists'

/** Fields every record carries: author plus the two visibility rules (surprise, private). */
export interface Base {
  id: string
  createdBy: UserId
  createdAt: string
  /** Hidden from this user until revealed (by date or by hand). */
  surpriseFor?: UserId
  revealAt?: string
  /** Only this user can see it. */
  privateTo?: UserId
  /** A starter example for a new couple («example · can be deleted»): no points, no pushes. */
  example?: boolean
  /** Picked by hand; otherwise guessed from the title ('' = none). */
  emoji?: string
}

export interface Grocery extends Base {
  title: string; category: string; done: boolean; doneAt?: string
}

/** What is in the kitchen, kept apart from the shopping list. `out` = a purchase that is used up: the day it was bought. */
export interface StockItem extends Base { title: string; category: string; out?: string }

export type Repeat = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly'
export interface Task extends Base {
  title: string; notes?: string; due?: string; time?: string
  assignee: Who; done: boolean; doneAt?: string; repeat: Repeat
  /** Every N days / weeks / months / years (default 1); weekly on chosen weekdays (0 = Sunday); monthly on this day (no such day → the month's last). */
  every?: number; weekdays?: number[]; monthDay?: number
  /** Also remind this many days before the date (at 9:00). */
  remindBefore?: number
  /** Where at home: kitchen, bathroom… */
  room?: string
  /** How urgent, as in Apple Reminders: ! low, !! medium, !!! high. */
  priority?: 1 | 2 | 3
}

export interface CalEvent extends Base {
  title: string; date: string; endDate?: string; time?: string; endTime?: string
  who: Who; notes?: string; repeat: Repeat
  /** Set on events mirrored from Google: which calendar, its color, and whether we may edit it. */
  source?: 'google'; calendar?: string; color?: string; readonly?: boolean; busy?: boolean
  /** Made for a blind date (its own pushes tell the partner). */
  blindId?: string
}

/** What someone is up to right now ("Working", "Driving"); `together` statuses apply to both. */
export interface Status extends Base {
  text: string; emoji?: string; together?: boolean; at: string
  /** The preset it came from ("drive"); `auto` = set by a phone automation, not by hand. */
  preset?: string; auto?: boolean
}
export interface StatusPreset { id: string; emoji: string; label: string; together?: boolean }

export interface Expense extends Base {
  title: string; amount: number; currency: string; category: string
  /** 'both' = paid together (each covers their share), so it doesn't change who owes whom. */
  paidBy: Who; shared: boolean; date: string; settlement?: boolean
  /** Money coming in (salary etc.) rather than spent. */
  income?: boolean
  /** Generated from a recurring payment. */
  recurringId?: string
}

/** A monthly payment (rent, subscriptions) that adds itself to the budget on its day. */
export interface Recurring extends Base {
  title: string; amount: number; category: string; paidBy: Who; shared: boolean; day: number; active: boolean
  /** The last month (YYYY-MM) written into the expenses: an entry deleted by hand does not come back. */
  booked?: string
}

/** Savings goal ("piggy bank"). */
export interface Goal extends Base {
  title: string; emoji: string; target: number; saved: number; deadline?: string
  /** Every top-up (+) and spend (−) with who and a note; `saved` stays their running total. */
  entries?: GoalEntry[]
}
export interface GoalEntry { id: string; date: string; by: UserId; amount: number; note?: string }

export type WatchStatus = 'want' | 'watching' | 'done'
export interface WatchLink { service: string; url: string; label?: string }
export interface WatchItem extends Base {
  title: string; kind: 'movie' | 'series' | 'other'; status: WatchStatus
  rating?: Partial<Record<UserId, number>>; url?: string; notes?: string
  links?: WatchLink[]; poster?: string; year?: string
  /** Series: where we stopped. */
  season?: number; episode?: number
  /** Who chose it for tonight (moved it to «watching»), so the choice can take turns. */
  pickedBy?: UserId; pickedAt?: string
}

export interface Track extends Base {
  title: string; artist: string; artwork?: string; preview?: string; url?: string
  album?: string; note?: string; likes: UserId[]
  /** Where the link points (Spotify / YouTube) and its embeddable player. */
  service?: 'spotify' | 'youtube' | 'apple'; embed?: string
  /** Sent to the partner with a moment to listen to it («this evening», «on the way home»). */
  moment?: TrackMoment; sentAt?: string; sentBy?: UserId
  /** An answer to the partner's song. */
  replyTo?: string
}
export type TrackMoment = 'now' | 'morning' | 'road' | 'evening' | 'think'

export interface Recipe extends Base {
  title: string; url?: string; tags: string[]; ingredients: string[]; someday: boolean
  cooked: number; notes?: string
  image?: string; steps?: string[]; minutes?: number; servings?: string
  favorite?: boolean
  meal?: 'breakfast' | 'lunch' | 'dinner' | 'dessert' | 'snack'
  difficulty?: 1 | 2 | 3
  /** Each time we cooked it: stars, what to change next time, cook it again? */
  cooks?: Cook[]
}
/** What we are having on a day: a recipe of ours or just words. */
export interface Meal extends Base { date: string; title: string; recipeId?: string }
/** Our own word for a product: «фрытки» = замороженная картошка фри, and the shelf it lives on. */
export interface Term extends Base { word: string; meaning: string; category?: string }
export interface Cook { id: string; date: string; by: UserId; rating?: number; note?: string; again?: boolean }

export type PetKind = 'vaccine' | 'parasite' | 'vet' | 'groom' | 'other'
export interface PetRecord extends Base { kind: PetKind; title: string; date: string; nextDue?: string; notes?: string }
export interface Weight { id: string; date: string; kg: number }

/** 'home' and 'archive' are sections that are gone: what was saved there shows in «Do later». */
export type NoteModule = 'home' | 'inbox' | 'archive' | 'dates' | 'lists' | 'dream'
/** One line of a list in the Lists section. */
export interface ListItem { id: string; text: string; done?: boolean; by?: UserId }
export interface Note extends Base {
  module: NoteModule; title: string; notes?: string; url?: string
  /** Lists: the list's emoji and its items. */
  emoji?: string; items?: ListItem[]
  due?: string; repeat?: Repeat; done?: boolean; tags?: string[]
  /** Picture for the link: web image URL or "photo:<key>"; '' = none. */
  cover?: string; site?: string
  /** Places (the Dates section): budget 1 free … 4 pricey, exact price, address, visits with stars. */
  budget?: 1 | 2 | 3 | 4; price?: number; address?: string
  visits?: Visit[]
}

/** One time we went somewhere together. */
export interface Visit { id: string; date: string; by: UserId; rating?: number; review?: string; again?: boolean }

export interface Check { id: string; title: string; done: boolean; who?: Who }
export interface PlanItem {
  id: string; date: string; time?: string; title: string
  /** Where to go, what to remember, and which ticket of the trip belongs to it. */
  address?: string; notes?: string; docId?: string; emoji?: string
}
export interface DocLink { id: string; title: string; url: string; cover?: string; site?: string }
export interface Trip extends Base {
  title: string; destination: string; start: string; end: string; notes?: string
  plan: PlanItem[]; packing: Check[]; docs: DocLink[]
  /** What we're ready to spend, and the costs (tickets, stay…) with bookings. */
  budget?: number; costs?: TripCost[]
}
export interface TripCost {
  id: string; title: string; category: 'tickets' | 'transfer' | 'stay' | 'food' | 'fun' | 'other'; amount: number
  booked?: boolean; url?: string
  /** The expense written to the shared budget for it. */
  expenseId?: string
}

/** Something one of us wants (a gift idea) or a dream we share. */
export interface Wish extends Base {
  title: string; url?: string; cover?: string; site?: string; notes?: string
  price?: number; currency?: string
  /** Whose wish it is; 'both' = a shared dream. */
  owner: Who
  kind: 'gift' | 'dream'
  /** ❤️ "really want". */
  top?: boolean
  /** Received / came true. */
  got?: boolean
  /** How much it's wanted: 0 just nice … 3 want it most (older wishes: `top` = 2). */
  priority?: 0 | 1 | 2 | 3
  /** Handed over by the partner (the giver marks it); shown in «I got». */
  gotFrom?: UserId; gotAt?: string
}
/** "I'll gift this": always private to the giver, so the database never sends it to the person who wants it. */
export interface WishClaim extends Base { wishId: string; bought?: boolean }

export interface Photo extends Base { album: string; caption?: string; width: number; height: number }

/** A surprise love note on a postcard: hidden from the partner (surpriseFor + revealAt) until deliverAt, then pushed. */
export interface LoveNote extends Base {
  text: string; card: string; to: UserId
  /** When it reaches the partner (ISO date-time); 'random' picks a moment in the next day or two. */
  deliverAt: string; mode: 'now' | 'random' | 'time'
  /** A photo of ours sent along («remember this day?»). */
  photo?: string
  /** The partner opened it / answered it. */
  seenAt?: string; reply?: string
}

/** A blind date: the envelope both of us see (mood, time, hints as they open, «can't wait», rating). */
export interface BlindDate extends Base {
  to: UserId
  mood: 'romantic' | 'active' | 'cozy' | 'tasty' | 'adventure' | 'culture'
  /** When the envelope opens and the date begins (ISO date-time). */
  when: string
  hints: { text: string; at: string }[]
  excitedAt?: string; openedAt?: string; rating?: number; review?: string
  /** The calendar event made for it. */
  eventId?: string
}
/** The secret part — where — hidden from the partner by the database until the day (surprise + reveal date). */
export interface BlindSecret extends Base { dateId: string; place: string }

/** One person's weekly check-in: six answers from 1 to 5 and a wish for next week (id checkin:<monday>:<role>). */
export interface CheckIn extends Base { week: string; answers: number[]; note?: string }

/** Something done together that feeds the couple's mascot (id = act:<kind>:<ref>, so it counts once). */
export interface Act {
  id: string; kind: 'quest' | 'task' | 'grocery' | 'recipe' | 'watch' | 'wish' | 'date' | 'trip' | 'photo' | 'music'
    | 'goal' | 'event' | 'checkin' | 'note' | 'blind' | 'taps'
  ref: string; date: string; createdBy: UserId; createdAt: string
  /** Love taps: this person's count for the day. */
  count?: number
  /** A human label for the partner's push (e.g. the savings goal that was reached). */
  label?: string
}
/** How someone feels today (1 hard … 5 great); a new entry replaces the earlier one of the day. */
export interface Mood extends Base { date: string; value: number; note?: string }

/** The couple's ritual: shared, so both phones show the same mascot. */
export interface GameSettings {
  enabled: boolean
  /** The couple's mascot — a game creature, never to be confused with the real pet in the Pet section. */
  mascot: boolean
  quests: boolean
  taps: boolean
  /** Tell the partner when I mark a hard mood. */
  moodAlerts: boolean
  mascotKind: string
  mascotName: string
  /** Mascot stage pinned by hand (null = grows by itself). */
  pinnedStage?: number
  /** Quests for being together, at a distance, or both. */
  questMode: 'near' | 'far' | 'all'
  /** Vacation: these days neither count nor break the flame. */
  pauses: { from: string; to: string }[]
  /** Shared trips from Travel pause the flame by themselves (default on). */
  tripPause?: boolean
  /** Collection picks shared by the couple: the mascot's scene, the default postcard and the savings goal design. */
  scene?: string
  card?: string
  piggy?: string
  /** The flame's colour, the couple card's frame and what the mascot wears (collection). */
  flame?: string
  frame?: string
  hat?: string
  /** The «Around the world» marathon: runs (joined → left) and cultures claimed with jokers (marathon.ts). */
  marathon?: { runs: { from: string; to?: string }[]; claims?: string[] }
  /** What each of us got from our Telegram community (checked by the bot): joined it, how many boosts. */
  tgPerks?: Partial<Record<UserId, { member: boolean; boosts: number; at: string }>>
  /** "Another quest" presses for a given day, so both phones reshuffle alike. */
  shuffle?: { date: string; n: number }
}

export interface Period { id: string; start: string; end?: string }

export interface ModuleSettings { title?: string; emoji?: string; hidden?: boolean }

/** An editable category (groceries, budget): built-ins can be renamed/hidden, custom ones deleted. */
export interface Category { id: string; title?: string; emoji: string; hidden?: boolean; custom?: boolean }

export type TodayBlock = 'ritual' | 'thought' | 'events' | 'tasks' | 'trip' | 'pet' | 'music' | 'memories' | 'dateIdea' | 'budget' | 'tomorrow'
  | 'groceries' | 'dinner' | 'watch' | 'inbox' | 'focus' | 'line'
/** The three numbers at the top of Today. */
export type TodayStat = 'events' | 'tasks' | 'groceries' | 'spent' | 'trip' | 'together' | 'flame' | 'pet' | 'inbox' | 'watch' | 'cycle' | 'level'

export interface Design {
  /** Per-section header gradient overrides (preset id). */
  accents: Partial<Record<string, string>>
  glass: 'strong' | 'normal' | 'off'
  radius: 'compact' | 'normal' | 'round'
  textSize: 's' | 'm' | 'l'
  header: 'gradient' | 'mesh' | 'solid' | 'soft'
  /** Set once the v2 look (soft headers) has been offered, so switching back sticks. */
  v2?: boolean
  cards: 'shadow' | 'flat'
  tabLabels: boolean
  reduceMotion: boolean
  haptics: boolean
  tabTint: 'blue' | 'accent' | 'mono'
  /** The look of the whole app: material, shapes, type. Colours still come from the theme. */
  skin?: Skin
  /** The character: pace, movement, vibration, reactions. */
  mood?: Character
  /** Signs of sections, categories and settings: drawn in one line, or emoji. */
  icons?: 'line' | 'emoji'
  /** The app's icon chosen by hand; without it the icon goes with the look. */
  icon?: IconId
}
export type Skin = 'glass' | 'paper' | 'magazine' | 'midnight' | 'clay' | 'nordic'
export type Character = 'now' | 'calm' | 'lively' | 'cozy'

export interface Prefs {
  /** Four tabs in the bottom bar; "More" is always fifth. */
  tabs: ModuleId[]
  todayActions: ModuleId[]
  todayBlocks: { id: TodayBlock; on: boolean }[]
  todayStats: TodayStat[]
  weekStart: 1 | 0
  startTab: ModuleId
  swipeTabs: boolean
  groceryQuickChips: boolean
  groceryCollapsed: string[]
  showCompletedTasks: boolean
  budgetFilter: 'all' | 'shared' | 'mine'
  /** Read by the server when sending pushes. */
  /** channel: where notifications go — the PWA's web push, the Telegram bot, or both (default push). */
  notify: { activity: boolean; reminders: boolean; morning: boolean; morningTime: string; eventLead: number; channel?: 'push' | 'tg' | 'both' }
  /** Large-screen layout: auto picks by width, phone forces the single column. */
  layout: 'auto' | 'phone' | 'wide'
  /** My status buttons on Today, and how long a status stays before it fades. */
  statusPresets: StatusPreset[]
  statusHours: number
  /** Ids of newer default status presets already offered, so deleting one keeps it deleted. */
  presetsAdded?: string[]
  /** Today blocks already offered, so a newer block added later doesn't come back after being removed. */
  blocksAdded?: TodayBlock[]
  /** My order of sections (sidebar on iPad/Mac and «More»); unset = tab bar sections first, then the default order. */
  order?: ModuleId[]
  /** «First steps» on the Us screen hidden by hand. */
  stepsHidden?: boolean
  /** My own look from the collection: a theme or an atmosphere id (e.g. 'theme:dusk'). */
  look?: string
  /** Developers only: preview the app as a close couple or an ordinary one. */
  devAs?: 'close' | 'public'
  /** My Home Screen widgets; read by the server when the phone asks. Unset = one with today's things. */
  widgets?: WidgetCfg[]
  /** Fetch a picture and title for pasted links. */
  linkPreviews: boolean
  showStatuses: boolean
  /** Sections pinned as big tiles at the top of "More". */
  favorites: ModuleId[]
  /** Show amounts rounded to whole units (display only). */
  roundMoney: boolean
  /** Ask before Delete buttons and full swipes remove something. */
  confirmDelete: boolean
  /** ISO week numbers in front of each calendar row. */
  weekNumbers: boolean
  /** Bought items stay struck through in their category unless hidden. */
  groceryHideBought: boolean
  groceryEmoji: boolean
  /** The newcomer walkthrough was finished or skipped (synced, so it doesn't come back on another device). */
  tourDone?: boolean
  /** Screens whose own short tips were already shown (or skipped). */
  guidesSeen?: string[]
  /** The cycle line on Today folded behind an eye (not everyone wants it on screen every day). */
  hideCycle?: boolean
  /** Little choices a screen remembers (the open tab of Calendar, the folded quick add of Groceries…). */
  views?: Record<string, string>
  /** Show a screen's tips the first time it opens (default on). */
  guides?: boolean
}

export interface State {
  version: 1
  me: UserId
  users: Record<UserId, { name: string; emoji: string }>
  /** The day we became a couple (the «together N days» counter and round dates). */
  since?: string
  /** «Our photo»: a photo from the album shown on the couple card. */
  couplePhoto?: string
  /** Our own sites to look titles up on (Watch): a search page with {q}, or any site address (searched through Google). */
  watchSites?: { name: string; url: string }[]
  lang: Lang
  country: Country
  theme: Theme
  design: Design
  prefs: Prefs
  pet: { name: string; emoji: string; birthday?: string; breed?: string }
  modules: Partial<Record<ModuleId, ModuleSettings>>
  groceryCats: Category[]
  budgetCats: Category[]
  /** Share of a shared expense that user "a" covers, in percent (50 = half each). */
  splitA: number
  budgets: Record<string, number>
  groceries: Grocery[]
  tasks: Task[]
  events: CalEvent[]
  expenses: Expense[]
  recurring: Recurring[]
  goals: Goal[]
  watch: WatchItem[]
  music: Track[]
  recipes: Recipe[]
  meals: Meal[]
  terms: Term[]
  stock: StockItem[]
  /** Do bought things get into the kitchen by themselves, and for how many days (yes, 14 when not set). */
  pantry?: { auto: boolean; days: number }
  petRecords: PetRecord[]
  weights: Weight[]
  notes: Note[]
  trips: Trip[]
  photos: Photo[]
  periods: Period[]
  statuses: Status[]
  wishes: Wish[]
  wishClaims: WishClaim[]
  acts: Act[]
  loveNotes: LoveNote[]
  checkins: CheckIn[]
  blindDates: BlindDate[]
  blindSecrets: BlindSecret[]
  moods: Mood[]
  game: GameSettings
  /** Period days published by Julia's device — the only cycle data her partner receives. */
  sharedPeriodDays?: string[]
  cycleLength: number
  periodLength: number
}
