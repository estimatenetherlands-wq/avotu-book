// Квиз «Кто ты из пяти друзей» / "Which of the five friends are you?"
// Каждый ответ даёт 1 балл герою из поля hero.

export const QUIZ_HEROES = {
  anar: {
    ru: {
      name: 'Анар',
      role: 'Маг молний',
      text: 'Ты ленивый и колючий, пока своим не грозит опасность. Тогда ты точный, быстрый и беспощадный: твоя молния не для красоты, а чтобы вытащить друзей. Толпа может называть тебя трусом за хитрость — тебе важнее, чтобы все остались живы.'
    },
    en: {
      name: 'Anar',
      role: 'Lightning mage',
      text: 'You are lazy and prickly — until your people are in danger. Then you are precise, fast and merciless: your lightning is not for show, it is for pulling your friends out. The crowd may call you a coward for being cunning; you care more that everyone stays alive.'
    }
  },
  sasha: {
    ru: {
      name: 'Саша',
      role: 'Стратег',
      text: 'Ты думаешь на три хода вперёд. Пока другие рвутся в бой, ты считаешь выходы, запасы и цену ошибки. Твоё оружие — план, и чаще всего именно он спасает команду там, где сила не помогла бы.'
    },
    en: {
      name: 'Sasha',
      role: 'Strategist',
      text: 'You think three moves ahead. While others rush into the fight, you count exits, supplies and the price of a mistake. Your weapon is the plan, and more often than not it saves the team where strength would not.'
    }
  },
  yura: {
    ru: {
      name: 'Юра',
      role: 'Бригадир',
      text: 'Ты держишь команду и порядок. Работа, дежурства, кто что несёт и кто за что отвечает — всё на тебе, и поэтому группа не разваливается. Надёжный, как стена, и такой же упрямый.'
    },
    en: {
      name: 'Yura',
      role: 'Foreman',
      text: 'You hold the team and the order together. Work, watches, who carries what and who is responsible for what — it is all on you, and that is why the group does not fall apart. Reliable as a wall, and just as stubborn.'
    }
  },
  zhenya: {
    ru: {
      name: 'Женя',
      role: 'Механик',
      text: 'Ты превращаешь металлолом в оружие, а проблему — в задачу с решением. Руки у тебя золотые, голова инженерная: если что-то сломалось, ты уже прикидываешь, как это починить или переделать во что-то получше.'
    },
    en: {
      name: 'Zhenya',
      role: 'Mechanic',
      text: 'You turn scrap metal into weapons and problems into tasks with solutions. Golden hands, an engineer’s mind: if something breaks, you are already figuring out how to fix it — or rebuild it into something better.'
    }
  },
  ravan: {
    ru: {
      name: 'Раван',
      role: 'Боец и медик',
      text: 'Ты стена между друзьями и опасностью. Сильный, спокойный, первым встаёшь под удар и первым же перевязываешь раны после боя. С тобой не страшно: ты не бросишь и не отступишь.'
    },
    en: {
      name: 'Ravan',
      role: 'Fighter and medic',
      text: 'You are the wall between your friends and danger. Strong and calm, you are first to take the hit and first to bandage wounds after the fight. With you around there is nothing to fear: you never abandon your own and never step back.'
    }
  }
};

