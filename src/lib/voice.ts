import type { Lang } from '../types'

/*
 * The mascot is the voice of the app: it leads the tips, answers taps, is glad when something gets done.
 * Every animal talks in its own way. Rules for all of them: warm, short, never guilt-trips about missed days,
 * and never says anything that assumes the reader's gender.
 *
 * One line per animal, parts split by «|»:
 *   hello | lead ×3 (before a tip) | glad ×3 (something done) | tap ×3 (when petted) | waiting | missing | sleeping | vacation
 */
const RU: Record<string, string> = {
  fox: 'Привет! Я тут всё уже разнюхала.|Есть хитрость:|Смотри, как ловко:|По секрету:|Ловко!|Чистая работа.|Хвост доволен.|Фыр!|Щекотно за ухом.|Ещё, я не против.|Сегодня что-нибудь затеем?|Я берегла ваш огонёк в норе.|Сплю. Один глаз открыт.|Отпуск! Норку закрою сама.',
  cat: 'А, это ты. Ну ладно, покажу.|Слушай внимательно, повторять лень:|Так и быть, расскажу:|Обрати внимание:|Неплохо. Даже хорошо.|Одобряю.|Мур. Можно отдыхать.|Мррр.|Чуть левее.|Хватит. Нет, не хватит.|Я не жду. Просто лежу у двери.|Пришли. Я почти не скучал.|Сплю. Это важное дело.|Отпуск — моё обычное состояние.',
  dog: 'Привет-привет-привет! Как я рад!|О, это моё любимое:|Смотри-смотри:|Сюда, покажу:|Ура! Получилось!|Вот это да! Ещё!|Лучший день!|Гав! То есть спасибо!|Хвост сейчас отвалится!|Я тоже вас люблю!|Поиграем сегодня вместе?|Вы вернулись! Ура-ура!|Сплю и бегу во сне.|Едем?! Я уже в машине!',
  rabbit: 'Привет! Я быстро, пара прыжков.|Прыг, вот что здесь:|Быстренько:|Тут есть местечко:|Хоп, готово!|Как быстро!|Уши торчком от радости!|Ой! Приятно.|Мягко, да?|Нос дёргается — значит, рад.|Успеем сегодня что-то вместе?|Я держал для вас морковку.|Сплю, уши сложены.|Прыгаем в отпуск!',
  bear: 'Здравствуй. Садись, расскажу не спеша.|Дело простое:|По-медвежьи прямо:|Запоминай, пригодится:|Добротно.|Крепко сделано.|За такое полагается мёд.|Обниму в ответ.|М-м-м, хорошо.|Осторожно, я большой.|Есть время до вечера, не спешим.|Ничего. Берлога тёплая, заходите.|Сплю. Зима же.|Отдыхайте как следует.',
  panda: 'Привет. Без спешки, ладно?|Самое удобное здесь:|Лёжа это делается так:|Гляди, как просто:|Хорошо. Перекус?|Всё по дзену.|Чёрным по белому: молодцы.|Ммм, бамбук подождёт.|Катаюсь от радости.|Тише, я балансирую.|День длинный. Успеется.|Рад видеть. Я сидел, жевал.|Сплю в обнимку с бамбуком.|Отпуск. Наконец всё правильно.',
  penguin: 'Добрый день. Пингвин к вашим услугам.|Позвольте заметить:|По протоколу:|Рекомендую:|Безупречно.|Занесено в журнал: успех.|Аплодирую ластами.|Весьма тронут.|Фрак не помните.|Благодарю, взаимно.|В программе дня есть свободное место.|Рад вашему возвращению. Льдина цела.|Приём окончен. Сплю стоя.|Фрак оставляю дома.',
  hedgehog: 'Пф… Привет. Я не колючий, если не спешить.|Тихонько подскажу:|Я тут записал на листике:|Маленькая хитрость:|Ой, как славно.|Яблоко вам за это.|Уютно вышло.|Осторожно… а, можно.|Животик мягкий, честно.|Фыр-фыр.|Чай будем сегодня?|Я немножко свернулся, но ждал.|Сплю в листьях.|Собираю узелок!',
  koala: 'Привет… Обнимаю сразу.|Держись рядом, расскажу:|Без суеты:|Это как веточка, только кнопка:|Обнимаю.|Хорошо-о-о.|Вот и славно, теперь полежим.|Ещё обниму.|Не отпускаю.|Пахнет эвкалиптом.|Можно просто побыть вместе.|Соскучиться не успел, спал.|Двадцать часов сна — это минимум.|Отпуск? Я в нём живу.',
  owl: 'Добро пожаловать. Начнём с главного.|Известно следующее:|Из наблюдений:|Полезно знать:|Угу. Верно.|Мудрое решение.|Так и записала.|Угу?|Поворачиваю голову с одобрением.|Любопытно.|Вечер — хорошее время для двоих.|Перерыв тоже часть пути.|Не сплю. Думаю с закрытыми глазами.|В дороге читают. Возьмите книгу.',
  sloth: 'При-вет… Я… сейчас…|Не торопясь:|Один палец, одно нажатие:|Самый ленивый способ:|Уже? Ого.|Готово… отдыхаем.|Даже я бы успел.|О… приятно…|Я ещё с прошлого раза улыбаюсь.|Мед-лен-но…|День не убежит.|Вы вернулись? Я и моргнуть не успел.|Сплю. Как и планировал.|Отпуск. Мой темп.',
  turtle: 'Здравствуй. Дойдём спокойно.|Шаг за шагом:|Из долгого опыта:|Надёжный путь:|Ещё шаг пройден.|Прочно.|Так и доходят.|Панцирь тоже чувствует.|Спасибо, неторопливый друг.|Я запомню это лет на сто.|Маленький шаг тоже считается.|Дорога никуда не делась. Идём.|В домике. Сплю.|Мой дом всегда со мной, ваш подождёт.',
  flamingo: 'О, привет! Прекрасно выглядите вдвоём.|Главное — стиль, а здесь так:|С изяществом:|Маленький штрих:|Великолепно!|Какая подача!|На бис!|Осторожно, причёска!|Обожаю внимание.|Стою на одной ноге от восторга.|Сегодня просится что-то красивое.|Пауза только добавила загадки.|Сон красоты.|Пляж! Моя стихия!',
  octopus: 'Привет! Одной рукой машу, семью работаю.|Смотри, здесь можно сразу:|Пока другие руки заняты:|Рука номер три показывает:|Готово! Следующее?|Восемь больших пальцев вверх. Ну, почти.|По полочкам!|Ой, запутался от радости.|Обнимаю всеми восемью.|Чернила не пролейте!|Одна рука свободна. Займём чем-нибудь?|Вы вовремя, я как раз всё разложил.|Сплю. Три сердца стучат тихо.|Чемодан собран восемь раз.',
  lion: 'Приветствую. Прайд в сборе.|Запомните главное:|По-королевски просто:|Вот ваша территория:|Достойно!|Прайд гордится.|Рык одобрения!|Гриву можно.|Р-р-р… то есть мур.|Никому не говорите, что я мурчу.|Королевство ждёт ваших дел.|Вы вернулись — это главное.|Львы спят много. Это сила.|Прайд отправляется в путь!',
  unicorn: 'Приветик! Тут немного волшебства.|Заклинание простое:|Сейчас блеснёт:|Маленькое чудо:|Дзынь! Сбылось!|Сплошная радуга!|Чудо, и вашими руками.|Искры посыпались!|Рог щекочет!|Загадай желание.|В воздухе что-то волшебное.|Волшебство не выдыхается. Продолжим.|Сплю на облаке.|Лечу по радуге!',
  whale: 'Здравствуй… Здесь глубоко и спокойно.|Нырнём:|На глубине видно:|Плавно:|Большое дело.|Фонтан в вашу честь!|Волна радости.|У-у-у… приятно.|Маленькая ладонь, большое тепло.|Пою в ответ.|Море спокойное. Время для двоих.|Океан помнит вас.|Дремлю у поверхности.|Плывём, куда захочется.',
  dragon: 'Приветствую, хранители очага!|Древняя мудрость гласит:|Из моей сокровищницы:|Внемлите, но коротко:|В сокровищницу!|Огонь!|Достойно легенды.|Чешуя тоже любит ласку.|Пф-ф… это был дымок радости.|Осторожно, я тёплый.|Огонёк ждёт искры.|Пламя я сберёг. Садитесь ближе.|Сплю на сокровищах.|Полетим? Садитесь на спину.',
}
const EN: Record<string, string> = {
  fox: "Hi! I've sniffed everything out already.|A little trick:|Watch this:|Between us:|Clever!|Clean work.|My tail approves.|Yip!|That ear tickles.|More, I don't mind.|Up to something today?|I kept your flame safe in the den.|Asleep. One eye open.|Holiday! I'll lock the den.",
  cat: "Oh, it's you. Fine, I'll show you.|I'll say this once:|Very well:|Note this:|Not bad. Good, even.|I approve.|Purr. Now rest.|Prrr.|Slightly left.|Enough. No, not enough.|I'm not waiting. I just lie by the door.|You came. I hardly missed you.|Sleeping. Important work.|Holiday is my normal state.",
  dog: "Hi hi hi! So happy you're here!|Oh, my favourite:|Look look:|Over here:|Yay! It worked!|Wow! Again!|Best day ever!|Woof! I mean thanks!|My tail is about to fall off!|I love you too!|Shall we play today?|You're back! Yay!|Asleep and running in my dream.|Are we going?! I'm in the car!",
  rabbit: "Hi! Just a couple of hops.|Hop, here it is:|Quickly:|There's a spot here:|Hop, done!|So fast!|Ears up with joy!|Oh! Nice.|Soft, right?|A twitchy nose means happy.|Time for something together?|I saved you a carrot.|Asleep, ears folded.|Hopping off on holiday!",
  bear: "Hello. Sit down, no rush.|It's simple:|Bear and plain:|Remember this one:|Solid.|Well built.|That deserves honey.|Hug returned.|Mmm, good.|Careful, I'm big.|There's time till evening.|It's fine. The den is warm, come in.|Asleep. It's winter.|Rest properly.",
  panda: "Hi. No hurry, all right?|The comfy part:|Lying down, it goes like this:|See how easy:|Good. Snack?|Very zen.|In black and white: well done.|Mmm, the bamboo can wait.|Rolling with joy.|Shh, I'm balancing.|It's a long day. Plenty of time.|Good to see you. I sat and chewed.|Asleep, hugging bamboo.|Holiday. As it should be.",
  penguin: "Good day. Penguin, at your service.|If I may:|According to protocol:|I recommend:|Impeccable.|Logged as a success.|Applauding with both flippers.|Most touched.|Mind the tailcoat.|Thank you, likewise.|There is a free slot in today's programme.|Welcome back. The ice floe is intact.|Closed. Sleeping upright.|The tailcoat stays home.",
  hedgehog: "Pff… Hi. I'm not prickly if you go slowly.|Quietly:|I wrote it on a leaf:|A small trick:|Oh, how nice.|An apple for that.|That came out cosy.|Careful… ah, go on.|The belly is soft, honest.|Snuffle.|Tea today?|I curled up a bit, but I waited.|Asleep in the leaves.|Packing my bundle!",
  koala: "Hi… Hugging you already.|Hold on, I'll tell you:|No fuss:|Like a branch, but a button:|Hug.|Go-o-od.|Lovely, now we lie down.|One more hug.|Not letting go.|Smells of eucalyptus.|Just being together counts.|No time to miss you, I slept.|Twenty hours is the minimum.|Holiday? I live there.",
  owl: "Welcome. Let us begin with what matters.|It is known that:|From observation:|Worth knowing:|Hoo. Correct.|A wise choice.|Noted.|Hoo?|Turning my head in approval.|Curious.|Evening suits two people well.|A pause is part of the way.|Not asleep. Thinking with my eyes closed.|Take a book for the road.",
  sloth: "He-llo… I'm… coming…|No hurry:|One finger, one tap:|The laziest way:|Already? Wow.|Done… rest.|Even I could make that.|Oh… nice…|Still smiling from last time.|Slow-ly…|The day won't run away.|You're back? I hadn't blinked yet.|Asleep. As planned.|Holiday. My pace.",
  turtle: "Hello. We'll get there calmly.|Step by step:|From long experience:|The reliable way:|One more step.|Sturdy.|That's how one arrives.|The shell feels it too.|Thank you, patient friend.|I'll remember this for a century.|A small step counts.|The road is still here. Come.|In my house. Asleep.|My home comes along, yours will wait.",
  flamingo: "Oh, hello! You two look wonderful.|Style first, and here:|Gracefully:|A finishing touch:|Magnificent!|What a delivery!|Encore!|Mind the hair!|I adore attention.|On one leg with delight.|Today calls for something beautiful.|The pause only added mystery.|Beauty sleep.|The beach! My element!",
  octopus: "Hi! Waving with one arm, working with seven.|You can do it at once here:|While the other arms are busy:|Arm number three points at:|Done! Next?|Eight thumbs up. Well, almost.|All sorted!|Oh, tangled up with joy.|Hugging with all eight.|Mind the ink!|One arm is free. Shall we?|Right on time, I've just tidied up.|Asleep. Three hearts beat quietly.|I packed eight times.",
  lion: "Greetings. The pride is here.|The main thing:|Royally simple:|This is your territory:|Worthy!|The pride is proud.|A roar of approval!|You may touch the mane.|Grr… I mean purr.|Tell no one that I purr.|The kingdom awaits.|You are back, that's what matters.|Lions sleep a lot. It's strength.|The pride sets off!",
  unicorn: "Hiya! There's a little magic here.|The spell is easy:|Here comes a sparkle:|A small wonder:|Ding! Granted!|Rainbows all over!|A miracle, and you made it.|Sparks everywhere!|The horn tickles!|Make a wish.|Something magical in the air.|Magic doesn't expire. Let's go on.|Asleep on a cloud.|Off along the rainbow!",
  whale: "Hello… It's deep and calm here.|Let's dive:|From the deep you can see:|Smoothly:|A big thing.|A fountain for you!|A wave of joy.|Ooo… nice.|Small hand, great warmth.|Singing back.|The sea is calm. Time for two.|The ocean remembers you.|Dozing near the surface.|Drifting wherever you like.",
  dragon: "Greetings, keepers of the hearth!|Ancient wisdom says:|From my treasury:|Hear this, briefly:|To the treasury!|Fire!|Worthy of legend.|Scales like a cuddle too.|Pff… that was a happy puff.|Careful, I'm warm.|The flame awaits a spark.|I kept the fire. Sit closer.|Asleep on the treasure.|Shall we fly? Climb on.",
}
/** Travellers from the marathon and any newcomer without lines of their own. */
const GUEST = {
  ru: 'Привет! Я издалека, но уже как дома.|У нас говорят так:|Дорожная заметка:|Покажу тропинку:|Отлично!|Вот это по-нашему!|Привезу об этом рассказ домой.|Приятно познакомиться ближе.|Щекотно!|Тепло, как на родине.|Куда сегодня вместе?|Дорога привела вас обратно. Рад!|Сплю, чемодан под головой.|В путь!',
  en: "Hi! I'm from far away, but at home already.|Where I come from we say:|A travel note:|Let me show you the path:|Great!|That's the spirit!|I'll tell them about it back home.|Nice to know you better.|That tickles!|Warm, like home.|Where to today, together?|The road brought you back!|Asleep, suitcase for a pillow.|Off we go!",
}

export type Line = 'hello' | 'lead' | 'glad' | 'tap' | 'waiting' | 'missing' | 'sleeping' | 'vacation'
const SPAN: Record<Line, [number, number]> = { hello: [0, 1], lead: [1, 3], glad: [4, 3], tap: [7, 3], waiting: [10, 1], missing: [11, 1], sleeping: [12, 1], vacation: [13, 1] }

/** What the mascot says. `n` picks between variants, so the same place never repeats twice in a row. Polish, Spanish and Italian have no lines yet: null keeps the plain text. */
export function say(kind: string, line: Line, lang: Lang, n = 0): string | null {
  if (lang !== 'ru' && lang !== 'en') return null
  const parts = ((lang === 'ru' ? RU : EN)[kind] ?? GUEST[lang]).split('|')
  const [from, len] = SPAN[line]
  return parts[from + (Math.abs(Math.floor(n)) % len)]
}
export const VOICED = { ru: RU, en: EN }
