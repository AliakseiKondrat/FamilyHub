import type { Lang } from '../types'

/*
 * What the mascot says in its room, about what is happening there right now.
 * The same rules as in voice.ts: warm, short, no guilt, nothing that assumes the reader's gender.
 *
 * One line per animal, parts split by «|»:
 *   touched on its way ×3 | petted again and again ×2 | called to a spot | came there | off for a walk ×1
 */
export type RoomLine = 'caught' | 'lots' | 'called' | 'came' | 'walk'
const AT: Record<RoomLine, [number, number]> = { caught: [0, 3], lots: [3, 5], called: [5, 6], came: [6, 7], walk: [7, 8] }
export const ROOM_PARTS = 8

const RU: Record<string, string> = {
  fox: 'Ой! Поймали за хвост!|Как подкрались! Учту на будущее.|Стою, стою. Лапы вверх!|Всё, теперь мы одна стая.|У меня сейчас хвост закружится!|Бегу! Самой короткой тропкой.|Уже тут. Что нашли?|Обойду владения, всё обнюхаю.',
  cat: 'Мряу! Предупреждать надо.|Шерсть дыбом. Сейчас пригладится.|Так и было задумано, если что.|Ладно, гладьте, раз начали.|Мурчатель включён на полную.|Приду. Потому что мне туда и надо.|Это место тёплое? Проверю.|Обход. Никому не мешать.',
  dog: 'О! Это вы! Это точно вы!|Я бежал, а тут рука! Счастье!|Играем?! Уже играем?!|Ещё! И за другим ухом! И там!|Сейчас взлечу, хвост как винт!|Зовут! Меня зовут! Мчусь!|Где палка? Здесь была палка?|Побегу посмотрю, а потом обратно!',
  rabbit: 'Ап! Подпрыгнул до потолка!|Сердечко тук-тук-тук. Это вы!|Уф, думал, морковка упала.|От такого уши завязываются бантиком!|Лапка сама стучит от счастья!|Три прыжка, и я у вас!|Скачу! Не моргайте!|Попрыгаю, ноги затекли.',
  bear: 'Ого. Встал во весь рост, а это вы.|Рр… Ой, свои.|Чуть мёд не уронил.|Ещё немного, и я лягу пузом вверх.|Медвежье сердце растаяло.|Иду, иду. Половицы, держитесь.|Тут, значит, хорошо? Проверим.|Пройдусь, косточки разомну.',
  panda: 'Кувырк! Тормоза не придумали.|Качусь мимо, а тут вы.|Ой, где верх, где низ?|Меня можно гладить с любой стороны.|Круглею от удовольствия.|Прикатился. Зачем ходить?|Качусь! Освободите коврик!|Перекачусь туда, там мягче.',
  penguin: 'Прошу прощения! Меня окликнули?|Едва не поскользнулся. С достоинством.|Фрак помялся, но я рад.|Протокол нежности превышен вдвое!|Позвольте покраснеть.|Следую в указанную точку.|Прибыл. Можно открывать приём.|Небольшой променад перед ужином.',
  hedgehog: 'Пф! Свернулся! А, это вы…|Ой, иголки сами, честно.|Я тут топал, топал… и вот.|Все иголки мягкие стали.|Фырчу. По-доброму.|Топ-топ-топ, бегу.|Здесь есть листик? Нету? И так хорошо.|Шуршу по делам, скоро буду.',
  koala: 'М-м? А, обниматься. Это я сразу.|Полз к вам, а вы уже тут.|Рука! Лучшая ветка!|Цепляюсь. Дальше только вместе.|Усну прямо на ладони.|Ползу… Подержите мне место.|Уже почти… Обниму на месте.|Поищу ветку поудобнее.',
  owl: 'Уху! Кто здесь? А, вы.|Распушилась от неожиданности.|Я покачиваюсь, это помогает думать.|Перо к перу. Как хорошо.|Мудрость кончилась, осталась нежность.|Иду вразвалку, зато верно.|Интересная точка. Изучу.|Пройдусь, обдумаю одну мысль.',
  sloth: 'А? Что?.. Ой… испугался… через минуту.|Я вскочил. Просто незаметно.|Только разогнался…|Гладьте, гладьте… я никуда…|Самый быстрый рекорд счастья.|Выползаю. Ждите к весне. Шучу.|Дополз! Кажется, вчера вышел.|Поползу… Туда… Наверное…',
  turtle: 'Хоп, я в домике! А, это вы.|Панцирь закрылся сам. Привычка.|Не гоните, я и так почти бегу.|За сто лет так не гладили.|Выйду из панциря весь, ради вас.|Дойду. Вопрос только когда.|Вот и финиш. Кто второй?|Пойду. К вечеру вернусь.',
  flamingo: 'Ах! Чуть вторую ногу не опустил!|Такой выход испортили! Прощаю.|Перья! Осторожно, перья!|Розовею. Дальше некуда.|Ещё немного, и начнётся балет.|Плыву к вам на носочках.|Свет здесь лучше. Одобряю.|Пройдусь. Пусть все посмотрят.',
  octopus: 'Ой! Все восемь споткнулись!|Чернила! Нет, обошлось.|Какой рукой помахать?|Считаю поглаживания. Рук не хватает!|Три сердца, и все стучат.|Шлёп-шлёп-шлёп, уже плыву.|Присосался. Место отличное.|Разомну щупальца, все по очереди.',
  lion: 'Р-Р-Р! Ой. Простите, это вы.|Кто посмел?.. А, вам можно.|Гривой тряхнул, чтобы красиво.|Корона съехала. И пусть.|Царь зверей мурлычет. Тс-с.|Иду, ибо сам так решил.|Эти земли теперь тоже наши.|Обхожу владения.',
  unicorn: 'Ой! Искра проскочила!|Взлетел от неожиданности!|Копытца запутались в радуге.|Сейчас рассыплюсь блёстками!|Рог мигает. Это восторг!|Цок-цок, лечу на зов!|Здесь вырастет что-то чудесное.|Поскачу, оставлю дорожку из звёзд.',
  whale: 'У-ух! Всплыл с размаху.|Волна вышла большая. Простите коврик.|Плыл, задумался…|Тёплое течение. Не уходите.|Пою вам на самой низкой ноте.|Плыву… Подвиньте берег.|Хорошая глубина. Остаюсь.|Проплыву круг, послушаю тишину.',
  dragon: 'ПФФ! Простите, дым от испуга.|Осторожно, на взлёте!|Крылья сложил. Слушаю.|Чешуя горит от нежности. Не буквально.|Сдаюсь в добровольный плен.|Лечу! Пригните люстру!|Приземлился. Ничего не поджёг.|Облечу замок, проверю башни.',
  parrot: 'Кар-раул! А, свои! Свои!|Полундра! Щекочут!|Перо уронил! Перо!|Чешите! Чешите! Повторяю: чешите!|Пиастры не надо, гладьте!|Прыг, прыг, к новым берегам!|Земля! Вижу землю! И вас!|Осмотрю остров! Весь остров!',
  camel: 'Стоп, караван. Кто звал?|Колени вздрогнули. Встал, как видите.|Задумался о море. Из воды.|Гладьте, у меня запас на две недели.|Горбы потеплели. Оба.|Иду. Пустыня учит терпению.|Оазис? Нет, но компания хорошая.|Пройдусь до бархана и обратно.',
  kangaroo: 'Оп-па! Чуть вас не перепрыгнул!|Стойка! А, это друзья.|Хвост затормозил, я нет.|Ещё, и я пробью потолок!|В сумке уже жарко от нежности.|Один прыжок, и я здесь!|Допрыгал! Засекали?|Разминка! Прыг туда, прыг сюда.',
  snowman: 'Ух! Нос чуть не отпал!|Вздрогнул, снежинки посыпались.|Качусь, качусь… стоп.|Пара капель. Это от счастья.|Согреюсь, и ладно. Слепите заново.|Скользну к вам, дорожка есть!|Здесь не дует? Жаль!|Прокачусь, пока не подтаял.',
  deer: 'Фыр! Копыта в разные стороны!|Уши торчком, нос горит.|Не заметил вас за рогами.|Бубенец сейчас отвалится от радости!|Можно ещё? До Рождества далеко.|Скачу! Дорогу освещаю сам.|По вашим следам, прямо сюда.|Проверю, где тут мох.',
  hamster: 'Пи! Замер! Меня тут нет!|Бежал, бежал, и ладонь!|Уф! Чуть щёки не рассыпал.|Становлюсь лужицей. Пушистой.|Щёчки отдельно, пузико отдельно!|Мчусь! Только семечку подберу!|Добежал! Где награда?|Круг по комнате, и ещё один!',
  raccoon: 'Лапы вверх! Я просто смотрел.|Крадусь… эй, меня видно?|Это само в лапы прилипло!|Чешите маску, она настоящая.|Сдаю все блестяшки. За ласку.|Ползу, ползу, не шумите.|Так, что здесь плохо лежит?|Прокрадусь вдоль стены…',
  axolotl: 'Бульк! Перевернулся!|Плыву, улыбаюсь, а тут вы!|Ой, пузырь лопнул. Смешно.|Перебираю лапками от счастья!|Растягиваюсь в улыбке до хвоста.|Плыву, только без волн!|Тут мягкая водичка. Нравится.|Поплаваю туда-сюда, подумаю ни о чём.',
  moonfox: 'Ах… Вспышка. Это была я.|Тише. Вы коснулись лунного света.|Я парила. Почти не касаясь пола.|Во мне зажглось ещё одно созвездие.|Останусь до рассвета. Гладьте.|Скольжу к вам по лучу.|Здесь будет светло и ночью.|Пройду, где лежит лунный свет.',
}
const EN: Record<string, string> = {
  fox: "Oh! Caught by the tail!|How you sneaked up! Noted.|Standing still. Paws up!|That's it, we're one pack now.|My tail is about to spin!|Running! By the shortest trail.|Here already. What did you find?|A round of my land, sniffing it all.",
  cat: "Mrow! A warning would be nice.|Fur on end. It will settle.|That was planned, by the way.|Fine, pet me, since you started.|Purr engine at full power.|Coming. I was going there anyway.|Is this spot warm? I'll check.|Patrol. Do not disturb.",
  dog: "Oh! It's you! It's really you!|I ran and there's a hand! Joy!|Playing?! Are we playing now?!|More! The other ear! And there!|I'll take off, my tail's a rotor!|They call! They call me! Coming!|Where's the stick? Was there one?|I'll run, look, and run back!",
  rabbit: "Hup! Jumped to the ceiling!|Heart goes thump-thump. It's you!|Phew, I thought a carrot fell.|My ears are tying into a bow!|My paw drums all by itself!|Three hops and I'm yours!|Hopping! Don't blink!|A few hops, my legs fell asleep.",
  bear: "Whoa. Stood right up, and it's you.|Grr… Oh, friends.|Nearly dropped the honey.|A bit more and I'm belly up.|The bear's heart has melted.|Coming. Floorboards, hold on.|So it's nice here? Let's see.|A stroll, to stretch my bones.",
  panda: "Tumble! Nobody invented brakes.|Rolling past, and here you are.|Oh, which way is up?|You can pet me from any side.|Getting rounder with pleasure.|Rolled in. Why walk?|Rolling! Clear the rug!|I'll roll over there, it's softer.",
  penguin: "I beg your pardon! You called?|Almost slipped. With dignity.|The tailcoat creased, but I'm glad.|Tenderness exceeds the protocol!|Allow me to blush.|Proceeding to the given point.|Arrived. The reception may begin.|A small promenade before dinner.",
  hedgehog: "Pff! Curled up! Ah, it's you…|Oh, the quills did it, honest.|I was pattering along… and then.|All my quills went soft.|I'm huffing. The kind way.|Patter-patter, on my way.|Is there a leaf? No? Still nice.|Rustling off on business, back soon.",
  koala: "Mm? Oh, hugs. Right away.|I was crawling to you. Here you are.|A hand! The best branch!|Holding on. We go together now.|I'll fall asleep in your palm.|Crawling… Save me a place.|Nearly there… Hugs on arrival.|Looking for a comfier branch.",
  owl: "Hoo! Who's there? Ah, you.|I fluffed up with surprise.|I sway, it helps me think.|Feather to feather. So nice.|Out of wisdom, only tenderness left.|I waddle, but I get there.|An interesting spot. I'll study it.|A walk, to think one thought through.",
  sloth: "Huh? What?.. Oh… a scare… in a minute.|I did jump up. You just missed it.|I was just picking up speed…|Go on, go on… I'm not leaving…|My fastest happiness ever.|Setting off. See you in spring. Joke.|Made it! I left yesterday, I think.|I'll crawl… There… Probably…",
  turtle: "Hop, in my house! Ah, it's you.|The shell shut itself. A habit.|Don't rush me, I'm nearly running.|A hundred years, never petted so.|I'll come all the way out, for you.|I'll get there. The question is when.|The finish line. Who's second?|I'm off. Back by evening.",
  flamingo: "Ah! Nearly put my other leg down!|You spoiled my entrance! Forgiven.|Feathers! Careful, feathers!|My pink has reached its limit.|One more and there'll be ballet.|Floating to you on tiptoe.|The light is better here. I approve.|A walk. Let everyone look.",
  octopus: "Oh! All eight tripped!|Ink! No, false alarm.|Which arm shall I wave?|Counting strokes. Not enough arms!|Three hearts, all of them racing.|Splat-splat-splat, on my way.|Stuck here. A great spot.|Stretching my arms, one by one.",
  lion: "ROAR! Oh. Sorry, it's you.|Who dares?.. Ah, you may.|I shook my mane, for the look.|My crown slipped. Let it.|The king of beasts purrs. Shh.|I come because I decided to.|These lands are ours now too.|Walking round my realm.",
  unicorn: "Oh! A spark jumped!|I took off with surprise!|My hooves tangled in a rainbow.|I'll burst into glitter now!|My horn is blinking. It's delight!|Clip-clop, flying to your call!|Something lovely will grow here.|Off I trot, leaving a trail of stars.",
  whale: "Whoosh! Surfaced too fast.|That was a big wave. Sorry, rug.|I was swimming, lost in thought…|A warm current. Don't go.|Singing you my lowest note.|Swimming… Move the shore a bit.|A good depth. I'll stay.|One lap, to listen to the quiet.",
  dragon: "PFFF! Sorry, startled smoke.|Careful, taking off!|Wings folded. I'm listening.|My scales burn. Not literally.|I surrender of my own free will.|Flying! Duck the chandelier!|Landed. Nothing is on fire.|A flight round the castle towers.",
  parrot: "Alar-r-rm! Ah, friends! Friends!|All hands! They tickle!|Dropped a feather! A feather!|Scratch! Scratch! I repeat: scratch!|Keep the gold, just pet me!|Hop, hop, to new shores!|Land! I see land! And you!|Inspecting the island! All of it!",
  camel: "Halt, caravan. Who called?|My knees jumped. I stood up, see.|I was dreaming of a sea. With water.|Pet on, I store it for two weeks.|My humps warmed up. Both.|Coming. The desert teaches patience.|An oasis? No, but good company.|To the dune and back.",
  kangaroo: "Whoops! Nearly jumped over you!|Guard up! Ah, it's friends.|My tail braked, I didn't.|More, and I'll hit the ceiling!|The pouch is hot with tenderness.|One leap and I'm here!|Landed! Did you time it?|Warm-up! Hop there, hop here.",
  snowman: "Ooh! My nose nearly fell off!|I jumped, snowflakes flew.|Sliding, sliding… stop.|A few drops. That's happiness.|If I melt, just build me again.|Sliding over, there's a path!|No draught here? Pity!|A little slide while I'm still solid.",
  deer: "Snort! Hooves went everywhere!|Ears up, nose glowing.|I didn't see you past my antlers.|My bell will fall off with joy!|Again? Christmas is far away.|Galloping! I light my own way.|In your tracks, right to this spot.|Checking where the moss is.",
  hamster: "Eek! Frozen! I'm not here!|I ran and ran, and here's a palm!|Phew! Nearly spilled my cheeks.|Turning into a puddle. A fluffy one.|Cheeks one way, tummy the other!|Dashing! Just let me grab a seed!|Made it! Where's my prize?|One lap of the room, then another!",
  raccoon: "Paws up! I was only looking.|Sneaking… hey, can you see me?|It just stuck to my paws!|Scratch the mask, it's a real one.|I give up my trinkets. For cuddles.|Creeping, creeping, keep it quiet.|Now, what's lying around here?|I'll slink along the wall…",
  axolotl: "Bloop! Turned upside down!|Swimming, smiling, and here's you!|Oh, a bubble popped. Funny.|Paddling my paws with happiness!|My smile stretches to the tail.|Swimming over, no waves!|Soft water here. I like it.|To and fro, thinking of nothing.",
  moonfox: "Ah… A flash. That was me.|Hush. You touched the moonlight.|I was floating, just off the floor.|One more constellation lit up in me.|I'll stay till dawn. Pet on.|Gliding to you along a ray.|It will be bright here at night too.|I'll walk where the moonlight lies.",
}
export const ROOMED = { ru: RU, en: EN }

/** Every line this animal has for what is happening in the room; none in languages it does not speak. */
export function roomLines(kind: string, what: RoomLine, lang: Lang): string[] {
  const parts = (lang === 'ru' ? RU : lang === 'en' ? EN : {} as Record<string, string>)[kind]?.split('|')
  return parts ? parts.slice(...AT[what]) : []
}