export const QUIZ_QUESTIONS = [
  {
    ru: {
      question: 'Портал выбросил вас в чужой мир. Первое, что вы делаете?',
      answers: [
        { hero: 'sasha', text: 'Осматриваюсь и прикидываю, где укрытие и куда отступать' },
        { hero: 'ravan', text: 'Проверяю, все ли целы, и встаю между друзьями и неизвестностью' },
        { hero: 'anar', text: 'Сначала выдохнуть. Паника ещё никого не спасла' },
        { hero: 'zhenya', text: 'Ищу, из чего можно сделать оружие или инструмент' },
        { hero: 'yura', text: 'Собираю всех вместе и распределяю, кто что делает' }
      ]
    },
    en: {
      question: 'A portal throws you into another world. What do you do first?',
      answers: [
        { hero: 'sasha', text: 'Look around and work out where cover is and where to retreat' },
        { hero: 'ravan', text: 'Check everyone is unhurt and stand between my friends and the unknown' },
        { hero: 'anar', text: 'Breathe first. Panic has never saved anyone' },
        { hero: 'zhenya', text: 'Look for something I can turn into a weapon or a tool' },
        { hero: 'yura', text: 'Gather everyone and assign who does what' }
      ]
    }
  },
  {
    ru: {
      question: 'Впереди монстры, а у вас почти нет оружия. Ваш план?',
      answers: [
        { hero: 'anar', text: 'Хитрость. Заманить, ударить исподтишка и уйти живыми' },
        { hero: 'yura', text: 'Держаться строем и не давать группе разбежаться' },
        { hero: 'zhenya', text: 'Собрать ловушку из того, что есть под рукой' },
        { hero: 'sasha', text: 'Найти обход. Бой, которого можно избежать, — лучший бой' },
        { hero: 'ravan', text: 'Я беру самого крупного на себя, остальные прикрывают' }
      ]
    },
    en: {
      question: 'Monsters ahead, and you have almost no weapons. Your plan?',
      answers: [
        { hero: 'anar', text: 'Cunning. Lure them in, strike from hiding, walk away alive' },
        { hero: 'yura', text: 'Hold formation and keep the group from scattering' },
        { hero: 'zhenya', text: 'Build a trap from whatever is at hand' },
        { hero: 'sasha', text: 'Find a way around. A fight you can avoid is the best fight' },
        { hero: 'ravan', text: 'I take the biggest one myself, the rest cover me' }
      ]
    }
  },
  {
    ru: {
      question: 'Что друзья ценят в вас больше всего?',
      answers: [
        { hero: 'ravan', text: 'Со мной спокойно: я не брошу и прикрою' },
        { hero: 'zhenya', text: 'Я починю всё, что сломалось' },
        { hero: 'yura', text: 'На меня можно положиться, порядок будет' },
        { hero: 'anar', text: 'Я вытащу из любой передряги, хоть и ворча' },
        { hero: 'sasha', text: 'Я заранее вижу, где мы можем вляпаться' }
      ]
    },
    en: {
      question: 'What do your friends value most in you?',
      answers: [
        { hero: 'ravan', text: 'Calm: I will not abandon anyone and I will cover them' },
        { hero: 'zhenya', text: 'I can fix anything that breaks' },
        { hero: 'yura', text: 'I am dependable, things will stay in order' },
        { hero: 'anar', text: 'I will pull them out of any mess, grumbling all the way' },
        { hero: 'sasha', text: 'I see in advance where we might get into trouble' }
      ]
    }
  },
  {
    ru: {
      question: 'Вы получили магию пустого сосуда. Какую силу хотите?',
      answers: [
        { hero: 'zhenya', text: 'Управлять металлом: собирать механизмы силой мысли' },
        { hero: 'anar', text: 'Молнию: один точный удар — и вопрос закрыт' },
        { hero: 'ravan', text: 'Лечение и выносливость, чтобы держать удар за всех' },
        { hero: 'sasha', text: 'Видеть слабые места врагов и чужие планы' },
        { hero: 'yura', text: 'Силу земли: стены, укрепления, надёжная защита' }
      ]
    },
    en: {
      question: 'You gain the magic of an empty vessel. What power do you want?',
      answers: [
        { hero: 'zhenya', text: 'Control metal: assemble mechanisms with my mind' },
        { hero: 'anar', text: 'Lightning: one precise strike and the matter is closed' },
        { hero: 'ravan', text: 'Healing and endurance, to take the hit for everyone' },
        { hero: 'sasha', text: 'See enemies’ weak points and other people’s plans' },
        { hero: 'yura', text: 'Earth power: walls, fortifications, solid defence' }
      ]
    }
  },
  {
    ru: {
      question: 'Друг пропал в чужом городе. Ваши действия?',
      answers: [
        { hero: 'yura', text: 'Организую поиски: районы, дежурства, кто где спрашивает' },
        { hero: 'sasha', text: 'Собираю информацию и вычисляю, где его держать выгоднее всего' },
        { hero: 'ravan', text: 'Иду искать сам, хоть по всему городу пешком' },
        { hero: 'anar', text: 'Нахожу того, кто знает, и договариваюсь. Или не договариваюсь' },
        { hero: 'zhenya', text: 'Делаю метки, сигналы и всё, что поможет не потеряться самим' }
      ]
    },
    en: {
      question: 'A friend has vanished in a foreign city. What do you do?',
      answers: [
        { hero: 'yura', text: 'Organise the search: districts, shifts, who asks where' },
        { hero: 'sasha', text: 'Gather information and work out where it pays to hold him' },
        { hero: 'ravan', text: 'Go searching myself, on foot through the whole city if needed' },
        { hero: 'anar', text: 'Find someone who knows and make a deal. Or not a deal' },
        { hero: 'zhenya', text: 'Make markers and signals so we do not get lost ourselves' }
      ]
    }
  },
  {
    ru: {
      question: 'Ваш главный недостаток?',
      answers: [
        { hero: 'anar', text: 'Лень и колючий характер. Работаю только когда прижмёт' },
        { hero: 'sasha', text: 'Слишком долго думаю, когда надо действовать' },
        { hero: 'zhenya', text: 'Увлекаюсь железками и забываю про еду и сон' },
        { hero: 'ravan', text: 'Беру всё на себя и не умею просить помощи' },
        { hero: 'yura', text: 'Командую даже там, где можно просто отдохнуть' }
      ]
    },
    en: {
      question: 'Your main flaw?',
      answers: [
        { hero: 'anar', text: 'Laziness and a prickly temper. I work only when cornered' },
        { hero: 'sasha', text: 'I think too long when it is time to act' },
        { hero: 'zhenya', text: 'I get absorbed in hardware and forget food and sleep' },
        { hero: 'ravan', text: 'I take everything on myself and cannot ask for help' },
        { hero: 'yura', text: 'I give orders even where we could just rest' }
      ]
    }
  },
  {
    ru: {
      question: 'Вечер у костра после тяжёлого дня. Вы…',
      answers: [
        { hero: 'ravan', text: 'Проверяю раны друзей и раздаю еду' },
        { hero: 'yura', text: 'Ставлю дежурства на ночь и план на завтра' },
        { hero: 'anar', text: 'Молчу и смотрю в огонь. Свои и так всё понимают' },
        { hero: 'zhenya', text: 'Чиню снаряжение при свете костра' },
        { hero: 'sasha', text: 'Обсуждаю, что сегодня пошло не так и как не повторить' }
      ]
    },
    en: {
      question: 'An evening by the fire after a hard day. You…',
      answers: [
        { hero: 'ravan', text: 'Check my friends’ wounds and hand out food' },
        { hero: 'yura', text: 'Set the night watches and the plan for tomorrow' },
        { hero: 'anar', text: 'Stay quiet and watch the fire. My people understand anyway' },
        { hero: 'zhenya', text: 'Repair gear by firelight' },
        { hero: 'sasha', text: 'Go over what went wrong today and how not to repeat it' }
      ]
    }
  },
  {
    ru: {
      question: 'Ради чего вы будете сражаться до конца?',
      answers: [
        { hero: 'sasha', text: 'Ради шанса всё исправить, даже если он один из ста' },
        { hero: 'anar', text: 'Ради своих. Остальное — шум' },
        { hero: 'yura', text: 'Ради команды: вместе мы не пропадём' },
        { hero: 'ravan', text: 'Чтобы никто из близких не пострадал' },
        { hero: 'zhenya', text: 'Ради будущего, которое можно построить своими руками' }
      ]
    },
    en: {
      question: 'What will you fight to the end for?',
      answers: [
        { hero: 'sasha', text: 'For a chance to fix everything, even if it is one in a hundred' },
        { hero: 'anar', text: 'For my people. The rest is noise' },
        { hero: 'yura', text: 'For the team: together we will not be lost' },
        { hero: 'ravan', text: 'So that none of my loved ones gets hurt' },
        { hero: 'zhenya', text: 'For a future I can build with my own hands' }
      ]
    }
  }
];

