export function initInteractiveWorldMap() {
var __globalListeners = [];
var __docAdd = document.addEventListener.bind(document);
var __winAdd = window.addEventListener.bind(window);
document.addEventListener = function(type, fn, opts){ __globalListeners.push([document, type, fn, opts]); return __docAdd(type, fn, opts); };
window.addEventListener = function(type, fn, opts){ __globalListeners.push([window, type, fn, opts]); return __winAdd(type, fn, opts); };

"use strict";
/* ================================================================
   КАРТА МИРА AVOTU — ЕДИНЫЙ МАСТЕР-ХОЛСТ (образец: карта WoW).
   Мировой вид строится ТОЛЬКО на world-map-master-v9.png
   (7314×4114): в холст в исходном разрешении вклеен новый тайл
   Агдаша — величественная крепость-столица огненных эльфов с
   королевским дворцом и обсидиановым шпилем (область мира
   x 30–58%, y 58–98%); метки Агдаша стоят на измеренных точках
   этого тайла, тронный зал — на самом дворце. Зум — непрерывный
   по одному холсту, от всего мира до улиц (100–800%), география
   не меняется, отдельных видов-уровней для зума НЕТ. Подписи и
   точки проявляются слоями по масштабу: мир → земли → места →
   улицы. ВСЕ известные локации кликабельны: карточка места
   показывает каноничное описание и вид места (тронный зал,
   арена изнутри, Гильдия Механиков, концепты архитектуры рас).
   Кнопки регионов и карточки мест — быстрые перелёты камеры по
   тому же холсту. Координаты точек — в % от холста.
   Расширение: холст достраивается полосами на север и юг,
   точки и регионы заданы в процентах.
   ================================================================ */
/* На холсте лежит отображаемая копия мастера в ПОЛНОМ разрешении
   7314×4114 (JPEG q90 — PNG на 43 МБ просмотрщик не отдаёт);
   PNG-оригинал без пересжатия открывает кнопка «Оригинал». */
var IMG_WORLD = { src:"/map-assets/world-map-master-v9.svg", w:7314, h:4114 };
var IMG_ORIGINAL = "/map-assets/world-map-original.html";

/* ---------- Значки категорий ---------- */
var ICONS = {
  city:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 21 V10 h4 V5 h4 v5 h3 V8 h5 v13 Z"/><path d="M10 21 v-4 a2 2 0 0 1 4 0 v4"/></svg>',
  tower:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M9 21 V8 a3 3 0 0 1 6 0 v13"/><path d="M6 21 h12"/><circle cx="12" cy="5" r="1.6" fill="currentColor"/></svg>',
  tent:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 4 L22 20 H2 Z"/><path d="M12 12 L16.5 20 h-9 Z"/></svg>',
  portal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3 a9 9 0 1 1 -9 9 a7 7 0 1 0 7 -7 a5 5 0 1 1 -5 5"/></svg>',
  ruin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 20 L6 9 l5 3 -1 8 Z M13 20 l1 -9 6 3 -1 6 Z"/><path d="M3 20 h18"/></svg>',
  horde:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 20 C4 13 8 10 9 5 c2 3 3 4 3 7 1 -2 1 -4 0 -6 4 2 7 6 7 10 a7 6 0 0 1 -14 0 Z"/></svg>',
  leaf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 19 C5 9 12 4 20 4 c0 8 -5 15 -15 15 Z"/><path d="M5 19 C8 14 12 10 17 7"/></svg>',
  wave:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2 9 q3.5 -4 7 0 q3.5 4 7 0 q3 -3.5 6 -1 M2 16 q3.5 -4 7 0 q3.5 4 7 0 q3 -3.5 6 -1"/></svg>',
  beast:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M3 16 q3 -5 6 -1 q3 -4 6 0 q3 -4 6 0"/><circle cx="6" cy="8" r="1.4" fill="currentColor"/><path d="M4 10 l-2 -3 M8 10 l1 -4"/></svg>'
};
var CATS = {
  city:  { label:"Выживший город", icon:"city" },
  portal:{ label:"Портал", icon:"portal" },
  ruin:  { label:"Руины", icon:"ruin" },
  horde: { label:"Земли орд", icon:"horde" },
  nature:{ label:"Природа", icon:"leaf" },
  future:{ label:"Будущее поселение", icon:null }
};

/* ---------- Каталог мест (мировые записи) ---------- */
var PL = {
  garland:{ name:"Гарланд", cat:"city", icon:"city", type:"Государство ледяных эльфов", img:"/map-assets/place-garland-time-hall.svg",
    desc:"Цитадель ледяных эльфов в самых дальних морозных землях: бледно-голубой кристалл и белый камень, готические шпили, выросшие прямо из ледника, полупрозрачные стены, сквозь которые проходит свет, и ледяные мосты над замёрзшей рекой. Государство всё ещё держится.",
    note:"В башнях и вратах Гарланда стоят кристаллы времени — крупные бледно-циановые кристаллы с мягким «замороженным» свечением. Ради них отряд идёт на север." },
  portalNE:{ name:"Гигантский портал северо-востока", cat:"horde", icon:"portal", type:"Портал и земли орд", img:"/map-assets/place-giant-portal.svg", img2:"/map-assets/place-zakhan.svg",
    desc:"Чёрный вихрь с красными молниями над погибшими землями: под ним — разрушенный мегаполис, трещины с тлеющим углем, пепельные пустоши и орды монстров вокруг.",
    note:"Так выглядит земля, где портал никто не сдержал. Здесь же, у древних разломов, держат свою войну демоны владыки Захана — чёрный хитин, врата-пасть и фиолетовый свет пустоты в швах брони и стен." },
  observatory:{ name:"Обсерватория", cat:"city", icon:"tower", type:"Башня звездочётов", img:"/map-assets/place-observatory.svg",
    desc:"Башня на скалистом холме северо-запада. Отсюда следят за небом и за всем, что меняется вокруг порталов.", note:"" },
  etcha:{ name:"Этча", cat:"city", icon:"city", type:"Город лесных эльфов", img:"/map-assets/place-etcha.svg",
    desc:"Город лесных эльфов на западе — не построенный, а выращенный: гигантские деревья, спиральные лестницы, висячие мосты, дома из живого дерева и зелёного нефрита с крышами-черепицей в форме листьев, водопады между террасами и тысячи тёплых фонарей в листве. Держится — и стоит закрытым для чужих.",
    note:"У его стен раскинулся Серый Город — тех, кого внутрь не пустили." },
  seriy:{ name:"Серый Город", cat:"city", icon:"tent", type:"Лагерь беженцев", img:"/map-assets/place-humans-frontier.svg",
    desc:"Лагерь тысяч беженцев у стен Этчи: палатки, повозки и дым множества костров. Люди здесь живут по-людски и по-военному: серый камень и тёмное дерево, дозорные, кузни и всё, что можно починить руками.",
    note:"«Город» без стен и без камня — в отличие от настоящих людских городов за стенами, с донжоном, колокольней и рынком." },
  eastCity:{ name:"Город у Восточного леса", cat:"city", icon:"city", type:"Уцелевший город", img:"/map-assets/place-east-forest-city.svg",
    desc:"Город у большого лиственного леса на востоке. Уцелел и держится — один из немногих на этом берегу.", note:"" },
  sea:{ name:"Море гидролей", cat:"nature", icon:"wave", type:"Море и его народ", img:"/map-assets/place-hydroli-sea.svg", img2:"/map-assets/place-hydroli-dome-inside.svg",
    desc:"Бирюзовое море на востоке. Под прозрачной водой стоят подводные города гидролей: купола «живого стекла» со светом внутри, башни из коралла и гигантских раковин, улицы из перламутра и светящегося планктона, мосты между куполами.",
    note:"Гидроли — прозрачный водный народ: они скользят между зданиями своих куполов вместе со скатами, медузами и косяками рыб." },
  agdash:{ name:"Агдаш", cat:"city", icon:"city", type:"Столица огненных эльфов", img:"/map-assets/place-agdash-city.svg",
    desc:"Величественная крепость-столица огненных эльфов на юге: стены из чёрного металла со светящимися оранжевыми рунами, террасы в вулканической скале, узкие высокие башни тёмно-серого камня, красные крыши и знамёна, а над всем — королевский дворец с обсидиановым шпилем и лавовыми рвами. Город держится.",
    note:"Здесь совет в тронном зале решает судьбу портала, а отряд собирается в Гарланд. Приближай карту до улиц: метки дворца, арены, рынка, Гильдии Механиков и Врат Жизни стоят на самих зданиях." },
  arena:{ name:"Арена Агдаша", cat:"portal", icon:"portal", type:"Портал под куполом", img:"/map-assets/place-arena-inside.svg",
    desc:"Арена у стен столицы: чёрный вихрь портала накрыт полупрозрачным куполом, который смены магов держат без перерыва, сменяя друг друга каждые восемь часов. Внутри, под куполом, твари убивают друг друга — и слабые воскресают сильнее, поэтому давление на купол растёт.",
    note:"Все, кто остался внутри, мертвы. Пока купол стоит — Агдаш живёт; падёт купол — начнётся бойня и падёт город." },
  gniloy:{ name:"Гнилой Лог", cat:"ruin", icon:"ruin", type:"Сожжённая деревня", img:"/map-assets/place-rotten-hollow.svg",
    desc:"Деревня на юге, которой больше нет: пепелище, обугленные остовы и тишина.", note:"Предупреждение всем, кто идёт этими землями." },
  portalSW:{ name:"Портал юго-запада", cat:"ruin", icon:"portal", type:"Руины у малого портала", img2:"/map-assets/place-steppe-portal.svg",
    desc:"Руины у малого портала на юго-западе: здесь город не выстоял.", note:"" },
  swamp:{ name:"Туманное болото", cat:"nature", icon:"leaf", type:"Болото", img:"/map-assets/place-mist-swamp.svg",
    desc:"Мёртвые деревья, туман и топи на юго-западе. Где-то в глубине — скрытое поселение на сваях.",
    note:"Чужих болото не любит, а своих прячет." },
  canyon:{ name:"Красный каньон", cat:"nature", icon:"leaf", type:"Ущелье", img:"/map-assets/place-red-canyon.svg",
    desc:"Глубокое ущелье с рекой на юго-востоке: красные скалы, красная пыль, узкие тропы над водой.", note:"" },
  portalSteppe:{ name:"Малый портал в степи", cat:"portal", icon:"portal", type:"Малый портал", img:"/map-assets/place-steppe-portal.svg",
    desc:"Один из малых порталов, открывшихся в степи. Пока мал — но порталы имеют привычку расти.", note:"" },
  portalForest:{ name:"Малый портал у Хвойного леса", cat:"portal", icon:"portal", type:"Малый портал",
    desc:"Малый портал у кромки хвойного леса, на пути отряда к Гарланду.", note:"" },
  scolopendra:{ name:"Гигантская сколопендра", cat:"nature", icon:"beast", type:"Тварь пустошей", img:"/map-assets/place-scolopendra.svg",
    desc:"Огромная сколопендра, которую картограф честно нарисовал в южной пустыне. Она там и правда живёт.",
    note:"Обходить. Далеко обходить." },
  pass:{ name:"Перевал кузнечных гор", cat:"city", icon:"tower", type:"Горный перевал", img:"/map-assets/place-mountain-pass.svg", img2:"/map-assets/place-dwarves-guild.svg",
    desc:"Дорога через хребет кузнечных гор гномов — единственный путь отряда дальше на север. Гномы живут в горе и под горой: толстый камень, огромные бронзово-железные врата на шестерённых механизмах, кузни, краны и шестерённые лифты на скалах, а энергию машинам дают портальные кристаллы с синим свечением.",
    note:"Те же гномы по замыслу совета должны выстроить вокруг портала сооружение из прочнейшего металла огромной толщины." },
  lake:{ name:"Лесное озеро", cat:"nature", icon:"wave", type:"Озеро", img:"/map-assets/place-forest-lake.svg",
    desc:"Тихое озеро в глубине хвойного леса. Вода, рыба и редкая передышка на пути.", note:"" },
  glacier:{ name:"Великий ледник", cat:"nature", icon:"leaf", type:"Ледник", img:"/map-assets/place-glacier.svg",
    desc:"Сползающий с северных гор ледник: синий лёд, трещины и холод, от которого немеют руки.", note:"" },
  lighthouse:{ name:"Маяк", cat:"city", icon:"tower", type:"Маяк", img:"/map-assets/place-lighthouse.svg",
    desc:"Маяк на западном берегу: его огонь виден кораблям и тем, кто идёт вдоль побережья.", note:"" },
  ruinedCity:{ name:"Разрушенный город", cat:"ruin", icon:"ruin", type:"Руины города", img:"/map-assets/place-ruined-city.svg",
    desc:"Город под гигантским порталом северо-востока. Его не защитили — теперь это камень, пепел и твари.", note:"" },
  stilt:{ name:"Поселение на сваях", cat:"city", icon:"tent", type:"Скрытое поселение", img:"/map-assets/place-stilt-settlement.svg",
    desc:"Домики на сваях в глубине Туманного болота. Живут тихо, чужих не зовут — но и не выдают.", note:"" },
  throne:{ name:"Тронный зал", cat:"city", icon:"city", type:"Зал совета во дворце Агдаша", img:"/map-assets/place-throne-hall.svg",
    desc:"Сердце королевского дворца Агдаша — того самого, с обсидиановым шпилем над крепостью-столицей. Обсидиановый трон, на котором сидит король Агшам; по полу зала идут каналы живой лавы, в высоких окнах — витражи тёплого янтаря, вдоль стен — знамёна с огненными рунами и стража огненных эльфов: красная кожа, волосы — живое пламя.",
    note:"Здесь собирается совет, который решает, что делать с порталом, городом и походом на север. Сюда король приедет сам — и отсюда отряд уйдёт в Гарланд." },
  guild:{ name:"Гильдия Механиков", cat:"city", icon:"tower", type:"Гильдия гномов в скале Агдаша", img:"/map-assets/place-mechanics-guild.svg",
    desc:"Нижний, полуподвальный ярус Агдаша, вырубленный в вулканической скале: гномья Гильдия Механиков. Шестерённые врата и подъёмники, кузни и котлы, краны над террасами — и машины, которым дают силу портальные кристаллы с синим свечением.",
    note:"Здесь работает Бранн — гном-механик с шестерёнчатым протезом. Гильдии же предстоит ковать прочнейший металл для сооружения вокруг портала." },
  gates:{ name:"Врата Жизни", cat:"city", icon:"city", type:"Главные врата Агдаша", img:"/map-assets/place-gates-life.svg",
    desc:"Главные врата крепости-столицы в стене из чёрного металла со светящимися рунами. Через них в Агдаш входят те, кто дошёл живым, — и через них отряд выйдет на север, в поход к Гарланду.",
    note:"Стена Агдаша не декорация: за ней — последний великий город юга, который всё ещё держится." },
  bridge:{ name:"Мост через реку", cat:"nature", icon:"wave", type:"Мост", img:"/map-assets/place-bridge.svg",
    desc:"Каменный мост через реку у стен столицы: по нему идут смены магов к арене, стража и те, кому вообще не стоило бы туда идти.", note:"" },
  marketLower:{ name:"Рынок и нижний город", cat:"city", icon:"city", type:"Рынок Агдаша", img:"/map-assets/place-market-lower.svg",
    desc:"Нижний город у стен Агдаша: торговые ряды, навесы, толпы и повозки. Здесь город шумит громче всего — и здесь первым узнают новости с арены.",
    note:"" },
  ruinedEast:{ name:"Разрушенные поселения востока", cat:"ruin", icon:"ruin", type:"Руины поселений",
    desc:"Поселения на востоке региона, которые не выстояли: пустые улицы, разбитые крыши и никого живого.",
    note:"Отсюда до Агдаша — один переход, поэтому стража смотрит на восток особенно внимательно." },
  redVortex:{ name:"Красный вихрь", cat:"portal", icon:"portal", type:"Вихрь над руинами",
    desc:"Красный вихрь, который не гаснет над разрушенными поселениями востока. Не портал под куполом, как на арене, — дикий и никем не сдерживаемый.",
    note:"Пока он мал. Порталы имеют привычку расти." }
};
function futurePlace(n){
  return { name:"Поселение № " + n, cat:"future", icon:null, num:n, type:"Будущее поселение", img:"/map-assets/place-survivor-settlement.svg",
    desc:"Пустой знак на маршруте похода. Здесь отряд встретит выживших по пути в Гарланд.",
    note:"Кто здесь живёт, какая это раса и помогут ли путникам — решит автор, когда дойдём до этой главы." };
}
["f1","f2","f3","f4","f5"].forEach(function(id, i){ PL[id] = futurePlace(i + 1); });
function P(ref, x, y){ return { ref:ref, x:x, y:y }; }

/* ---------- ВИД: ВЕСЬ МИР (v7, замеры по картинке) ---------- */
var WORLD_POINTS = [
  P("garland",43,5), P("portalNE",54,31), P("observatory",25,24), P("etcha",24,51),
  P("seriy",31,58), P("eastCity",75,55), P("sea",86,52), P("agdash",41,72),
  P("arena",48.5,77.2), P("gniloy",20,70), P("portalSW",14,63), P("swamp",10,80),
  P("canyon",80,84), P("portalSteppe",59,61),
  P("f1",41,64), P("f2",42,53), P("f3",42,43), P("f4",43,30), P("f5",43,17)
];
var WORLD_ROUTE = [[41,72],[40,61],[41,50],[43,41],[44,32],[44,18],[43,8]];

/* ---------- ЛИНИЯ ПУТИ ОТРЯДА на холсте мира ----------
   Тонкий красный пунктир Агдаш → Гарланд — постоянная часть мира:
   рисуется всегда, без кнопки и отдельного режима. Знаки поселений
   вдоль неё — обычные точки WORLD_POINTS (f1–f5) со своими карточками. */

/* ---------- УЛИЧНЫЙ СЛОЙ (проявляется на глубоком зуме) ----------
   Точки крепости-столицы Агдаша, ИЗМЕРЕННЫЕ по новому тайлу v9:
   метка тронного зала стоит на самом дворце с обсидиановым
   шпилем, арена — на куполе, остальные — на своих зданиях. */
function S(ref, x, y){ return { ref:ref, x:x, y:y, street:true }; }
var STREET_POINTS = [
  S("throne",40.4,66.9), S("marketLower",38.3,75.6), S("guild",35.6,78.0),
  S("gates",40.3,81.4), S("bridge",44.7,61.8), S("scolopendra",32.8,86.0)
];

/* ---------- ЗЕМЕЛЬНЫЙ СЛОЙ (проявляется со среднего зума) ----------
   Места второго ряда: видны не на всём мире, а когда камера ближе. */
function L(ref, x, y){ return { ref:ref, x:x, y:y, land:true }; }
var LAND_POINTS = [
  L("lighthouse",16,30), L("glacier",45,17), L("ruinedCity",72,21),
  L("pass",43,41), L("lake",46,29), L("stilt",10,76)
];

/* ---------- РЕГИОНЫ МИРА (сетка быстрых перелётов) ----------
   bounds — прямоугольник региона на холсте в % (x, y, w, h).
   Клик по региону не меняет картинку: камера плавно летит к его
   границам на том же холсте, а карточка показывает рассказ
   и (где есть) иллюстрацию. */
var REGIONS = [
  { id:"nw", name:"Северо-запад", sub:"Обсерватория", bounds:{x:6,y:10,w:30,h:30},
    desc:"Скалистый северо-запад: башня звездочётов на холме и маяк на берегу. Отсюда следят за небом и за порталами." },
  { id:"north", name:"Север", sub:"Гарланд и ледяные земли", bounds:{x:34,y:0,w:32,h:30},
    desc:"Снежный север и великий ледник. Здесь держится Гарланд — государство ледяных эльфов, цель похода отряда." },
  { id:"ne", name:"Северо-восток", sub:"Выжженные земли", bounds:{x:52,y:2,w:38,h:42},
    desc:"Погибшие земли под гигантским порталом: чёрная руина мегаполиса, тлеющие трещины и орды монстров." },
  { id:"west", name:"Запад", sub:"Этча и Серый Город", bounds:{x:4,y:36,w:32,h:30},
    desc:"Нефритовая Этча стоит закрытой, а у её стен шумит Серый Город — лагерь тысяч беженцев." },
  { id:"center", name:"Центр", sub:"Горы и степи", bounds:{x:34,y:28,w:34,h:42},
    desc:"Кузнечные горы гномов, перевал и степи с малым порталом. Через центр идёт дорога отряда на север." },
  { id:"east", name:"Восток", sub:"Лес и море гидролей", bounds:{x:66,y:40,w:33,h:34},
    desc:"Большой лес, уцелевший город на его кромке и бирюзовое море гидролей с подводными куполами поселений." },
  { id:"sw", name:"Юго-запад", sub:"Болота и руины", bounds:{x:0,y:56,w:30,h:38},
    desc:"Выжженный юго-запад: руины у малого портала, сожжённый Гнилой Лог и Туманное болото, где прячется поселение на сваях." },
  { id:"south", name:"Юг", sub:"Агдаш и пустыня", bounds:{x:28,y:58,w:40,h:41},
    desc:"Крепость-столица Агдаш с дворцом и обсидиановым шпилем, арена под куполом, река с мостом, деревни и фермы — и пустыня, где живёт гигантская сколопендра. Это самая детализированная область холста: приближай до улиц, каждая метка стоит на своём здании.",
    img:"/map-assets/place-agdash-city.svg" },
  { id:"se", name:"Юго-восток", sub:"Красный каньон", bounds:{x:66,y:70,w:28,h:29},
    desc:"Красный каньон на юго-востоке: глубокая расселина с рекой, красные скалы и узкие тропы над водой." }
];

/* Точки с глубоким зумом: кнопка в карточке летит камерой на
   уличный масштаб того же холста (детализация вклеена в мастер). */
var POINT_DEEP = { agdash:6.4, arena:6.4 };

"use strict";
/* ================================================================
   ДВИЖОК КАРТЫ: виды, камера, метки, маршрут, зоны-регионы
   ================================================================ */
var stage = document.getElementById("stage");
var layer = document.getElementById("layer");
var mapImg = document.getElementById("mapImg");
var markersEl = document.getElementById("markers");
var zonesEl = document.getElementById("zones");
var overlay = document.getElementById("overlay");
var SVGNS = "http://www.w3.org/2000/svg";

var view = null;         /* текущий вид */
var cam = { s:1, tx:0, ty:0 };
var fitS = 1;
var currentPoint = null; /* выбранная точка текущего вида */
var markerByRef = {};
var chipByRef = {};
var animId = 0;          /* поколение анимации камеры: новая отменяет старую */
var rafPending = false;  /* коалесценция render() в один кадр */
var cardActive = false;  /* открыта ли карточка места/региона/маршрута */
var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function scheduleRender(){
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(function(){ rafPending = false; render(); });
}

/* ---------- Единственный вид: мастер-холст мира ---------- */
var view = { kind:"world", title:"Весь мир", crumb:"Мир — единый холст",
  img:IMG_WORLD, W:IMG_WORLD.w, H:IMG_WORLD.h, imgOff:{x:0,y:0},
  points:WORLD_POINTS.concat(LAND_POINTS, STREET_POINTS), route:WORLD_ROUTE,
  intro:{ name:"Мир после порталов", type:"Весь мир",
    desc:"Мир всё ещё светится — бирюзовое море гидролей, изумрудные и фиолетовые леса, снежный север, — но половина его уже потеряна: северо-восток — сплошная чёрная руина под гигантским порталом, пепельные земли расползлись по центру, юго-запад выжжен. Живое держится очагами: Этча, Агдаш с ареной под куполом, Гарланд.",
    note:"Зум здесь единый и непрерывный: приближай колёсиком или щипком от всего мира (100%) до улиц (800%) — география та же, просто проявляются новые слои мест. Каждое известное место кликабельно и открывается карточкой с его видом: начни с Тронного зала на дворце Агдаша." } };
var currentRegion = null;

function regionById(id){ var r = null; REGIONS.forEach(function(q){ if (q.id === id) r = q; }); return r; }

/* ---------- Камера ---------- */
function stageSize(){ var r = stage.getBoundingClientRect(); return { w:Math.max(1,r.width), h:Math.max(1,r.height) }; }
function fitCam(animate){
  var sz = stageSize();
  /* на телефоне нижняя полоса сцены зарезервирована под строку кнопок зума,
     чтобы они не закрывали метки на карте */
  var reserveB = sz.w < 600 ? 64 : 0;
  fitS = Math.min(sz.w / view.W, (sz.h - reserveB) / view.H) * 0.985;
  var target = { s:fitS, tx:(sz.w - view.W * fitS) / 2, ty:(sz.h - reserveB - view.H * fitS) / 2 };
  if (animate) animateCam(target, 520); else { cam = target; render(); }
}
/* Масштаб считается от «всего мира» (fitS = 100%):
   непрерывный диапазон зума — от 80% до 800%. */
var MAX_RATIO = 8;
/* Границы панорамы: карту нельзя утащить в пустоту — за край холста
   разрешён только небольшой запас (35% сцены, не больше 260 px). */
function clampTxTy(s, tx, ty){
  var sz = stageSize();
  var mw = view.W * s, mh = view.H * s;
  var padX = Math.min(sz.w * 0.35, 260), padY = Math.min(sz.h * 0.35, 260);
  var minTx = sz.w - mw - padX, maxTx = padX;
  var minTy = sz.h - mh - padY, maxTy = padY;
  if (minTx > maxTx){ var cx = (sz.w - mw) / 2; minTx = cx; maxTx = cx; }
  if (minTy > maxTy){ var cy = (sz.h - mh) / 2; minTy = cy; maxTy = cy; }
  return { tx: Math.min(maxTx, Math.max(minTx, tx)), ty: Math.min(maxTy, Math.max(minTy, ty)) };
}
function clampCam(){
  cam.s = Math.min(fitS * MAX_RATIO, Math.max(fitS * 0.8, cam.s));
  var c = clampTxTy(cam.s, cam.tx, cam.ty);
  cam.tx = c.tx; cam.ty = c.ty;
}
function zoomRatio(){ return cam.s / fitS; }
function cancelAnim(){ animId++; }
function animateCam(target, dur){
  var cl = clampTxTy(Math.min(fitS * MAX_RATIO, Math.max(fitS * 0.8, target.s)), target.tx, target.ty);
  target = { s: Math.min(fitS * MAX_RATIO, Math.max(fitS * 0.8, target.s)), tx: cl.tx, ty: cl.ty };
  if (reducedMotion || !dur){ cam = target; render(); return; }
  var my = ++animId;
  var from = { s:cam.s, tx:cam.tx, ty:cam.ty }, t0 = null;
  function step(ts){
    if (my !== animId) return; /* анимацию отменило новое действие */
    if (!t0) t0 = ts;
    var k = Math.min(1, (ts - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    cam.s = from.s + (target.s - from.s) * e;
    cam.tx = from.tx + (target.tx - from.tx) * e;
    cam.ty = from.ty + (target.ty - from.ty) * e;
    render();
    if (k < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
/* Плавный зум к точке сцены (кнопки +/−, двойной клик/тап) */
function animateZoomAt(factor, cx, cy){
  var sz = stageSize();
  if (cx == null){ cx = sz.w / 2; cy = sz.h / 2; }
  var ns = Math.min(fitS * MAX_RATIO, Math.max(fitS * 0.8, cam.s * factor));
  var wx = (cx - cam.tx) / cam.s, wy = (cy - cam.ty) / cam.s;
  animateCam({ s:ns, tx: cx - wx * ns, ty: cy - wy * ns }, 300);
}
function zoomAt(factor, cx, cy){
  var sz = stageSize();
  if (cx == null){ cx = sz.w / 2; cy = sz.h / 2; }
  var ns = Math.min(fitS * MAX_RATIO, Math.max(fitS * 0.8, cam.s * factor));
  var wx = (cx - cam.tx) / cam.s, wy = (cy - cam.ty) / cam.s;
  cam.tx = cx - wx * ns; cam.ty = cy - wy * ns; cam.s = ns;
  scheduleRender();
}
/* Плавный перелёт камеры к точке; ratio — масштаб от «всего мира».
   Цель всегда доводится в видимый центр с учётом мобильной полосы кнопок. */
function flyToPoint(p, ratio){
  var sz = stageSize();
  var reserveB = sz.w < 600 ? 64 : 0;
  var s = fitS * Math.min(MAX_RATIO, Math.max(1, ratio || 3.2));
  var px = p.x / 100 * view.W, py = p.y / 100 * view.H;
  animateCam({ s:s, tx: sz.w / 2 - px * s, ty: (sz.h - reserveB) / 2 - py * s }, 680);
}
/* Плавный перелёт камеры к прямоугольнику холста (регион, маршрут) */
function flyToBounds(b){
  var sz = stageSize();
  var reserveB = sz.w < 600 ? 64 : 0;
  var s = Math.min(sz.w / (b.w / 100 * view.W), (sz.h - reserveB) / (b.h / 100 * view.H)) * 0.97;
  s = Math.min(fitS * MAX_RATIO, Math.max(fitS * 0.8, s));
  var cx = (b.x + b.w / 2) / 100 * view.W, cy = (b.y + b.h / 2) / 100 * view.H;
  animateCam({ s:s, tx: sz.w / 2 - cx * s, ty: (sz.h - reserveB) / 2 - cy * s }, 720);
}
function toScreen(xPct, yPct){
  return [cam.tx + xPct / 100 * view.W * cam.s, cam.ty + yPct / 100 * view.H * cam.s];
}

/* ---------- Отрисовка слоя ---------- */
function render(){
  clampCam();
  /* слои по масштабу, как в WoW: мир → земли → места → улицы */
  var r = zoomRatio();
  stage.classList.toggle("low-zoom", r < 1.55);
  stage.classList.toggle("tier-land", r >= 1.55 && r < 2.4);
  stage.classList.toggle("tier-street", r >= 2.4);
  stage.classList.toggle("zlabels", r >= 1.15 && r < 2.4);
  layer.style.transform = "translate3d(" + cam.tx.toFixed(2) + "px," + cam.ty.toFixed(2) + "px,0) scale(" + cam.s + ")";
  document.getElementById("zoomVal").textContent = Math.round(r * 100) + "%";
  /* метки: позиция только через transform (GPU), без left/top — нет рефлоу */
  view.points.forEach(function(p){
    var m = markerByRef[p.ref + "@" + p.x + "," + p.y];
    if (!m) return;
    var xy = toScreen(p.x, p.y);
    m.style.transform = "translate3d(" + xy[0].toFixed(1) + "px," + xy[1].toFixed(1) + "px,0) translate(-50%,-50%)";
  });
  /* линия пути отряда — постоянная тонкая часть мира, без отдельного режима */
  var ov = "";
  if (view.route){
    var pts = view.route.map(function(q){ var xy = toScreen(q[0], q[1]); return xy[0].toFixed(1) + "," + xy[1].toFixed(1); }).join(" ");
    ov += '<polyline points="' + pts + '" fill="none" stroke="#fff3cf" stroke-width="5" opacity="0.35" stroke-linecap="round" stroke-linejoin="round"/>';
    ov += '<polyline points="' + pts + '" fill="none" stroke="#c8452c" stroke-width="2.5" stroke-dasharray="10 7" stroke-linecap="round" stroke-linejoin="round"/>';
    view.route.forEach(function(q, i){
      if (i === 0 || i === view.route.length - 1) return;
      var xy = toScreen(q[0], q[1]);
      ov += '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3" fill="#c8452c" stroke="#fff3cf" stroke-width="1.3"/>';
    });
  }
  overlay.innerHTML = ov;
  /* зоны-регионы на холсте */
  REGIONS.forEach(function(r){
    var z = zoneById[r.id]; if (!z) return;
    var b = r.bounds;
    var x1 = cam.tx + b.x / 100 * view.W * cam.s, y1 = cam.ty + b.y / 100 * view.H * cam.s;
    z.style.transform = "translate3d(" + x1.toFixed(1) + "px," + y1.toFixed(1) + "px,0)";
    z.style.width = (b.w / 100 * view.W * cam.s).toFixed(1) + "px";
    z.style.height = (b.h / 100 * view.H * cam.s).toFixed(1) + "px";
  });
}

/* ---------- Метки и зоны ---------- */
var zoneById = {};
function buildMarkers(){
  markersEl.innerHTML = ""; markerByRef = {};
  view.points.forEach(function(p){
    var d = PL[p.ref];
    var b = document.createElement("button");
    b.type = "button";
    b.className = "mk cat-" + d.cat + (p.land ? " land" : "") + (p.street ? " street" : "");
    b.setAttribute("aria-label", d.name + ". " + d.type);
    b.innerHTML = (d.cat === "future")
      ? "<span>" + d.num + "</span>"
      : (ICONS[d.icon] || ICONS[CATS[d.cat].icon]);
    if (POINT_DEEP[p.ref] && !p.street && !p.land){
      var zb = document.createElement("span");
      zb.className = "zoom-badge"; zb.textContent = "+";
      zb.title = "Есть глубокий зум до улиц";
      b.appendChild(zb);
    }
    var lab = document.createElement("span");
    lab.className = "mk-label"; lab.textContent = d.name;
    b.appendChild(lab);
    b.addEventListener("click", function(ev){ ev.stopPropagation(); selectPoint(p, false); });
    markersEl.appendChild(b);
    markerByRef[p.ref + "@" + p.x + "," + p.y] = b;
  });
}
function buildZones(){
  zonesEl.innerHTML = ""; zoneById = {};
  /* зоны — визуальная сетка регионов; клик по земле на малом зуме
     летит камерой к региону, кнопки регионов — в списке сбоку */
  REGIONS.forEach(function(r){
    var z = document.createElement("div");
    z.className = "zone"; z.setAttribute("aria-hidden", "true");
    var lab = document.createElement("span");
    lab.className = "z-label"; lab.textContent = r.name + " · " + r.sub;
    z.appendChild(lab);
    zonesEl.appendChild(z);
    zoneById[r.id] = z;
  });
}

/* ---------- Панель места ---------- */
var dName = document.getElementById("dName"), dType = document.getElementById("dType"),
    dDesc = document.getElementById("dDesc"), dNote = document.getElementById("dNote"),
    btnOpenRegion = document.getElementById("btnOpenRegion"),
    btnOpenPlace = document.getElementById("btnOpenPlace");
var pointRegion = null, pointDeep = null;
var dImg = document.getElementById("dImg"), dImgLink = document.getElementById("dImgLink");
var dImg2 = document.getElementById("dImg2"), dImg2Link = document.getElementById("dImg2Link");
[dImg, dImg2].forEach(function(im){
  im.addEventListener("load", function(){ im.classList.add("ready"); });
  im.addEventListener("error", function(){
    var link = im.closest ? im.closest(".detail-img-link") : null;
    if (link) link.hidden = true;
  });
});
function setCard(name, type, typeCls, desc, note, img, img2){
  dName.textContent = name;
  dType.textContent = type; dType.className = "detail-type" + (typeCls ? " " + typeCls : "");
  dDesc.textContent = desc;
  dNote.textContent = note || "";
  /* картинка появляется только загрузившись (высота зарезервирована
     aspect-ratio в CSS — карточка не прыгает); грузится лениво,
     только при открытии карточки */
  if (img){ dImg.classList.remove("ready"); if (dImg.getAttribute("src") !== img) dImg.src = img; else dImg.classList.add("ready"); dImgLink.href = img; dImgLink.hidden = false; }
  else { dImgLink.hidden = true; dImg.removeAttribute("src"); }
  if (img2){ dImg2.classList.remove("ready"); if (dImg2.getAttribute("src") !== img2) dImg2.src = img2; else dImg2.classList.add("ready"); dImg2Link.href = img2; dImg2Link.hidden = false; }
  else { dImg2Link.hidden = true; dImg2.removeAttribute("src"); }
}
function syncNav(){
  document.getElementById("btnBack").hidden = !cardActive;
  var bc = document.getElementById("btnCloseCard");
  if (bc) bc.hidden = !cardActive;
}
function showIntro(){
  currentPoint = null; pointRegion = null; pointDeep = null; currentRegion = null;
  cardActive = false;
  setCard(view.intro.name, view.intro.type, "", view.intro.desc, view.intro.note, null);
  btnOpenRegion.hidden = true;
  btnOpenPlace.hidden = true;
  buildRegionsList();
  refreshSelection();
  syncNav();
}
function selectPoint(p, fly){
  var d = PL[p.ref];
  currentPoint = p; currentRegion = null; cardActive = true;
  setCard(d.name, d.type, "cat-" + d.cat, d.desc, d.note, d.img || null, d.img2 || null);
  /* регион, где лежит точка, — для быстрого перелёта к нему */
  pointRegion = null;
  for (var i = 0; i < REGIONS.length; i++){
    var b = REGIONS[i].bounds;
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h){ pointRegion = REGIONS[i]; break; }
  }
  btnOpenRegion.hidden = !pointRegion;
  if (pointRegion) btnOpenRegion.textContent = "Перелететь к региону: " + pointRegion.name;
  /* глубокий зум до улиц — для точек детализированной области */
  pointDeep = (!p.street && !p.land && POINT_DEEP[p.ref]) ? POINT_DEEP[p.ref] : null;
  btnOpenPlace.hidden = !pointDeep;
  if (pointDeep) btnOpenPlace.textContent = "Глубокий зум: к улицам";
  buildRegionsList();
  refreshSelection();
  syncNav();
  if (fly) flyToPoint(p, p.street ? 6.4 : 3.2);
  /* На узкой раскладке карточка места стоит под картой и без прокрутки
     клик по метке выглядит как «ничего не произошло» — подводим её в кадр. */
  if (window.innerWidth <= 920){
    var cardEl = dName.closest ? dName.closest(".card") : null;
    if (cardEl && cardEl.scrollIntoView){
      var cr = cardEl.getBoundingClientRect();
      if (cr.bottom < 0 || cr.top > window.innerHeight) cardEl.scrollIntoView({ behavior:"smooth", block:"start" });
    }
  }
}
/* Карточка региона + перелёт камеры к его границам на том же холсте */
function openRegion(id){
  var r = regionById(id);
  if (!r) return;
  currentRegion = r; currentPoint = null; pointRegion = null; pointDeep = null; cardActive = true;
  setCard(r.name, "Регион: " + r.sub, "", r.desc,
    "Камера летит по тому же холсту — приближай дальше, и внутри региона проявятся места и улицы.", r.img || null);
  btnOpenRegion.hidden = true;
  btnOpenPlace.hidden = true;
  buildRegionsList();
  refreshSelection();
  syncNav();
  flyToBounds(r.bounds);
}
function refreshSelection(){
  for (var k in markerByRef) markerByRef[k].classList.remove("selected");
  for (var c in chipByRef) chipByRef[c].setAttribute("aria-pressed", "false");
  if (currentPoint){
    var key = currentPoint.ref + "@" + currentPoint.x + "," + currentPoint.y;
    if (markerByRef[key]) markerByRef[key].classList.add("selected");
    if (chipByRef[currentPoint.ref]) chipByRef[currentPoint.ref].setAttribute("aria-pressed", "true");
  }
}

/* ---------- Списки сбоку ---------- */
function buildPlacesList(){
  var list = document.getElementById("placesList");
  list.innerHTML = ""; chipByRef = {};
  document.getElementById("placesHead").textContent = "Все известные места — кликабельны";
  /* список включает все три слоя: мир, земли и улицы Агдаша —
     тронный зал, гильдия и врата доступны отсюда без зума */
  WORLD_POINTS.concat(LAND_POINTS, STREET_POINTS).slice().sort(function(a, b){ return PL[a.ref].name.localeCompare(PL[b.ref].name, "ru"); }).forEach(function(p){
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = PL[p.ref].name;
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function(){ selectPoint(p, true); });
    chipByRef[p.ref] = b; list.appendChild(b);
  });
}
function buildRegionsList(){
  var list = document.getElementById("regionsList");
  list.innerHTML = "";
  REGIONS.forEach(function(r){
    var b = document.createElement("button");
    b.type = "button"; b.className = "chip region-chip";
    b.innerHTML = "";
    b.appendChild(document.createTextNode(r.name));
    var sm = document.createElement("small"); sm.textContent = r.sub;
    b.appendChild(sm);
    b.setAttribute("aria-pressed", currentRegion && currentRegion.id === r.id ? "true" : "false");
    b.addEventListener("click", function(){ openRegion(r.id); });
    list.appendChild(b);
  });
}
function buildLegend(){
  var ul = document.getElementById("legendTypes");
  ul.innerHTML = "";
  Object.keys(CATS).forEach(function(k){
    var li = document.createElement("li");
    var dot = document.createElement("span");
    dot.className = "ldot cat-" + k;
    dot.innerHTML = k === "future" ? "1" : (ICONS[CATS[k].icon] || "");
    li.appendChild(dot);
    li.appendChild(document.createTextNode(CATS[k].label));
    ul.appendChild(li);
  });
}

/* ---------- Инициализация единого холста ---------- */
var tabWorld = document.getElementById("tabWorld");
function initWorld(){
  layer.style.width = view.W + "px"; layer.style.height = view.H + "px";
  /* Быстрый первый показ: сначала лёгкое превью (1600 px, ~0,3 МБ),
     полный холст 7314×4114 догружается в фоне и подменяет превью —
     финал всегда в полном разрешении. */
  mapImg.src = "/map-assets/world-map-preview.svg";
  var ml = document.getElementById("mapLoading");
  /* Полный холст на сайте собран из 4 тайлов-квадрантов того же
     мастер-листа 7314×4114 (один файл не проходит в репозиторий);
     когда все тайлы загружены, они перекрывают превью. */
  var tiles = [0, 1, 2, 3].map(function(i){ return document.getElementById("mapTile" + i); });
  var tilesLeft = tiles.length;
  function tileDone(){
    tilesLeft--;
    if (tilesLeft <= 0){
      tiles.forEach(function(t){ if (t) t.style.visibility = "visible"; });
      mapImg.style.display = "none";
      if (ml) ml.hidden = true;
    }
  }
  tiles.forEach(function(t){
    if (!t){ tileDone(); return; }
    if (t.complete && t.naturalWidth > 0) tileDone();
    else { t.addEventListener("load", tileDone); t.addEventListener("error", tileDone); }
  });
  setTimeout(function(){ if (ml) ml.hidden = true; }, 20000);
  mapImg.style.width = view.img.w + "px"; mapImg.style.height = view.img.h + "px";
  mapImg.style.left = "0px"; mapImg.style.top = "0px";
  document.getElementById("btnOriginal").href = IMG_ORIGINAL;
  document.getElementById("lvlName").textContent = view.title;
  document.getElementById("crumbPath").innerHTML = "";
  document.getElementById("crumbPath").appendChild(document.createTextNode(view.crumb));
  document.getElementById("btnBack").hidden = true;
  tabWorld.classList.add("view-on");
  document.getElementById("mapHint").textContent =
    "Тяни карту — она едет за курсором или пальцем, как в обычных картах; приближай колёсиком, щипком или двойным кликом: зум единый и непрерывный по одному холсту — от всего мира до улиц Агдаша. Кнопки регионов и мест — быстрые перелёты камеры по тому же холсту. Esc или крестик закрывают карточку.";
  buildZones(); buildMarkers(); buildPlacesList(); buildRegionsList();
  showIntro();
  fitCam(false);
}
tabWorld.addEventListener("click", function(){ showIntro(); fitCam(true); });
document.getElementById("btnBack").addEventListener("click", function(){ showIntro(); fitCam(true); });
document.getElementById("btnCloseCard").addEventListener("click", function(){ showIntro(); });
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && cardActive){ showIntro(); }
});
btnOpenRegion.addEventListener("click", function(){ if (pointRegion) openRegion(pointRegion.id); });
btnOpenPlace.addEventListener("click", function(){ if (currentPoint && pointDeep) flyToPoint(currentPoint, pointDeep); });
document.getElementById("btnFocus").addEventListener("click", function(){
  if (currentPoint) flyToPoint(currentPoint, currentPoint.street ? 6.4 : 3.2); else fitCam(true);
});

/* ---------- Переключатели ---------- */
var btnLabels = document.getElementById("btnLabels");
btnLabels.addEventListener("click", function(){
  var on = btnLabels.getAttribute("aria-pressed") !== "true";
  btnLabels.setAttribute("aria-pressed", on ? "true" : "false");
  stage.classList.toggle("labels-off", !on);
});
var btnZones = document.getElementById("btnZones");
btnZones.addEventListener("click", function(){
  var on = btnZones.getAttribute("aria-pressed") !== "true";
  btnZones.setAttribute("aria-pressed", on ? "true" : "false");
  stage.classList.toggle("zones-off", !on);
});

/* ---------- Камера: мышь, касания, колесо ---------- */
document.getElementById("zoomIn").addEventListener("click", function(){ animateZoomAt(1.5); });
document.getElementById("zoomOut").addEventListener("click", function(){ animateZoomAt(0.67); });
document.getElementById("zoomFit").addEventListener("click", function(){ fitCam(true); });

var pointers = {}, dragDist = 0, pinchD = 0, lastX = 0, lastY = 0;
/* Нативный drag картинок запрещён по всей странице: браузер не должен
   «брать карту как картинку» (призрак файла за курсором) вместо панорамы.
   draggable="false" стоит на самих <img>, этот перехват — страховка для
   любых картинок, подставленных позже (арты карточек, догрузка холста). */
document.addEventListener("dragstart", function(e){ if (e.target && e.target.closest && e.target.closest(".avotu-interactive-map")) e.preventDefault(); }, true);
stage.addEventListener("pointerdown", function(e){
  cancelAnim(); /* ручное движение сразу отменяет идущий перелёт */
  pointers[e.pointerId] = [e.clientX, e.clientY];
  lastX = e.clientX; lastY = e.clientY; dragDist = 0;
  /* Захват указателя — только если нажатие НЕ на метке места:
     setPointerCapture на предке перенацелил бы итоговый click со
     кнопки-метки на сцену, и карточка места не открылась бы. Но и с
     метки панорама теперь стартует: указатель зарегистрирован выше,
     движение приходит на сцену всплытием, а случайный click метки после
     настоящего перетаскивания гасит перехватчик click по dragDist. */
  if (!(e.target.closest && e.target.closest(".mk"))){
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
  }
  stage.classList.add("dragging");
  var ids = Object.keys(pointers);
  if (ids.length === 2){
    var a = pointers[ids[0]], b = pointers[ids[1]];
    pinchD = Math.hypot(a[0] - b[0], a[1] - b[1]);
  }
});
stage.addEventListener("pointermove", function(e){
  if (!pointers[e.pointerId]) return;
  pointers[e.pointerId] = [e.clientX, e.clientY];
  var ids = Object.keys(pointers);
  var r = stage.getBoundingClientRect();
  if (ids.length === 2){
    var a = pointers[ids[0]], b = pointers[ids[1]];
    var d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinchD > 0 && d > 0) zoomAt(d / pinchD, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top);
    pinchD = d; dragDist = 99;
    return;
  }
  var dx = e.clientX - lastX, dy = e.clientY - lastY;
  dragDist += Math.abs(dx) + Math.abs(dy);
  lastX = e.clientX; lastY = e.clientY;
  /* Панорама — ЗАХВАТ КАРТЫ, как в Google Maps и других обычных
     картах: содержимое едет строго за курсором/пальцем — потянул
     вправо, карта ушла вправо; потянул вниз, карта ушла вниз.
     Одинаково для мыши и касаний (общий pointermove).
     Раньше здесь стояла инверсия «как прокрутка» (вид ехал против
     движения руки) — автор прямо сказал, что это задом наперёд
     от принятого, и на ПК, и на телефоне. */
  if (dragDist > 2){ cam.tx += dx; cam.ty += dy; scheduleRender(); }
});
function endPointer(e){
  delete pointers[e.pointerId];
  var rest = Object.keys(pointers);
  if (rest.length === 0) stage.classList.remove("dragging");
  /* после пинча остался один палец: сбрасываем опорную точку,
     иначе карта прыгнет на разницу координат пальцев */
  if (rest.length === 1){ lastX = pointers[rest[0]][0]; lastY = pointers[rest[0]][1]; }
  pinchD = 0;
}
stage.addEventListener("pointerup", endPointer);
stage.addEventListener("pointercancel", endPointer);
/* жест, начавшийся на метке (без захвата указателя), может закончиться
   за пределами сцены — состояние указателей сбрасываем и на окне,
   иначе следующий жест унаследовал бы висячий указатель и прыгнул */
