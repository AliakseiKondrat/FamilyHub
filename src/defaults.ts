import type { Category, Design, GameSettings, ModuleId, Prefs, State, TodayBlock, TodayStat } from './types'
import { BUDGET_CATS, BUDGET_EMOJI, GROCERY_CATS, GROCERY_EMOJI } from './lib/categories'

export const defaultDesign = (): Design => ({
  accents: {}, glass: 'normal', radius: 'normal', textSize: 'm', header: 'soft', v2: true, cards: 'shadow',
  tabLabels: true, reduceMotion: false, haptics: true, tabTint: 'blue',
})

/** Status presets added after release: offered once to people whose saved list predates them. */
const NEW_PRESETS = ['rest', 'meet', 'call', 'study', 'quiet', 'clean', 'cook', 'eat', 'bath', 'read', 'game', 'series', 'music', 'road', 'soon', 'walk', 'dogwalk', 'cafe', 'friends', 'family', 'doctor', 'salon', 'trip',
  'hungry', 'hug', 'miss', 'tired', 'happy', 'sad', 'sick', 'later', 'cook2', 'cafe2', 'shop2', 'home2', 'sleep2', 'game2', 'guests2', 'trip2', 'sport2', 'party2', 'tree2', 'ny2']

/** Sections that are gone, and where their things live now: old tabs, favourites, links and notifications go there. */
const MOVED: Record<string, ModuleId> = { home: 'tasks', archive: 'inbox', photos: 'dates' }
export function liveModule(m: string | null | undefined): ModuleId | undefined {
  const x = m ? MOVED[m] ?? m : undefined
  return ALL_MODULES.includes(x as ModuleId) ? x as ModuleId : undefined
}
/** The same list without removed sections and repeats. */
const liveList = (list: ModuleId[]) => [...new Set(list.map(liveModule).filter((m): m is ModuleId => !!m))]

/** Fill settings saved by an older app version with newer fields and newly added status presets. */
export function upgradePrefs(saved: Partial<Prefs> | undefined): Prefs {
  const d = defaultPrefs()
  const p: Prefs = { ...d, ...saved, notify: { ...d.notify, ...saved?.notify } }
  const seen = new Set(saved?.presetsAdded ?? [])
  const missing = d.statusPresets.filter((x) => NEW_PRESETS.includes(x.id) && !seen.has(x.id) && !p.statusPresets.some((y) => y.id === x.id || (!y.together === !x.together && y.label.trim().toLowerCase() === x.label.toLowerCase())))
  if (missing.length) p.statusPresets = [...p.statusPresets.filter((x) => !x.together), ...missing.filter((x) => !x.together),
    ...p.statusPresets.filter((x) => x.together), ...missing.filter((x) => x.together)]
  p.presetsAdded = NEW_PRESETS
  // New Today blocks go on top once; turning one off later keeps it off.
  const known = new Set(saved?.blocksAdded ?? [])
  const fresh = NEW_BLOCKS.filter((b) => !known.has(b) && !p.todayBlocks.some((x) => x.id === b))
  if (fresh.length) p.todayBlocks = [...fresh.map((id) => ({ id, on: true })), ...p.todayBlocks]
  p.blocksAdded = NEW_BLOCKS
  // Every block is in the list, so the setup mode of Today can offer it; the ones never seen wait switched off.
  p.todayBlocks = [...p.todayBlocks.filter((b, i, all) => ALL_BLOCKS.includes(b.id) && all.findIndex((x) => x.id === b.id) === i),
    ...ALL_BLOCKS.filter((id) => !p.todayBlocks.some((x) => x.id === id)).map((id) => ({ id, on: false }))]
  const stats = (Array.isArray(p.todayStats) ? p.todayStats : []).filter((x, i, a) => ALL_STATS.includes(x) && a.indexOf(x) === i)
  p.todayStats = [...stats, ...d.todayStats.filter((x) => !stats.includes(x))].slice(0, 3)
  // Sections that were removed: a tab or a shortcut to one simply goes; the rest of the bar stays as it was.
  const keep = (list: ModuleId[]) => [...new Set(list.filter((m) => ALL_MODULES.includes(m)))]
  p.tabs = keep(p.tabs)
  if (!p.tabs.length) p.tabs = d.tabs
  p.todayActions = liveList(p.todayActions)
  p.favorites = liveList(p.favorites)
  if (p.order) p.order = keep(p.order)
  p.startTab = liveModule(p.startTab) ?? 'today'
  return p
}

