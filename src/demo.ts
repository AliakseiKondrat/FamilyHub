import type { Base, CheckIn, State, UserId } from './types'
import { addDays, mondayOf, today } from './lib/date'
import { defaultBudgetCats, defaultDesign, defaultGame, defaultGroceryCats, defaultPrefs } from './defaults'

let n = 0
const b = (by: UserId = 'a', extra: Partial<Base> = {}): Base => ({
  id: `demo-${++n}`, createdBy: by, createdAt: new Date().toISOString(), ...extra,
})

/** Empty data with default settings: the starting point for a signed-in, synced account. */
export function blankState(): State {
  return {
    ...demoState(),
    // A new couple starts with neutral names; each person is asked theirs on first sign-in (NameSheet in App).
    users: { a: { name: '', emoji: '🙂' }, j: { name: '', emoji: '😊' } },
    pet: { name: '', emoji: '🐶' },
    budgets: {},
    groceries: [], tasks: [], events: [], expenses: [], watch: [], recipes: [], meals: [], terms: [], stock: [], music: [], recurring: [], goals: [], statuses: [], wishes: [], wishClaims: [], acts: [], moods: [], loveNotes: [], checkins: [], blindDates: [], blindSecrets: [],
    petRecords: [], weights: [], notes: [], trips: [], photos: [], periods: [],
  }
}