window.addEventListener("pointerup", endPointer);
window.addEventListener("pointercancel", endPointer);
stage.addEventListener("click", function(e){ if (dragDist > 6){ e.stopPropagation(); e.preventDefault(); } }, true);
/* клик по земле: на малом зуме летит камерой к региону под курсором;
   на глубоком зуме клик мимо меток закрывает открытую карточку */
stage.addEventListener("click", function(e){
  if (dragDist > 6) return;
  if (e.target.closest && e.target.closest(".mk")) return;
  if (zoomRatio() >= 2.2){ if (cardActive) showIntro(); return; }
  if (stage.classList.contains("zones-off")) return;
  var r = stage.getBoundingClientRect();
  var wx = (e.clientX - r.left - cam.tx) / cam.s / view.W * 100;
  var wy = (e.clientY - r.top - cam.ty) / cam.s / view.H * 100;
  for (var i = 0; i < REGIONS.length; i++){
    var b = REGIONS[i].bounds;
    if (wx >= b.x && wx <= b.x + b.w && wy >= b.y && wy <= b.y + b.h){ openRegion(REGIONS[i].id); return; }
  }
});
stage.addEventListener("wheel", function(e){
  e.preventDefault();
  cancelAnim();
  var r = stage.getBoundingClientRect();
  /* плавный экспоненциальный зум к курсору; deltaMode 1 — строки, не пиксели */
  var dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
  zoomAt(Math.exp(-dy * 0.0016), e.clientX - r.left, e.clientY - r.top);
}, { passive:false });
/* двойной клик мышью — зум к курсору */
var lastTouchUpT = 0;
stage.addEventListener("dblclick", function(e){
  if (Date.now() - lastTouchUpT < 700) return; /* тач уже обработан двойным тапом */
  if (e.target.closest && e.target.closest(".mk")) return;
  var r = stage.getBoundingClientRect();
  animateZoomAt(1.8, e.clientX - r.left, e.clientY - r.top);
});
/* двойной тап на тачскрине — зум к точке касания */
var lastTapT = 0, lastTapX = 0, lastTapY = 0;
stage.addEventListener("pointerup", function(e){
  if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
  lastTouchUpT = Date.now();
  if (e.target.closest && e.target.closest(".mk")) return;
  if (dragDist > 6){ lastTapT = 0; return; }
  var now = Date.now();
  if (now - lastTapT < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 48){
    var r = stage.getBoundingClientRect();
    animateZoomAt(1.8, e.clientX - r.left, e.clientY - r.top);
    lastTapT = 0;
  } else { lastTapT = now; lastTapX = e.clientX; lastTapY = e.clientY; }
});
/* клавиатура: стрелки — панорама, +/− — зум, 0 — сброс вида */
stage.addEventListener("keydown", function(e){
  var step = 110, handled = true;
  if (e.key === "ArrowLeft") { cancelAnim(); cam.tx += step; }
  else if (e.key === "ArrowRight") { cancelAnim(); cam.tx -= step; }
  else if (e.key === "ArrowUp") { cancelAnim(); cam.ty += step; }
  else if (e.key === "ArrowDown") { cancelAnim(); cam.ty -= step; }
  else if (e.key === "+" || e.key === "=") animateZoomAt(1.4);
  else if (e.key === "-" || e.key === "_") animateZoomAt(0.71);
  else if (e.key === "0" || e.key === "Home") fitCam(true);
  else handled = false;
  if (handled){ e.preventDefault(); render(); }
});
var resizeTimer = 0;
window.addEventListener("resize", function(){
  /* на границе «весь мир» — пере-вписать; в приближении — просто
     переклеить камеру в новые границы, без прыжка масштаба */
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(function(){
    if (zoomRatio() <= 1.03) fitCam(false); else render();
  }, 120);
});

/* ---------- Старт ---------- */
buildLegend();
initWorld();
requestAnimationFrame(function(){ fitCam(false); });
document.addEventListener = __docAdd;
window.addEventListener = __winAdd;
return function cleanupInteractiveWorldMap(){
  __globalListeners.forEach(function(entry){ entry[0].removeEventListener(entry[1], entry[2], entry[3]); });
};

}