/** Where a ready-made status belongs in the picker; one's own statuses come first. */
export const STATUS_GROUPS = {
  day: ['work', 'busy', 'free', 'home', 'meet', 'call', 'study', 'quiet', 'clean', 'cook', 'eat', 'bath', 'rest', 'read', 'game', 'series', 'music', 'sport', 'sleep'],
  out: ['drive', 'road', 'soon', 'shop', 'walk', 'dogwalk', 'cafe', 'friends', 'family', 'doctor', 'salon', 'trip'],
  mood: ['hungry', 'hug', 'miss', 'tired', 'happy', 'sad', 'sick', 'later'],
} as const

export const defaultPrefs = (): Prefs => ({
  tabs: ['today', 'calendar', 'tasks', 'groceries'],
  todayActions: ['budget', 'music', 'dates', 'pet'],
  todayBlocks: ALL_BLOCKS.map((id) => ({ id, on: BLOCKS_ON.includes(id) })),
  todayStats: ['events', 'tasks', 'groceries'],
  blocksAdded: NEW_BLOCKS,
  weekStart: 1,
  startTab: 'today',
  swipeTabs: true,
  groceryQuickChips: true,
  groceryCollapsed: [],
  showCompletedTasks: false,
  budgetFilter: 'all',
  notify: { activity: true, reminders: true, morning: true, morningTime: '09:00', eventLead: 30 },
  layout: 'auto',
  statusPresets: [
    { id: 'work', emoji: '💼', label: 'Работаю' },
    { id: 'busy', emoji: '⛔️', label: 'Занят(а)' },
    { id: 'free', emoji: '🟢', label: 'Свободен(на)' },
    { id: 'drive', emoji: '🚗', label: 'За рулём' },
    { id: 'home', emoji: '🏠', label: 'Дома' },
    { id: 'sport', emoji: '🏃', label: 'Спорт' },
    { id: 'shop', emoji: '🛒', label: 'В магазине' },
    { id: 'sleep', emoji: '😴', label: 'Сплю' },
    { id: 'rest', emoji: '🛋️', label: 'Отдыхаю' },
    { id: 'meet', emoji: '🤝', label: 'На встрече' },
    { id: 'call', emoji: '🎧', label: 'На созвоне' },
    { id: 'study', emoji: '🎓', label: 'Учусь' },
    { id: 'quiet', emoji: '🤫', label: 'Не беспокоить' },
    { id: 'clean', emoji: '🧹', label: 'Убираюсь' },
    { id: 'cook', emoji: '🍳', label: 'Готовлю' },
    { id: 'eat', emoji: '🥗', label: 'Ем' },
    { id: 'bath', emoji: '🛁', label: 'В душе' },
    { id: 'read', emoji: '📚', label: 'Читаю' },
    { id: 'game', emoji: '🎮', label: 'Играю' },
    { id: 'series', emoji: '📺', label: 'Смотрю сериал' },
    { id: 'music', emoji: '🎵', label: 'Слушаю музыку' },
    { id: 'road', emoji: '🚋', label: 'В дороге' },
    { id: 'soon', emoji: '⏱️', label: 'Скоро буду' },
    { id: 'walk', emoji: '🚶', label: 'Гуляю' },
    { id: 'dogwalk', emoji: '🐕', label: 'Гуляю с собакой' },
    { id: 'cafe', emoji: '☕', label: 'В кафе' },
    { id: 'friends', emoji: '👯', label: 'С друзьями' },
    { id: 'family', emoji: '👨‍👩‍👧', label: 'У родных' },
    { id: 'doctor', emoji: '🩺', label: 'У врача' },
    { id: 'salon', emoji: '💇', label: 'На стрижке' },
    { id: 'trip', emoji: '✈️', label: 'В поездке' },
    { id: 'hungry', emoji: '🍕', label: 'Хочу есть' },
    { id: 'hug', emoji: '🤗', label: 'Хочу обниматься' },
    { id: 'miss', emoji: '🥺', label: 'Скучаю по тебе' },
    { id: 'tired', emoji: '🪫', label: 'Нет сил' },
    { id: 'happy', emoji: '🥳', label: 'Радуюсь' },
    { id: 'sad', emoji: '🌧️', label: 'Грущу' },
    { id: 'sick', emoji: '🤒', label: 'Болею' },
    { id: 'later', emoji: '📵', label: 'Напишу позже' },
    { id: 'drive2', emoji: '🚙', label: 'Едем вместе', together: true },
    { id: 'dinner2', emoji: '🍽️', label: 'Ужинаем', together: true },
    { id: 'movie2', emoji: '🍿', label: 'Смотрим кино', together: true },
    { id: 'walk2', emoji: '🐶', label: 'Гуляем с собакой', together: true },
    { id: 'cook2', emoji: '👩‍🍳', label: 'Готовим', together: true },
    { id: 'cafe2', emoji: '🥂', label: 'На свидании', together: true },
    { id: 'shop2', emoji: '🛍️', label: 'За покупками', together: true },
    { id: 'home2', emoji: '🏡', label: 'Дома вдвоём', together: true },
    { id: 'sleep2', emoji: '💤', label: 'Спим', together: true },
    { id: 'game2', emoji: '🎲', label: 'Играем', together: true },
    { id: 'guests2', emoji: '🫶', label: 'В гостях', together: true },
    { id: 'trip2', emoji: '🧳', label: 'Путешествуем', together: true },
    { id: 'sport2', emoji: '🏋️', label: 'На тренировке', together: true },
    { id: 'party2', emoji: '🎉', label: 'Празднуем', together: true },
    { id: 'tree2', emoji: '🎄', label: 'Наряжаем ёлку', together: true },
    { id: 'ny2', emoji: '🎆', label: 'Встречаем Новый год', together: true },
  ],
  presetsAdded: NEW_PRESETS,
  statusHours: 8,
  showStatuses: true,
  linkPreviews: true,
  favorites: [],
  roundMoney: false,
  confirmDelete: false,
  weekNumbers: false,
  groceryHideBought: false,
  groceryEmoji: true,
})