/** Starting data so every screen has something to show; "Settings → Reset" brings it back. */
export function demoState(): State {
  n = 0
  const t = today()
  const d = (k: number) => addDays(t, k)
  return {
    version: 1,
    me: 'a',
    users: { a: { name: 'Лёша', emoji: '🧔' }, j: { name: 'Юля', emoji: '👩' } },
    lang: 'ru',
    country: 'PL',
    theme: 'auto',
    design: defaultDesign(),
    prefs: defaultPrefs(),
    pet: { name: 'Честер', emoji: '🐶', birthday: '2022-04-12' },
    modules: {},
    groceryCats: defaultGroceryCats(),
    budgetCats: defaultBudgetCats(),
    splitA: 50,
    budgets: { groceries: 2000, eating: 600, home: 800, pet: 300, fun: 400 },
    recurring: [
      { ...b('a'), title: 'Аренда', amount: 3200, category: 'home', paidBy: 'a', shared: true, day: 1, active: true },
      { ...b('j'), title: 'Spotify Duo', amount: 29.99, category: 'subscriptions', paidBy: 'j', shared: true, day: 12, active: true },
    ],
    goals: [
      { ...b('a'), title: 'Переезд в Испанию', emoji: '🇪🇸', target: 20000, saved: 7400 },
      { ...b('j'), title: 'Отпуск', emoji: '🏝️', target: 6000, saved: 2150 },
    ],
    music: [
      { ...b('j'), title: 'Espresso', artist: 'Sabrina Carpenter', likes: ['a'] },
      { ...b('a'), title: 'Blinding Lights', artist: 'The Weeknd', likes: [] },
      { ...b('j'), title: 'La Vie en rose', artist: 'Édith Piaf', note: 'Наша песня 💕', likes: ['a', 'j'] },
    ],
    groceries: [
      { ...b('j'), title: 'Молоко', category: 'dairy', done: false },
      { ...b('a'), title: 'Бананы', category: 'produce', done: false },
      { ...b('j'), title: 'Авокадо', category: 'produce', done: false },
      { ...b('a'), title: 'Хлеб', category: 'bakery', done: false },
      { ...b('a'), title: 'Корм для Честера', category: 'pet', done: false },
      { ...b('j'), title: 'Бумажные полотенца', category: 'household', done: false },
      { ...b('a'), title: 'Сыр', category: 'dairy', done: true, doneAt: d(-1) },
    ],
    tasks: [
      { ...b('j'), title: 'Оплатить интернет', due: d(0), time: '20:00', assignee: 'a', done: false, repeat: 'monthly' },
      { ...b('a'), title: 'Записать Честера к ветеринару', due: d(1), assignee: 'both', done: false, repeat: 'none' },
      { ...b('j'), title: 'Поменять фильтр в вытяжке', due: d(-2), assignee: 'a', done: false, repeat: 'none' },
      { ...b('a'), title: 'Выбрать отель в Барселоне', due: d(5), assignee: 'j', done: false, repeat: 'none' },
      { ...b('a'), title: 'Разобрать шкаф', assignee: 'both', done: false, repeat: 'none' },
      { ...b('a', { surpriseFor: 'j' }), title: 'Заказать цветы Юле 💐', due: d(3), assignee: 'a', done: false, repeat: 'none' },
    ],
    events: [
      { ...b('a'), title: 'Ужин с друзьями', date: d(0), time: '19:30', endTime: '22:00', who: 'both', repeat: 'none' },
      { ...b('j'), title: 'Йога', date: d(1), time: '08:00', endTime: '09:00', who: 'j', repeat: 'weekly' },
      { ...b('a'), title: 'Стоматолог', date: d(4), time: '15:00', who: 'a', repeat: 'none' },
      { ...b('a', { surpriseFor: 'j' }), title: 'Сюрприз-свидание 🍷', date: d(6), time: '19:00', who: 'both', repeat: 'none' },
    ],
    expenses: [
      { ...b('a'), title: 'Biedronka', amount: 186.4, currency: 'PLN', category: 'groceries', paidBy: 'a', shared: true, date: d(-1) },
      { ...b('j'), title: 'Ужин в ресторане', amount: 240, currency: 'PLN', category: 'eating', paidBy: 'j', shared: true, date: d(-3) },
      { ...b('a'), title: 'Электричество', amount: 310, currency: 'PLN', category: 'home', paidBy: 'a', shared: true, date: d(-6) },
      { ...b('j'), title: 'Корм и вкусняшки', amount: 129, currency: 'PLN', category: 'pet', paidBy: 'j', shared: true, date: d(-8) },
      { ...b('a'), title: 'Netflix', amount: 49, currency: 'PLN', category: 'subscriptions', paidBy: 'a', shared: true, date: d(-10) },
    ],
    watch: [
      { ...b('j'), title: 'Дюна: Часть вторая', kind: 'movie', status: 'want' },
      { ...b('a'), title: 'Severance', kind: 'series', status: 'watching', links: [{ service: 'appletv', url: 'https://tv.apple.com/show/severance/umc.cmc.1srk2goyh2q2zdxcx605w8vtx' }] },
      { ...b('j'), title: 'Прошлые жизни', kind: 'movie', status: 'done', rating: { a: 4, j: 5 } },
      { ...b('a'), title: 'Шоу Трумана', kind: 'movie', status: 'want' },
    ],
    recipes: [
      { ...b('j'), title: 'Паэлья с морепродуктами', url: 'https://www.example.com/paella', tags: ['ужин', 'испания'], ingredients: ['Рис для паэльи', 'Креветки', 'Мидии', 'Шафран', 'Лимон'], someday: true, cooked: 0 },
      { ...b('a'), title: 'Сырники', tags: ['завтрак'], ingredients: ['Творог 500 г', 'Яйца 2 шт', 'Мука 4 ст. л.', 'Сахар 2 ст. л.', 'Сметана'], someday: false, cooked: 6, minutes: 30, servings: '4',
        steps: ['Разомни творог вилкой, добавь яйца и сахар.', 'Всыпь муку и замеси мягкое тесто.', 'Сформируй шайбы и обваляй в муке.', 'Обжарь на среднем огне по 3–4 минуты с каждой стороны.', 'Подавай со сметаной.'] },
      { ...b('j'), title: 'Рамен с нуля', tags: ['ужин', 'долго'], ingredients: ['Свиные кости', 'Лапша', 'Яйца', 'Мисо'], someday: true, cooked: 0 },
    ],
    meals: [{ ...b('j'), date: d(0), title: 'Сырники' }, { ...b('a'), date: d(2), title: 'Пицца' }],
    stock: [{ ...b('j'), title: 'Рис', category: 'pantry' }, { ...b('a'), title: 'Оливковое масло', category: 'pantry' }, { ...b('j'), title: 'Яйца', category: 'dairy' }],
    terms: [{ ...b('j'), word: 'фрытки', meaning: 'замороженная картошка фри', category: 'frozen' }],
    petRecords: [
      { ...b('j'), kind: 'vaccine', title: 'Бешенство', date: addDays(t, -330), nextDue: d(35) },
      { ...b('a'), kind: 'parasite', title: 'Таблетка от клещей', date: d(-26), nextDue: d(4) },
      { ...b('j'), kind: 'vet', title: 'Плановый осмотр', date: d(-60), notes: 'Всё хорошо, вес в норме' },
      { ...b('a'), kind: 'groom', title: 'Груминг', date: d(-45), nextDue: d(15) },
    ],
    weights: [
      { id: 'w1', date: d(-120), kg: 11.2 }, { id: 'w2', date: d(-90), kg: 11.6 },
      { id: 'w3', date: d(-60), kg: 11.9 }, { id: 'w4', date: d(-30), kg: 12.1 }, { id: 'w5', date: d(-2), kg: 12.0 },
    ],
    notes: [
      { ...b('a'), module: 'inbox', title: 'Классный плед', url: 'https://www.example.com/pled' },
      { ...b('j'), module: 'inbox', title: 'Посмотреть квартиры в Валенсии' },
      { ...b('a'), module: 'dates', title: 'Пикник на закате', tags: ['лето', 'бесплатно'] },
      { ...b('j'), module: 'dates', title: 'Мастер-класс по керамике', tags: ['вместе'], url: 'https://www.example.com/ceramics' },
      { ...b('a'), module: 'dates', title: 'Кино под открытым небом', tags: ['лето'], done: true },
      { ...b('j'), module: 'lists', title: 'Гости в субботу', emoji: '🥂', items: [{ id: 'li1', text: 'Убрать в гостиной', done: true }, { id: 'li2', text: 'Купить лёд' }, { id: 'li3', text: 'Плейлист' }] },
    ],
    trips: [
      {
        ...b('a'), title: 'Барселона', destination: 'Испания', start: d(24), end: d(29),
        plan: [{ id: 'p1', date: d(24), time: '07:15', title: '✈️ Вылет WAW → BCN' }, { id: 'p2', date: d(25), title: 'Саграда Фамилия' }],
        packing: [{ id: 'k1', title: 'Паспорта', done: true }, { id: 'k2', title: 'Зарядки', done: false }, { id: 'k3', title: 'Солнцезащитный крем', done: false }],
        docs: [{ id: 'dc1', title: 'Билеты Ryanair', url: 'https://www.example.com/tickets.pdf' }],
      },
    ],
    photos: [],
    statuses: [{ ...b('j'), text: 'Работаю', emoji: '💼', at: new Date().toISOString() }],
    wishes: [
      { ...b('a'), id: 'w1', title: 'RayBan Meta Wayfarer', price: 600, currency: 'USD', owner: 'a', kind: 'gift', top: true },
      { ...b('j'), id: 'w2', title: 'Подсветка для телевизора', price: 120, currency: 'USD', owner: 'j', kind: 'gift' },
      { ...b('j'), id: 'w3', title: 'Духи Le Labo Santal 33', price: 250, currency: 'EUR', owner: 'j', kind: 'gift', top: true },
      { ...b('a'), id: 'w4', title: 'Северное сияние в Норвегии', owner: 'both', kind: 'dream' },
      { ...b('j'), id: 'w5', title: 'Свой дом с садом', owner: 'both', kind: 'dream' },
    ],
    wishClaims: [{ ...b('a'), wishId: 'w3', privateTo: 'a' }],
    // The couple ritual starts from zero: no invented history for the mascot.
    acts: [],
    moods: [],
    // One note from the partner waiting to be opened, so the demo shows how notes arrive.
    loveNotes: [{ ...b('j'), id: 'ln1', text: 'Спасибо, что ты у меня есть. Сегодня вечером — только мы вдвоём 💛', card: 'card:hearts', to: 'a', mode: 'random', deliverAt: new Date(Date.now() - 3600000).toISOString(), surpriseFor: 'a', revealAt: t }],
    // Three past weeks of check-ins from both, and Юля has already answered this week.
    checkins: [[-21, [4, 4, 3, 2, 3, 5], [4, 3, 3, 2, 4, 4]], [-14, [4, 5, 4, 3, 3, 5], [5, 4, 4, 3, 2, 5]], [-7, [5, 4, 4, 4, 4, 5], [4, 4, 5, 3, 4, 5]]]
      .flatMap(([n, a, j]): CheckIn[] => {
        const week = mondayOf(addDays(t, n as number))
        return [{ ...b('a'), id: `checkin:${week}:a`, week, answers: a as number[] }, { ...b('j'), id: `checkin:${week}:j`, week, answers: j as number[] }]
      })
      .concat([{ ...b('j'), id: `checkin:${mondayOf(t)}:j`, week: mondayOf(t), answers: [4, 4, 3, 3, 4, 5], note: 'Больше прогулок вдвоём 🌳' }]),
    // Юля is planning a blind date for Лёша the day after tomorrow; one hint is already open.
    blindDates: [{ ...b('j'), id: 'bd1', to: 'a', mood: 'tasty', when: `${addDays(t, 2)}T19:00:00`, eventId: 'bd1-ev',
      hints: [{ text: 'Оденься удобно, будем много смеяться', at: new Date(Date.now() - 3600000).toISOString() }, { text: 'Возьми с собой аппетит 😋', at: `${addDays(t, 1)}T19:00:00` }] }],
    blindSecrets: [],
    game: defaultGame(),
    periods: [
      { id: 'pr1', start: addDays(t, -60), end: addDays(t, -55) },
      { id: 'pr2', start: addDays(t, -32), end: addDays(t, -27) },
      { id: 'pr3', start: addDays(t, -4), end: addDays(t, 1) },
    ],
    cycleLength: 28,
    periodLength: 5,
  }
}