export const QUIZ_COPY = {
  ru: {
    title: 'Кто ты из пяти друзей?',
    intro: 'Пятеро друзей с Земли попали в мир пепла и порталов. Ответь на 8 вопросов — и узнай, кто из них ты: Анар, Саша, Юра, Женя или Раван.',
    question: 'Вопрос',
    of: 'из',
    back: '← Назад',
    resultTitle: 'Ты —',
    share: 'Поделиться результатом',
    copied: 'Ссылка скопирована!',
    retake: 'Пройти ещё раз',
    readBook: 'Читать книгу бесплатно',
    shareText: (name, role) => `Я прошёл квиз Avotu: я — ${name}, ${role.toLowerCase()}. А ты кто из пяти друзей?`
  },
  en: {
    title: 'Which of the five friends are you?',
    intro: 'Five friends from Earth were pulled into a world of ash and portals. Answer 8 questions and find out which of them you are: Anar, Sasha, Yura, Zhenya or Ravan.',
    question: 'Question',
    of: 'of',
    back: '← Back',
    resultTitle: 'You are',
    share: 'Share your result',
    copied: 'Link copied!',
    retake: 'Take it again',
    readBook: 'Read the book for free',
    shareText: (name, role) => `I took the AVOTU quiz: I am ${name}, the ${role.toLowerCase()}. Which of the five friends are you?`
  }
};