/** Saved game settings on top of the defaults; a retired mascot kind (the otter) becomes the fox. */
export function upgradeGame(g?: Partial<GameSettings>): GameSettings {
  const x = { ...defaultGame(), ...g }
  if (x.mascotKind === 'otter') x.mascotKind = 'fox'
  return x
}

export const defaultGame = (): GameSettings => ({
  enabled: true, mascot: true, quests: true, taps: true, moodAlerts: true,
  mascotKind: 'fox', mascotName: '', questMode: 'all', pauses: [],
})

const BLOCKS_ON: TodayBlock[] = ['thought', 'ritual', 'events', 'tasks', 'trip', 'budget', 'pet', 'music', 'memories', 'dateIdea', 'tomorrow']
export const ALL_BLOCKS: TodayBlock[] = [...BLOCKS_ON, 'groceries', 'dinner', 'watch', 'inbox', 'focus', 'line']
export const ALL_STATS: TodayStat[] = ['events', 'tasks', 'groceries', 'spent', 'trip', 'together', 'flame', 'level', 'pet', 'inbox', 'watch', 'cycle']

/** Today blocks added in newer versions: appended once to lists saved before them. */
const NEW_BLOCKS: TodayBlock[] = ['ritual', 'thought']

export const defaultGroceryCats = (): Category[] => GROCERY_CATS.map((id) => ({ id, emoji: GROCERY_EMOJI[id] }))
export const defaultBudgetCats = (): Category[] => BUDGET_CATS.map((id) => ({ id, emoji: BUDGET_EMOJI[id] }))

/** Settings each person keeps for themselves (synced privately between their own devices). */
export const PERSONAL_KEYS = ['lang', 'theme', 'design', 'prefs'] as const satisfies readonly (keyof State)[]
/** Settings the two of you share. */
export const SHARED_KEYS = ['users', 'pet', 'modules', 'budgets', 'country', 'cycleLength', 'periodLength', 'groceryCats', 'budgetCats', 'splitA', 'game', 'since', 'couplePhoto', 'watchSites', 'pantry'] as const satisfies readonly (keyof State)[]

/** Modules that can live in the tab bar or be opened from More. */
export const ALL_MODULES: ModuleId[] = ['today', 'us', 'couple', 'calendar', 'tasks', 'groceries', 'budget', 'music', 'watch', 'wishlist', 'recipes', 'pet', 'travel', 'dates', 'lists', 'inbox', 'cycle']

/** Every section in my order: my own order if I set one (sections added later go to the end), else tab bar sections first. */
export function moduleOrder(s: Pick<State, 'prefs'>): ModuleId[] {
  const own = (s.prefs.order ?? []).filter((m) => ALL_MODULES.includes(m))
  if (own.length) return [...own, ...ALL_MODULES.filter((m) => !own.includes(m))]
  return [...s.prefs.tabs, ...ALL_MODULES.filter((m) => !s.prefs.tabs.includes(m))]
}
