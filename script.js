/* ==========================================================================
   LogicLab — script.js
   Ванильный JavaScript, без сторонних библиотек.
   Разделы:
     1. Константы и настройки
     2. Переводы интерфейса (RU / EN / UZ)
     3. Загадки, факты, быстрые примеры, соперники
     4. Хранилище и состояние
     5. Утилиты, локализация, уведомления
     6. Очки, уровни, достижения
     7. Рендер: шапка, главный экран, рейтинг
     8. Модальные окна и профиль
     9. Навигация
    10. Игровые режимы (классика, загадка дня, блиц)
    11. ИИ-решатель
    12. Запуск
   ========================================================================== */
(() => {
  'use strict';

  /* ======================================================================
     1. Константы и настройки
     ====================================================================== */
  const STORAGE = {
    state: 'logiclab.state.v1',
    lang: 'logiclab.lang',
    provider: 'logiclab.api.provider',
    keyPrefix: 'logiclab.api.key.'
  };

  const LANGS = ['ru', 'en', 'uz'];
  const LEVEL_KEYS = ['easy', 'medium', 'hard'];
  const REWARDS = { easy: 10, medium: 15, hard: 25 };
  const START_BONUS = 50;
  const HINT_COST = 50;
  const DAILY_REWARD = 50;
  const BLITZ_SECONDS = 60;
  const BLITZ_MULTIPLIER = 2;
  const BLITZ_MASTER_GOAL = 5;
  const STREAK_GOAL = 5;
  /* Пороги уровней по сумме всех заработанных очков (траты на подсказки уровень не понижают) */
  const LEVEL_THRESHOLDS = [0, 150, 400, 800, 1500];
  const AVATARS = ['🦊', '🦉', '🐼', '🐯', '🐙', '🦁', '🤖', '🚀'];
  const ACHIEVEMENTS = {
    firstWin: 'achFirstWin',
    streak5: 'achStreak',
    blitzMaster: 'achBlitz',
    aiFriend: 'achAi'
  };

  /* Модели ИИ: первая — основная. Следующая используется, только если основная
     недоступна вашему ключу (отключена или закрыта для новых пользователей). */
  const AI_MODELS = {
    gemini: ['gemini-2.5-flash', 'gemini-3.5-flash-lite'],
    openrouter: ['google/gemini-2.5-flash', 'google/gemini-3.5-flash-lite']
  };
  const AI_TIMEOUT_MS = 90000;
  const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
  const MAX_IMAGE_SIDE = 2048;

  /* ======================================================================
     2. Переводы интерфейса
     ====================================================================== */
  const I18N = {
    ru: {
      docTitle: 'LogicLab — логические загадки и ИИ-решатель',
      docDesc: 'LogicLab — платформа логических загадок и ИИ-решатель головоломок по тексту и скриншотам.',
      logoAria: 'LogicLab — в главное меню',
      langAria: 'Язык интерфейса',
      openProfile: 'Открыть профиль',
      editProfile: 'Изменить профиль',
      titlePoints: 'Очки',
      titleSolved: 'Решено правильно',
      titleErrors: 'Ошибки',
      apiSettings: 'Настройки API',

      hubHello: 'Привет,',
      hubGuest: 'игрок',
      hubSubtitle: 'Выберите, чем займёмся сегодня.',
      modePlayTitle: 'Решать задачи',
      modePlayDesc: 'Классические загадки трёх уровней сложности. За верные ответы вы получаете очки.',
      modePlayBadge: '+10 / +15 / +25 очков',
      modeSolverTitle: 'Решатель от друга',
      modeSolverDesc: 'Вставьте текст или скриншот загадки — ИИ найдёт подвох и разберёт решение по шагам.',
      modeSolverBadge: 'Текст и скриншоты',
      modeLbTitle: 'Рейтинг игроков',
      modeLbDesc: 'Сравните свои очки с другими игроками и поднимитесь выше в таблице лидеров.',
      hubRank: 'Ваше место: {rank}',
      modeBlitzTitle: 'Блиц на время (60 сек)',
      modeBlitzDesc: 'Минута на то, чтобы решить как можно больше загадок. Все очки удваиваются (×2).',
      modeBlitzBadge: '60 секунд, очки ×2',

      dailyTitle: 'Загадка дня',
      dailyDesc: 'Одна непростая задача в сутки. Верный ответ приносит +50 очков, а завтра появится новая.',
      dailyBtn: 'Решить сейчас',
      dailySolved: 'Решено ✓',
      dailyRevealed: 'Разбор открыт',
      dailyDoneToast: 'Сегодняшняя загадка уже закрыта. Новая появится завтра.',
      dailyNewDay: 'Наступил новый день — вас ждёт новая загадка.',
      dailyTag: 'Загадка дня · +50',

      progTitle: 'Ваш прогресс',
      lvl1: 'Новичок',
      lvl2: 'Ученик',
      lvl3: 'Логик',
      lvl4: 'Эксперт',
      lvl5: 'Мастер логики',
      levelMeta: 'Уровень {n} из {total}',
      levelHint: 'До уровня «{name}» осталось заработать {points}.',
      levelMax: 'Вы достигли максимального уровня!',
      overtakeTitle: 'До обгона следующего игрока',
      overtakeUnit: 'очков',
      overtakeWho: 'Впереди: {avatar} {name} — {points}',
      overtakeLeader: 'Вы на первом месте!',
      achTitle: 'Достижения',
      achFirstWin: 'Первая победа',
      achFirstWinDesc: 'Решите любую загадку',
      achStreak: 'Серия 5 подряд',
      achStreakDesc: '5 верных ответов без ошибок',
      achBlitz: 'Мастер блица',
      achBlitzDesc: 'Решите 5 загадок за один блиц',
      achAi: 'Друг ИИ',
      achAiDesc: 'Получите разбор от ИИ-решателя',
      achLocked: 'Закрыто',
      achUnlocked: 'Открыто',
      achToast: '🏆 Новое достижение: «{name}»',
      levelUpToast: '⬆️ Новый уровень: «{name}»',
      factTitle: 'Логический факт дня',
      factBtn: 'Другой факт',

      playHidden: 'Игровой режим: угадай загадку',
      back: 'В главное меню',
      blitzTimeLabel: 'Осталось',
      blitzScoreLabel: 'Очки ×2',
      blitzSolvedLabel: 'Решено',
      blitzTag: 'Блиц ×2',
      statDifficulty: 'Сложность',
      diffEasy: 'Лёгкая',
      diffMedium: 'Средняя',
      diffHard: 'Сложная',
      statTime: 'Время',
      statStreak: 'Побед подряд',
      riddleTitle: 'Загадка',
      riddleLoading: 'Загрузка загадки…',
      answerLabel: 'Ваш ответ',
      answerPh: 'Введите ваш ответ',
      checkBtn: 'Проверить ответ',
      hintBtn: '50/50 ({cost})',
      hintBought: '50/50 использована',
      hintPrefix: 'Подсказка: {text}',
      giveUpBtn: 'Показать разбор',
      nextBtn: 'Следующая загадка',
      fbEmpty: 'Сначала введите ответ.',
      fbCorrect: 'Верно! +{points}. {explain}',
      fbWrong: 'Неверно. Правильный ответ: {answer}. {explain} Серия побед сброшена.',
      fbRevealed: 'Ответ: {answer}. {explain}',
      fbBlitzCorrect: 'Верно! +{points}. Следующая загадка уже здесь.',
      fbBlitzWrong: 'Неверно. Ответ: {answer}. {explain}',
      notEnough: 'Не хватает очков: подсказка стоит {cost}.',
      blitzOver: 'Время вышло!',
      blitzAgain: 'Сыграть ещё раз',
      blitzResult: 'Решено загадок: {solved}. Заработано: {points}.',
      blitzAborted: 'Блиц прерван. Заработанные очки сохранены.',

      solverHidden: 'ИИ-решатель загадок от друга',
      friendTitle: 'Загадка от друга',
      friendSub: 'Вставьте условие текстом, загрузите скриншот или используйте оба варианта сразу.',
      tplLabel: 'Быстрые примеры — нажмите, чтобы подставить',
      tplSheep: 'Овцы фермера',
      tplSwitches: 'Три выключателя',
      tplRiver: 'Волк, коза и капуста',
      tplMonths: 'Месяцы с 28 днями',
      condLabel: 'Условие загадки',
      condPh: 'Вставьте текст загадки сюда…',
      dropAria: 'Загрузить скриншот загадки',
      dropText: 'Перетащите скриншот сюда или нажмите, чтобы выбрать файл',
      dropSub: 'Также можно вставить изображение из буфера обмена (Ctrl+V)',
      previewAlt: 'Предпросмотр загруженного скриншота',
      removeImgAria: 'Удалить изображение',
      solveBtn: 'Разгадать загадку',
      loaderText: 'ИИ анализирует загадку…',
      resTrickTitle: 'В чём подвох',
      resLogicTitle: 'Пошаговая логика',
      resAnswerTitle: 'Точный ответ',
      copyBtn: 'Скопировать разбор',
      copied: 'Скопировано ✓',
      copyHint: 'Текст разбора можно сразу отправить другу в мессенджер.',
      copyFail: 'Не удалось скопировать. Выделите текст вручную.',
      copyHeader: 'Разбор загадки от LogicLab',
      copyCondition: 'Условие',
      imgNotImage: 'Нужен файл изображения (PNG, JPG, WEBP и т. п.).',
      imgTooBig: 'Файл слишком большой. Максимум — 15 МБ.',
      imgFail: 'Не удалось прочитать изображение. Попробуйте PNG или JPG.',
      imgAdded: 'Изображение добавлено.',
      needInput: 'Добавьте текст загадки или скриншот.',
      needKey: 'Сначала укажите API-ключ в настройках.',
      solved: 'Разбор готов — откройте нужный раздел.',
      errKey: 'API-ключ отклонён. Проверьте ключ и выбранного провайдера.',
      errCredits: 'На счёте OpenRouter недостаточно средств.',
      errLimit: 'Превышен лимит запросов. Подождите немного и повторите.',
      errServer: 'Сервис ИИ временно недоступен. Повторите позже.',
      errNetwork: 'Нет связи с сервисом ИИ. Проверьте интернет-соединение.',
      errTimeout: 'ИИ отвечает слишком долго. Повторите попытку.',
      errEmpty: 'ИИ не вернул ответ. Попробуйте переформулировать условие.',
      errApi: 'Ошибка API ({status}): {message}',
      notGiven: 'ИИ не заполнил этот раздел.',

      lbTitle: 'Рейтинг игроков',
      lbSub: 'Таблица лидеров по очкам. Ваше место обновляется вместе с балансом.',
      lbSummary: 'Ваше место: {rank} из {total}. Баланс: {points}.',
      lbYou: 'Вы',

      footer: 'LogicLab — тренируйте логику и разгадывайте головоломки с ИИ.',
      profCreateTitle: 'Создайте профиль',
      profCreateSub: 'Придумайте никнейм и выберите аватар. За регистрацию вы получите 50 стартовых очков.',
      profEditTitle: 'Ваш профиль',
      profEditSub: 'Измените никнейм или аватар. Статистика сохранится.',
      profStart: 'Начать игру',
      profPoints: 'Очки',
      profSolved: 'Решено',
      profErrors: 'Ошибки',
      nickLabel: 'Никнейм',
      nickPh: 'От 2 до 16 символов',
      nickError: 'Никнейм должен содержать от 2 до 16 символов.',
      avatarLegend: 'Аватар',
      welcome: 'Добро пожаловать, {name}! Вам начислено {points}.',
      profSaved: 'Профиль сохранён.',
      close: 'Закрыть',
      save: 'Сохранить',
      apiSub: 'Ключ хранится только в вашем браузере и используется для запросов к выбранному провайдеру.',
      providerLabel: 'Провайдер',
      apiKeyLabel: 'API-ключ',
      apiKeyPh: 'Вставьте ваш API-ключ',
      apiSaved: 'Настройки сохранены.',
      apiRemoved: 'Ключ удалён.',
      storageFail: 'Браузер не разрешает сохранять данные: прогресс пропадёт после закрытия страницы.'
    },

    en: {
      docTitle: 'LogicLab — logic riddles and an AI solver',
      docDesc: 'LogicLab — a logic riddle platform with an AI puzzle solver for text and screenshots.',
      logoAria: 'LogicLab — go to the main menu',
      langAria: 'Interface language',
      openProfile: 'Open profile',
      editProfile: 'Edit profile',
      titlePoints: 'Points',
      titleSolved: 'Solved correctly',
      titleErrors: 'Mistakes',
      apiSettings: 'API settings',

      hubHello: 'Hi,',
      hubGuest: 'player',
      hubSubtitle: 'Choose what to do today.',
      modePlayTitle: 'Solve riddles',
      modePlayDesc: 'Classic riddles on three difficulty levels. Correct answers earn you points.',
      modePlayBadge: '+10 / +15 / +25 points',
      modeSolverTitle: 'A friend’s riddle',
      modeSolverDesc: 'Paste the text or a screenshot of a riddle — the AI finds the trick and explains the solution step by step.',
      modeSolverBadge: 'Text and screenshots',
      modeLbTitle: 'Leaderboard',
      modeLbDesc: 'Compare your points with other players and climb up the table.',
      hubRank: 'Your rank: {rank}',
      modeBlitzTitle: 'Timed blitz (60 sec)',
      modeBlitzDesc: 'One minute to solve as many riddles as you can. All points are doubled (×2).',
      modeBlitzBadge: '60 seconds, points ×2',

      dailyTitle: 'Riddle of the day',
      dailyDesc: 'One tricky puzzle a day. A correct answer earns +50 points, and a new one arrives tomorrow.',
      dailyBtn: 'Solve now',
      dailySolved: 'Solved ✓',
      dailyRevealed: 'Solution opened',
      dailyDoneToast: 'Today’s riddle is already closed. A new one arrives tomorrow.',
      dailyNewDay: 'It is a new day — a new riddle is waiting for you.',
      dailyTag: 'Riddle of the day · +50',

      progTitle: 'Your progress',
      lvl1: 'Novice',
      lvl2: 'Apprentice',
      lvl3: 'Logician',
      lvl4: 'Expert',
      lvl5: 'Logic master',
      levelMeta: 'Level {n} of {total}',
      levelHint: 'Earn {points} more to reach “{name}”.',
      levelMax: 'You have reached the top level!',
      overtakeTitle: 'To overtake the next player',
      overtakeUnit: 'points',
      overtakeWho: 'Ahead of you: {avatar} {name} — {points}',
      overtakeLeader: 'You are in first place!',
      achTitle: 'Achievements',
      achFirstWin: 'First win',
      achFirstWinDesc: 'Solve any riddle',
      achStreak: '5 in a row',
      achStreakDesc: '5 correct answers with no mistakes',
      achBlitz: 'Blitz master',
      achBlitzDesc: 'Solve 5 riddles in one blitz',
      achAi: 'AI’s friend',
      achAiDesc: 'Get a breakdown from the AI solver',
      achLocked: 'Locked',
      achUnlocked: 'Unlocked',
      achToast: '🏆 New achievement: “{name}”',
      levelUpToast: '⬆️ New level: “{name}”',
      factTitle: 'Logic fact of the day',
      factBtn: 'Another fact',

      playHidden: 'Game mode: guess the riddle',
      back: 'Main menu',
      blitzTimeLabel: 'Time left',
      blitzScoreLabel: 'Points ×2',
      blitzSolvedLabel: 'Solved',
      blitzTag: 'Blitz ×2',
      statDifficulty: 'Difficulty',
      diffEasy: 'Easy',
      diffMedium: 'Medium',
      diffHard: 'Hard',
      statTime: 'Time',
      statStreak: 'Win streak',
      riddleTitle: 'Riddle',
      riddleLoading: 'Loading a riddle…',
      answerLabel: 'Your answer',
      answerPh: 'Type your answer',
      checkBtn: 'Check answer',
      hintBtn: '50/50 ({cost})',
      hintBought: '50/50 used',
      hintPrefix: 'Hint: {text}',
      giveUpBtn: 'Show solution',
      nextBtn: 'Next riddle',
      fbEmpty: 'Type an answer first.',
      fbCorrect: 'Correct! +{points}. {explain}',
      fbWrong: 'Not quite. Correct answer: {answer}. {explain} Your streak has been reset.',
      fbRevealed: 'Answer: {answer}. {explain}',
      fbBlitzCorrect: 'Correct! +{points}. The next riddle is here.',
      fbBlitzWrong: 'Wrong. Answer: {answer}. {explain}',
      notEnough: 'Not enough points: a hint costs {cost}.',
      blitzOver: 'Time is up!',
      blitzAgain: 'Play again',
      blitzResult: 'Riddles solved: {solved}. Earned: {points}.',
      blitzAborted: 'Blitz stopped. The points you earned are saved.',

      solverHidden: 'AI solver for a friend’s riddle',
      friendTitle: 'A friend’s riddle',
      friendSub: 'Paste the puzzle as text, upload a screenshot, or use both.',
      tplLabel: 'Quick examples — click to insert',
      tplSheep: 'The farmer’s sheep',
      tplSwitches: 'Three switches',
      tplRiver: 'Wolf, goat and cabbage',
      tplMonths: 'Months with 28 days',
      condLabel: 'Riddle text',
      condPh: 'Paste the riddle here…',
      dropAria: 'Upload a screenshot of the riddle',
      dropText: 'Drag a screenshot here or click to choose a file',
      dropSub: 'You can also paste an image from the clipboard (Ctrl+V)',
      previewAlt: 'Preview of the uploaded screenshot',
      removeImgAria: 'Remove image',
      solveBtn: 'Solve the riddle',
      loaderText: 'The AI is analysing the riddle…',
      resTrickTitle: 'What’s the trick',
      resLogicTitle: 'Step-by-step logic',
      resAnswerTitle: 'Exact answer',
      copyBtn: 'Copy the breakdown',
      copied: 'Copied ✓',
      copyHint: 'You can send this text straight to your friend in a messenger.',
      copyFail: 'Could not copy. Please select the text manually.',
      copyHeader: 'Riddle breakdown from LogicLab',
      copyCondition: 'Riddle',
      imgNotImage: 'Please choose an image file (PNG, JPG, WEBP, etc.).',
      imgTooBig: 'The file is too large. The limit is 15 MB.',
      imgFail: 'Could not read the image. Try PNG or JPG.',
      imgAdded: 'Image added.',
      needInput: 'Add the riddle text or a screenshot.',
      needKey: 'Add your API key in the settings first.',
      solved: 'The breakdown is ready — open any section.',
      errKey: 'The API key was rejected. Check the key and the selected provider.',
      errCredits: 'Your OpenRouter account does not have enough credits.',
      errLimit: 'Rate limit exceeded. Wait a moment and try again.',
      errServer: 'The AI service is temporarily unavailable. Try again later.',
      errNetwork: 'Cannot reach the AI service. Check your internet connection.',
      errTimeout: 'The AI is taking too long. Please try again.',
      errEmpty: 'The AI returned no answer. Try rephrasing the riddle.',
      errApi: 'API error ({status}): {message}',
      notGiven: 'The AI left this section empty.',

      lbTitle: 'Leaderboard',
      lbSub: 'Players ranked by points. Your place updates together with your balance.',
      lbSummary: 'Your rank: {rank} of {total}. Balance: {points}.',
      lbYou: 'You',

      footer: 'LogicLab — train your logic and crack puzzles with AI.',
      profCreateTitle: 'Create your profile',
      profCreateSub: 'Pick a nickname and an avatar. You get 50 starting points for signing up.',
      profEditTitle: 'Your profile',
      profEditSub: 'Change your nickname or avatar. Your stats stay.',
      profStart: 'Start playing',
      profPoints: 'Points',
      profSolved: 'Solved',
      profErrors: 'Mistakes',
      nickLabel: 'Nickname',
      nickPh: '2 to 16 characters',
      nickError: 'A nickname must be 2 to 16 characters long.',
      avatarLegend: 'Avatar',
      welcome: 'Welcome, {name}! You received {points}.',
      profSaved: 'Profile saved.',
      close: 'Close',
      save: 'Save',
      apiSub: 'The key is stored only in your browser and used for requests to the selected provider.',
      providerLabel: 'Provider',
      apiKeyLabel: 'API key',
      apiKeyPh: 'Paste your API key',
      apiSaved: 'Settings saved.',
      apiRemoved: 'Key removed.',
      storageFail: 'Your browser blocks saving data: progress will be lost when the page is closed.'
    },

    uz: {
      docTitle: 'LogicLab — mantiqiy topishmoqlar va sunʼiy intellekt yechuvchisi',
      docDesc: 'LogicLab — mantiqiy topishmoqlar platformasi hamda matn va skrinshot boʻyicha sunʼiy intellekt yechuvchisi.',
      logoAria: 'LogicLab — bosh menyuga',
      langAria: 'Interfeys tili',
      openProfile: 'Profilni ochish',
      editProfile: 'Profilni tahrirlash',
      titlePoints: 'Ochkolar',
      titleSolved: 'Toʻgʻri yechilgan',
      titleErrors: 'Xatolar',
      apiSettings: 'API sozlamalari',

      hubHello: 'Salom,',
      hubGuest: 'oʻyinchi',
      hubSubtitle: 'Bugun nima bilan shugʻullanamiz?',
      modePlayTitle: 'Masala yechish',
      modePlayDesc: 'Uch darajadagi klassik topishmoqlar. Toʻgʻri javoblar uchun ochko olasiz.',
      modePlayBadge: '+10 / +15 / +25 ochko',
      modeSolverTitle: 'Doʻst topishmogʻi',
      modeSolverDesc: 'Topishmoq matnini yoki skrinshotini joylang — sunʼiy intellekt hiylasini topib, yechimni qadamma-qadam tushuntiradi.',
      modeSolverBadge: 'Matn va skrinshotlar',
      modeLbTitle: 'Oʻyinchilar reytingi',
      modeLbDesc: 'Ochkolaringizni boshqa oʻyinchilar bilan solishtiring va jadvalda yuqoriga koʻtariling.',
      hubRank: 'Oʻrningiz: {rank}',
      modeBlitzTitle: 'Vaqtli blits (60 soniya)',
      modeBlitzDesc: 'Bir daqiqada imkon qadar koʻp topishmoq yeching. Barcha ochkolar ikki barobar (×2).',
      modeBlitzBadge: '60 soniya, ochko ×2',

      dailyTitle: 'Kun topishmogʻi',
      dailyDesc: 'Sutkasiga bitta murakkab masala. Toʻgʻri javob +50 ochko beradi, ertaga esa yangisi chiqadi.',
      dailyBtn: 'Hozir yechish',
      dailySolved: 'Yechildi ✓',
      dailyRevealed: 'Yechim ochilgan',
      dailyDoneToast: 'Bugungi topishmoq yopilgan. Yangisi ertaga chiqadi.',
      dailyNewDay: 'Yangi kun boshlandi — sizni yangi topishmoq kutmoqda.',
      dailyTag: 'Kun topishmogʻi · +50',

      progTitle: 'Natijangiz',
      lvl1: 'Yangi oʻyinchi',
      lvl2: 'Shogird',
      lvl3: 'Mantiqchi',
      lvl4: 'Ekspert',
      lvl5: 'Mantiq ustasi',
      levelMeta: '{total} darajadan {n}-daraja',
      levelHint: '«{name}» darajasigacha yana {points} yigʻish kerak.',
      levelMax: 'Siz eng yuqori darajaga yetdingiz!',
      overtakeTitle: 'Keyingi oʻyinchidan oʻtishgacha',
      overtakeUnit: 'ochko',
      overtakeWho: 'Oldinda: {avatar} {name} — {points}',
      overtakeLeader: 'Siz birinchi oʻrindasiz!',
      achTitle: 'Yutuqlar',
      achFirstWin: 'Birinchi gʻalaba',
      achFirstWinDesc: 'Istalgan topishmoqni yeching',
      achStreak: 'Ketma-ket 5 ta',
      achStreakDesc: 'Xatosiz 5 ta toʻgʻri javob',
      achBlitz: 'Blits ustasi',
      achBlitzDesc: 'Bitta blitsda 5 ta topishmoq yeching',
      achAi: 'SI doʻsti',
      achAiDesc: 'SI yechuvchisidan tahlil oling',
      achLocked: 'Yopiq',
      achUnlocked: 'Ochilgan',
      achToast: '🏆 Yangi yutuq: «{name}»',
      levelUpToast: '⬆️ Yangi daraja: «{name}»',
      factTitle: 'Kunning mantiqiy fakti',
      factBtn: 'Boshqa fakt',

      playHidden: 'Oʻyin rejimi: topishmoqni toping',
      back: 'Bosh menyuga',
      blitzTimeLabel: 'Qoldi',
      blitzScoreLabel: 'Ochko ×2',
      blitzSolvedLabel: 'Yechildi',
      blitzTag: 'Blits ×2',
      statDifficulty: 'Murakkablik',
      diffEasy: 'Oson',
      diffMedium: 'Oʻrtacha',
      diffHard: 'Qiyin',
      statTime: 'Vaqt',
      statStreak: 'Ketma-ket gʻalaba',
      riddleTitle: 'Topishmoq',
      riddleLoading: 'Topishmoq yuklanmoqda…',
      answerLabel: 'Javobingiz',
      answerPh: 'Javobingizni yozing',
      checkBtn: 'Javobni tekshirish',
      hintBtn: '50/50 ({cost})',
      hintBought: '50/50 ishlatilgan',
      hintPrefix: 'Maslahat: {text}',
      giveUpBtn: 'Yechimni koʻrsatish',
      nextBtn: 'Keyingi topishmoq',
      fbEmpty: 'Avval javob yozing.',
      fbCorrect: 'Toʻgʻri! +{points}. {explain}',
      fbWrong: 'Notoʻgʻri. Toʻgʻri javob: {answer}. {explain} Gʻalabalar seriyasi uzildi.',
      fbRevealed: 'Javob: {answer}. {explain}',
      fbBlitzCorrect: 'Toʻgʻri! +{points}. Keyingi topishmoq tayyor.',
      fbBlitzWrong: 'Notoʻgʻri. Javob: {answer}. {explain}',
      notEnough: 'Ochko yetarli emas: maslahat narxi {cost}.',
      blitzOver: 'Vaqt tugadi!',
      blitzAgain: 'Yana oʻynash',
      blitzResult: 'Yechilgan topishmoqlar: {solved}. Yigʻildi: {points}.',
      blitzAborted: 'Blits toʻxtatildi. Yigʻilgan ochkolar saqlandi.',

      solverHidden: 'Doʻst topishmogʻi uchun SI yechuvchisi',
      friendTitle: 'Doʻstingizdan topishmoq',
      friendSub: 'Shartni matn sifatida joylang, skrinshot yuklang yoki ikkalasidan ham foydalaning.',
      tplLabel: 'Tezkor namunalar — qoʻyish uchun bosing',
      tplSheep: 'Fermerning qoʻylari',
      tplSwitches: 'Uchta tugma',
      tplRiver: 'Boʻri, echki va karam',
      tplMonths: '28 kunlik oylar',
      condLabel: 'Topishmoq sharti',
      condPh: 'Topishmoq matnini shu yerga joylang…',
      dropAria: 'Topishmoq skrinshotini yuklash',
      dropText: 'Skrinshotni shu yerga torting yoki fayl tanlash uchun bosing',
      dropSub: 'Rasmni vaqtinchalik xotiradan ham joylash mumkin (Ctrl+V)',
      previewAlt: 'Yuklangan skrinshot koʻrinishi',
      removeImgAria: 'Rasmni olib tashlash',
      solveBtn: 'Topishmoqni yechish',
      loaderText: 'SI topishmoqni tahlil qilmoqda…',
      resTrickTitle: 'Hiylasi nimada',
      resLogicTitle: 'Qadamma-qadam mantiq',
      resAnswerTitle: 'Aniq javob',
      copyBtn: 'Tahlilni nusxalash',
      copied: 'Nusxalandi ✓',
      copyHint: 'Tahlil matnini doʻstingizga messenjerda darhol yuborishingiz mumkin.',
      copyFail: 'Nusxalab boʻlmadi. Matnni qoʻlda belgilang.',
      copyHeader: 'LogicLab topishmoq tahlili',
      copyCondition: 'Shart',
      imgNotImage: 'Rasm fayli kerak (PNG, JPG, WEBP va h. k.).',
      imgTooBig: 'Fayl juda katta. Eng koʻpi — 15 MB.',
      imgFail: 'Rasmni oʻqib boʻlmadi. PNG yoki JPG sinab koʻring.',
      imgAdded: 'Rasm qoʻshildi.',
      needInput: 'Topishmoq matnini yoki skrinshotini qoʻshing.',
      needKey: 'Avval sozlamalarda API kalitini kiriting.',
      solved: 'Tahlil tayyor — kerakli boʻlimni oching.',
      errKey: 'API kaliti rad etildi. Kalit va tanlangan provayderni tekshiring.',
      errCredits: 'OpenRouter hisobida mablagʻ yetarli emas.',
      errLimit: 'Soʻrovlar chegarasi oshdi. Biroz kutib, qayta urining.',
      errServer: 'SI xizmati vaqtincha ishlamayapti. Keyinroq urinib koʻring.',
      errNetwork: 'SI xizmati bilan aloqa yoʻq. Internet ulanishini tekshiring.',
      errTimeout: 'SI juda uzoq javob bermoqda. Qayta urinib koʻring.',
      errEmpty: 'SI javob qaytarmadi. Shartni boshqacha yozib koʻring.',
      errApi: 'API xatosi ({status}): {message}',
      notGiven: 'SI bu boʻlimni toʻldirmadi.',

      lbTitle: 'Oʻyinchilar reytingi',
      lbSub: 'Ochkolar boʻyicha yetakchilar jadvali. Oʻrningiz balans bilan birga yangilanadi.',
      lbSummary: 'Oʻrningiz: {total} tadan {rank}. Balans: {points}.',
      lbYou: 'Siz',

      footer: 'LogicLab — mantiqni mashq qiling va jumboqlarni SI bilan yeching.',
      profCreateTitle: 'Profil yarating',
      profCreateSub: 'Taxallus oʻylab toping va avatar tanlang. Roʻyxatdan oʻtganingiz uchun 50 boshlangʻich ochko beriladi.',
      profEditTitle: 'Profilingiz',
      profEditSub: 'Taxallus yoki avatarni oʻzgartiring. Statistika saqlanadi.',
      profStart: 'Oʻyinni boshlash',
      profPoints: 'Ochkolar',
      profSolved: 'Yechildi',
      profErrors: 'Xatolar',
      nickLabel: 'Taxallus',
      nickPh: '2 dan 16 tagacha belgi',
      nickError: 'Taxallus 2 dan 16 tagacha belgidan iborat boʻlishi kerak.',
      avatarLegend: 'Avatar',
      welcome: 'Xush kelibsiz, {name}! Sizga {points} berildi.',
      profSaved: 'Profil saqlandi.',
      close: 'Yopish',
      save: 'Saqlash',
      apiSub: 'Kalit faqat brauzeringizda saqlanadi va tanlangan provayderga soʻrov yuborishda ishlatiladi.',
      providerLabel: 'Provayder',
      apiKeyLabel: 'API kaliti',
      apiKeyPh: 'API kalitingizni joylang',
      apiSaved: 'Sozlamalar saqlandi.',
      apiRemoved: 'Kalit oʻchirildi.',
      storageFail: 'Brauzer maʼlumot saqlashga ruxsat bermayapti: sahifa yopilgach natijalar yoʻqoladi.'
    }
  };

  const POINT_FORMS = {
    ru: { one: 'очко', few: 'очка', many: 'очков', other: 'очка' },
    en: { one: 'point', other: 'points' },
    uz: { other: 'ochko' }
  };

  /* ======================================================================
     3. Загадки, факты, быстрые примеры, соперники
     В каждой загадке: q — условие, a — принимаемые ответы (первый показывается
     в разборе), h — подсказка, e — объяснение. units — слова, которые можно
     дописать к числовому ответу («9 овец»).
     ====================================================================== */
  const UNITS = {
    sheep: ['овца', 'овцы', 'овец', 'sheep', 'qoy', 'ta'],
    months: ['месяц', 'месяца', 'месяцев', 'все', 'month', 'months', 'all', 'oy', 'oyda', 'ta'],
    minutes: ['минута', 'минуты', 'минут', 'мин', 'minute', 'minutes', 'min', 'mins', 'daqiqa', 'daqiqada', 'за', 'через', 'in', 'after'],
    coins: ['монета', 'монеты', 'монет', 'coin', 'coins', 'tanga'],
    days: ['день', 'дня', 'дней', 'й', 'ый', 'ой', 'на', 'day', 'days', 'on', 'kun', 'kuni', 'kunda'],
    socks: ['носок', 'носка', 'носков', 'sock', 'socks', 'paypoq', 'ta'],
    kids: ['ребенок', 'ребенка', 'детей', 'дети', 'child', 'children', 'kids', 'bola', 'farzand', 'ta'],
    times: ['раз', 'раза', 'time', 'times', 'marta', 'only', 'только'],
    weighings: ['взвешивание', 'взвешивания', 'взвешиваний', 'раз', 'раза', 'за', 'weighing', 'weighings', 'times', 'marta', 'ta'],
    trips: ['переправа', 'переправы', 'переправ', 'рейс', 'рейса', 'рейсов', 'раз', 'раза', 'crossing', 'crossings', 'trips', 'times', 'marta', 'ta', 'qatnov'],
    degrees: ['градус', 'градуса', 'градусов', 'degree', 'degrees', 'gradus', 'daraja'],
    doors: ['дверь', 'двери', 'дверей', 'door', 'doors', 'eshik', 'ta'],
    races: ['забег', 'забега', 'забегов', 'заезд', 'заезда', 'заездов', 'race', 'races', 'poyga', 'ta', 'marta']
  };

  const RIDDLES = [
    /* ---------- Лёгкие ---------- */
    {
      id: 'e1', level: 'easy',
      q: {
        ru: 'У меня нет рта, но я отвечаю. Нет ушей, но я повторяю услышанное. Чаще всего меня встречают в горах. Что я?',
        en: 'I have no mouth, yet I answer. I have no ears, yet I repeat what I hear. You often meet me in the mountains. What am I?',
        uz: 'Ogʻzim yoʻq, lekin javob beraman. Qulogʻim yoʻq, lekin eshitganimni takrorlayman. Meni koʻproq togʻlarda uchratasiz. Men nimaman?'
      },
      a: { ru: ['эхо'], en: ['echo', 'an echo'], uz: ['aks-sado', 'aks sado', 'akssado', 'sado', 'exo', 'aksi sado'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['Эхо', 'Ветер', 'Тень', 'Гром'], en: ['An echo', 'The wind', 'A shadow', 'Thunder'], uz: ['Aks-sado', 'Shamol', 'Soya', 'Momaqaldiroq'] }, c: 0,
      h: { ru: 'Это не живое существо, а явление, связанное со звуком.', en: 'It is not alive; it is something that happens to sound.', uz: 'Bu tirik mavjudot emas, tovush bilan bogʻliq hodisa.' },
      e: { ru: 'Эхо — это отражённый звук: оно «отвечает» вам вашими же словами.', en: 'An echo is reflected sound: it answers you with your own words.', uz: 'Aks-sado — qaytgan tovush: u sizga oʻz soʻzlaringiz bilan javob beradi.' }
    },
    {
      id: 'e2', level: 'easy', units: 'sheep',
      q: {
        ru: 'У фермера было 17 овец. Все, кроме девяти, разбежались. Сколько овец осталось у фермера?',
        en: 'A farmer had 17 sheep. All but nine ran away. How many sheep does the farmer have left?',
        uz: 'Fermerning 17 ta qoʻyi bor edi. Toʻqqiztasidan boshqa hammasi qochib ketdi. Fermerda nechta qoʻy qoldi?'
      },
      a: { ru: ['9', 'девять'], en: ['9', 'nine'], uz: ['9', 'toʻqqiz', 'toʻqqizta'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['9', '8', '17', '0'], en: ['9', '8', '17', '0'], uz: ['9', '8', '17', '0'] }, c: 0,
      h: { ru: 'Перечитайте слова «все, кроме».', en: 'Read the words “all but” again.', uz: '«Boshqa hammasi» soʻzlarini qayta oʻqing.' },
      e: { ru: '«Все, кроме девяти» означает, что девять овец остались на месте.', en: '“All but nine” means that nine sheep stayed.', uz: '«Toʻqqiztasidan boshqa hammasi» — demak, toʻqqiztasi qolgan.' }
    },
    {
      id: 'e3', level: 'easy',
      q: {
        ru: 'Что становится тем мокрее, чем больше оно вытирает?',
        en: 'What gets wetter the more it dries?',
        uz: 'Nima qancha koʻp artsa, shuncha hoʻl boʻladi?'
      },
      a: { ru: ['полотенце'], en: ['towel', 'a towel'], uz: ['sochiq'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['Полотенце', 'Мыло', 'Зонт', 'Расчёска'], en: ['A towel', 'A bar of soap', 'An umbrella', 'A comb'], uz: ['Sochiq', 'Sovun', 'Soyabon', 'Taroq'] }, c: 0,
      h: { ru: 'Эта вещь висит в ванной.', en: 'It hangs in the bathroom.', uz: 'Bu buyum hammomda osigʻliq turadi.' },
      e: { ru: 'Полотенце забирает влагу с вас и само намокает.', en: 'A towel takes the water off you and gets wet itself.', uz: 'Sochiq sizdagi namni oladi va oʻzi hoʻl boʻladi.' }
    },
    {
      id: 'e4', level: 'easy',
      q: {
        ru: 'Чем больше из неё берёшь, тем больше она становится. Что это?',
        en: 'The more you take away from it, the bigger it gets. What is it?',
        uz: 'Undan qancha koʻp olsangiz, shuncha kattalashadi. Bu nima?'
      },
      a: { ru: ['яма', 'дыра', 'ямка'], en: ['hole', 'a hole', 'pit', 'a pit'], uz: ['chuqur', 'chuqurlik', 'oʻra', 'teshik'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['Яма', 'Гора', 'Куча песка', 'Воздушный шар'], en: ['A hole', 'A mountain', 'A pile of sand', 'A balloon'], uz: ['Chuqur', 'Togʻ', 'Qum uyumi', 'Shar'] }, c: 0,
      h: { ru: 'Возьмите в руки лопату.', en: 'Grab a shovel.', uz: 'Qoʻlingizga belkurak oling.' },
      e: { ru: 'Чем больше земли вынимаешь из ямы, тем она больше.', en: 'The more earth you dig out of a hole, the bigger it is.', uz: 'Chuqurdan qancha koʻp tuproq olsangiz, u shuncha kattalashadi.' }
    },
    {
      id: 'e5', level: 'easy',
      q: {
        ru: 'Весь солнечный день она ходит за вами по пятам, а в полной темноте исчезает. Что это?',
        en: 'It follows you everywhere on a sunny day but vanishes in complete darkness. What is it?',
        uz: 'Quyoshli kunda ortingizdan qolmaydi, qorongʻida esa gʻoyib boʻladi. Bu nima?'
      },
      a: { ru: ['тень', 'моя тень'], en: ['shadow', 'a shadow', 'my shadow', 'your shadow'], uz: ['soya', 'soyam', 'soyangiz'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['Тень', 'Эхо', 'Отражение', 'Дым'], en: ['A shadow', 'An echo', 'A reflection', 'Smoke'], uz: ['Soya', 'Aks-sado', 'Akslanish', 'Tutun'] }, c: 0,
      h: { ru: 'Для её появления нужен свет.', en: 'It needs light to appear.', uz: 'U paydo boʻlishi uchun yorugʻlik kerak.' },
      e: { ru: 'Тень появляется, когда тело загораживает свет; без света тени нет.', en: 'A shadow appears when a body blocks light; no light means no shadow.', uz: 'Soya jism yorugʻlikni toʻsganda paydo boʻladi; yorugʻlik boʻlmasa, soya ham yoʻq.' }
    },
    {
      id: 'e6', level: 'easy', units: 'months',
      q: {
        ru: 'Сколько месяцев в году имеют 28 дней?',
        en: 'How many months of the year have 28 days?',
        uz: 'Yilning nechta oyida 28 kun bor?'
      },
      a: { ru: ['12', 'двенадцать', 'все', 'все месяцы'], en: ['12', 'twelve', 'all', 'all of them'], uz: ['12', 'oʻn ikki', 'oʻn ikkita', 'hammasi', 'barchasi', 'hamma oyda'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['12', '1', '6', '7'], en: ['12', '1', '6', '7'], uz: ['12', '1', '6', '7'] }, c: 0,
      h: { ru: 'Вопрос не только о тех месяцах, где ровно 28 дней.', en: 'The question is not only about months with exactly 28 days.', uz: 'Savol faqat aynan 28 kunlik oylar haqida emas.' },
      e: { ru: 'В каждом из 12 месяцев есть как минимум 28 дней.', en: 'Every one of the 12 months has at least 28 days.', uz: '12 oyning har birida kamida 28 kun bor.' }
    },
    {
      id: 'e7', level: 'easy',
      q: {
        ru: 'Что исчезает, стоит только произнести его название?',
        en: 'What disappears the moment you say its name?',
        uz: 'Nomini aytishingiz bilan nima yoʻqoladi?'
      },
      a: { ru: ['тишина', 'молчание'], en: ['silence', 'quiet'], uz: ['jimlik', 'sukunat', 'sukut'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['Тишина', 'Темнота', 'Туман', 'Эхо'], en: ['Silence', 'Darkness', 'Fog', 'An echo'], uz: ['Jimlik', 'Qorongʻilik', 'Tuman', 'Aks-sado'] }, c: 0,
      h: { ru: 'Это связано со звуками, а точнее — с их отсутствием.', en: 'It is about sounds, or rather the lack of them.', uz: 'Bu tovushlar, toʻgʻrirogʻi, ularning yoʻqligi bilan bogʻliq.' },
      e: { ru: 'Произнося слово «тишина», вы её нарушаете.', en: 'By saying “silence” out loud you break it.', uz: '«Jimlik» soʻzini aytsangiz, uni buzasiz.' }
    },
    {
      id: 'e8', level: 'easy',
      q: {
        ru: 'Это принадлежит вам, но другие пользуются этим гораздо чаще, чем вы. Что это?',
        en: 'It belongs to you, but other people use it far more often than you do. What is it?',
        uz: 'U sizniki, lekin undan boshqalar sizga qaraganda ancha koʻp foydalanadi. Bu nima?'
      },
      a: { ru: ['имя', 'мое имя', 'ваше имя'], en: ['name', 'my name', 'your name'], uz: ['ism', 'ismim', 'ismingiz', 'isming'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['Имя', 'Телефон', 'Дом', 'Возраст'], en: ['Your name', 'Your phone', 'Your house', 'Your age'], uz: ['Ism', 'Telefon', 'Uy', 'Yosh'] }, c: 0,
      h: { ru: 'Это дают человеку при рождении.', en: 'You receive it when you are born.', uz: 'Uni insonga tugʻilganda berishadi.' },
      e: { ru: 'Ваше имя чаще произносят окружающие, а не вы сами.', en: 'Others say your name much more often than you do.', uz: 'Ismingizni oʻzingizdan koʻra atrofdagilar koʻproq aytadi.' }
    },

    /* ---------- Средние ---------- */
    {
      id: 'm1', level: 'medium',
      q: {
        ru: 'Вы бежите марафон и обгоняете бегуна, который был на втором месте. На каком месте вы теперь?',
        en: 'You are running a race and overtake the runner in second place. What place are you in now?',
        uz: 'Siz poygada yugurib, ikkinchi oʻrindagi yuguruvchidan oʻtib ketdingiz. Endi nechanchi oʻrindasiz?'
      },
      a: {
        ru: ['на втором', '2', 'второе', 'второй', 'на втором месте', 'второе место', '2 место', 'на 2 месте', '2 м', 'на 2'],
        en: ['second', '2', '2nd', 'second place', '2nd place', 'in second', 'in second place'],
        uz: ['ikkinchi', '2', 'ikkinchi oʻrinda', 'ikkinchi oʻrin', '2-oʻrin', '2-oʻrinda', '2-chi']
      },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['На втором', 'На первом', 'На третьем', 'На последнем'], en: ['Second place', 'First place', 'Third place', 'Last place'], uz: ['Ikkinchi oʻrin', 'Birinchi oʻrin', 'Uchinchi oʻrin', 'Oxirgi oʻrin'] }, c: 0,
      h: { ru: 'Вы заняли чьё-то место. Чьё именно?', en: 'You took someone’s place. Whose exactly?', uz: 'Siz kimningdir oʻrnini egalladingiz. Aynan kimning?' },
      e: { ru: 'Вы заняли место того, кого обогнали, — второе. Лидер всё ещё впереди.', en: 'You took the place of the runner you passed — second. The leader is still ahead.', uz: 'Siz oʻtib ketgan yuguruvchining oʻrnini — ikkinchisini egalladingiz. Yetakchi hali oldinda.' }
    },
    {
      id: 'm2', level: 'medium', units: 'minutes',
      q: {
        ru: '5 станков за 5 минут делают 5 деталей. За сколько минут 100 станков сделают 100 деталей?',
        en: '5 machines make 5 parts in 5 minutes. How many minutes do 100 machines need to make 100 parts?',
        uz: '5 ta dastgoh 5 daqiqada 5 ta detal yasaydi. 100 ta dastgoh 100 ta detalni necha daqiqada yasaydi?'
      },
      a: { ru: ['5', 'пять'], en: ['5', 'five'], uz: ['5', 'besh'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['5', '100', '20', '1'], en: ['5', '100', '20', '1'], uz: ['5', '100', '20', '1'] }, c: 0,
      h: { ru: 'Посчитайте, сколько времени тратит один станок на одну деталь.', en: 'Work out how long one machine needs for one part.', uz: 'Bitta dastgoh bitta detalga qancha vaqt sarflashini hisoblang.' },
      e: { ru: 'Один станок делает одну деталь за 5 минут, значит 100 станков сделают 100 деталей тоже за 5 минут.', en: 'One machine makes one part in 5 minutes, so 100 machines make 100 parts in 5 minutes too.', uz: 'Bitta dastgoh bitta detalni 5 daqiqada yasaydi, demak 100 ta dastgoh 100 ta detalni ham 5 daqiqada yasaydi.' }
    },
    {
      id: 'm3', level: 'medium', units: 'coins',
      q: {
        ru: 'Бита и мяч вместе стоят 110 монет. Бита дороже мяча на 100 монет. Сколько монет стоит мяч?',
        en: 'A bat and a ball cost 110 coins together. The bat costs 100 coins more than the ball. How many coins does the ball cost?',
        uz: 'Tayoq va koptok birgalikda 110 tanga turadi. Tayoq koptokdan 100 tanga qimmat. Koptok necha tanga?'
      },
      a: { ru: ['5', 'пять'], en: ['5', 'five'], uz: ['5', 'besh'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['5', '10', '100', '15'], en: ['5', '10', '100', '15'], uz: ['5', '10', '100', '15'] }, c: 0,
      h: { ru: 'Ответ не 10: проверьте разницу в цене.', en: 'It is not 10: check the price difference.', uz: 'Javob 10 emas: narxlar farqini tekshiring.' },
      e: { ru: 'Мяч — x, бита — x + 100. Тогда 2x + 100 = 110, значит x = 5.', en: 'Ball = x, bat = x + 100. So 2x + 100 = 110 and x = 5.', uz: 'Koptok — x, tayoq — x + 100. 2x + 100 = 110, demak x = 5.' }
    },
    {
      id: 'm4', level: 'medium', units: 'days',
      q: {
        ru: 'Площадь кувшинок на пруду удваивается каждый день. Весь пруд зарастает за 48 дней. На какой день была закрыта половина пруда?',
        en: 'The area of lily pads on a pond doubles every day. The whole pond is covered in 48 days. On which day was half of it covered?',
        uz: 'Hovuzdagi nilufarlar egallagan maydon har kuni ikki barobar oshadi. Butun hovuz 48 kunda qoplanadi. Hovuzning yarmi nechanchi kuni qoplangan?'
      },
      a: { ru: ['47', 'сорок седьмой', 'на сорок седьмой', 'сорок семь'], en: ['47', 'forty seven', 'forty-seventh', '47th'], uz: ['47', 'qirq yettinchi', 'qirq yetti', '47-kun', '47-kuni', '47-chi'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['47', '24', '46', '25'], en: ['47', '24', '46', '25'], uz: ['47', '24', '46', '25'] }, c: 0,
      h: { ru: 'Идите от конца к началу.', en: 'Work backwards from the end.', uz: 'Oxiridan boshiga qarab fikrlang.' },
      e: { ru: 'За один день площадь удваивается, поэтому за день до полного зарастания была половина — это 47-й день.', en: 'The area doubles in one day, so one day before full cover it was half — day 47.', uz: 'Maydon bir kunda ikki barobar oshadi, shuning uchun toʻliq qoplanishidan bir kun oldin yarmi edi — 47-kun.' }
    },
    {
      id: 'm5', level: 'medium',
      q: {
        ru: 'У отца Лолы пять дочерей. Четырёх из них зовут Нана, Нене, Нини и Ноно. Как зовут пятую?',
        en: 'Lola’s father has five daughters. Four of them are called Nana, Nene, Nini and Nono. What is the fifth one called?',
        uz: 'Lolaning otasining besh qizi bor. Toʻrttasining ismi Nana, Nene, Nini va Nono. Beshinchisining ismi nima?'
      },
      a: { ru: ['Лола'], en: ['Lola'], uz: ['Lola'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['Лола', 'Нуну', 'Нана', 'Нина'], en: ['Lola', 'Nunu', 'Nana', 'Nina'], uz: ['Lola', 'Nunu', 'Nana', 'Nina'] }, c: 0,
      h: { ru: 'Прочитайте самые первые слова условия.', en: 'Read the very first words of the puzzle.', uz: 'Shartning eng birinchi soʻzlarini oʻqing.' },
      e: { ru: 'Речь об отце Лолы, значит Лола — одна из пяти дочерей.', en: 'It is Lola’s father, so Lola is one of the five daughters.', uz: 'Gap Lolaning otasi haqida, demak Lola besh qizdan biri.' }
    },
    {
      id: 'm6', level: 'medium', units: 'minutes',
      q: {
        ru: 'Врач дал вам 3 таблетки и велел принимать по одной каждые полчаса. Через сколько минут после первой вы примете последнюю?',
        en: 'A doctor gives you 3 pills and tells you to take one every half hour. How many minutes after the first pill do you take the last one?',
        uz: 'Shifokor sizga 3 ta tabletka berib, har yarim soatda bittadan ichishni aytdi. Birinchisidan necha daqiqa oʻtgach oxirgisini ichasiz?'
      },
      a: { ru: ['60', 'шестьдесят', '1 час', 'час', 'один час'], en: ['60', 'sixty', '1 hour', 'one hour', 'an hour', 'hour'], uz: ['60', 'oltmish', '1 soat', 'bir soat', 'bir soatdan keyin'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['60 минут', '90 минут', '30 минут', '120 минут'], en: ['60 minutes', '90 minutes', '30 minutes', '120 minutes'], uz: ['60 daqiqa', '90 daqiqa', '30 daqiqa', '120 daqiqa'] }, c: 0,
      h: { ru: 'Первую таблетку вы пьёте сразу.', en: 'You take the first pill right away.', uz: 'Birinchi tabletkani darhol ichasiz.' },
      e: { ru: 'Приёмы: 0, 30 и 60 минут. Между тремя таблетками только два промежутка.', en: 'You take them at 0, 30 and 60 minutes: three pills have only two gaps.', uz: 'Qabul vaqtlari: 0, 30 va 60-daqiqa. Uch tabletka orasida faqat ikkita oraliq bor.' }
    },
    {
      id: 'm7', level: 'medium', units: 'socks',
      q: {
        ru: 'В тёмной комнате в ящике лежат 10 чёрных и 10 белых носков. Какое наименьшее число носков нужно взять, чтобы точно получить пару одного цвета?',
        en: 'A drawer in a dark room holds 10 black and 10 white socks. What is the smallest number of socks you must take to be sure of a matching pair?',
        uz: 'Qorongʻi xonadagi tortmada 10 ta qora va 10 ta oq paypoq bor. Bir xil rangli juftlik aniq chiqishi uchun kamida nechta paypoq olish kerak?'
      },
      a: { ru: ['3', 'три'], en: ['3', 'three'], uz: ['3', 'uch', 'uchta'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['3', '2', '11', '10'], en: ['3', '2', '11', '10'], uz: ['3', '2', '11', '10'] }, c: 0,
      h: { ru: 'Цветов всего два. Представьте самый неудачный случай.', en: 'There are only two colours. Imagine the worst case.', uz: 'Rang atigi ikkita. Eng omadsiz holatni tasavvur qiling.' },
      e: { ru: 'Первые два носка могут быть разными, но третий обязательно совпадёт с одним из них.', en: 'The first two may differ, but the third must match one of them.', uz: 'Dastlabki ikkitasi har xil boʻlishi mumkin, ammo uchinchisi albatta ulardan biriga mos keladi.' }
    },
    {
      id: 'm8', level: 'medium', units: 'kids',
      q: {
        ru: 'В семье есть братья и сёстры. У каждого брата братьев столько же, сколько сестёр. У каждой сестры братьев вдвое больше, чем сестёр. Сколько всего детей в семье?',
        en: 'A family has brothers and sisters. Each brother has as many brothers as sisters. Each sister has twice as many brothers as sisters. How many children are there?',
        uz: 'Oilada oʻgʻil va qiz farzandlar bor. Har bir oʻgʻil bolaning aka-ukalari soni opa-singillari soniga teng. Har bir qizning aka-ukalari opa-singillaridan ikki barobar koʻp. Oilada jami nechta farzand bor?'
      },
      a: { ru: ['7', 'семь', 'семеро'], en: ['7', 'seven'], uz: ['7', 'yetti', 'yettita'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['7', '5', '6', '8'], en: ['7', '5', '6', '8'], uz: ['7', '5', '6', '8'] }, c: 0,
      h: { ru: 'Обозначьте число братьев и сестёр буквами и помните: себя не считают.', en: 'Use letters for brothers and sisters, and remember: nobody counts themselves.', uz: 'Oʻgʻil va qizlar sonini harf bilan belgilang va yodda tuting: hech kim oʻzini sanamaydi.' },
      e: { ru: 'Братьев b, сестёр s: b − 1 = s и b = 2(s − 1). Отсюда s = 3, b = 4, всего 7.', en: 'With b boys and g girls: b − 1 = g and b = 2(g − 1). So g = 3, b = 4, 7 in total.', uz: 'Oʻgʻillar b, qizlar q: b − 1 = q va b = 2(q − 1). Bundan q = 3, b = 4, jami 7.' }
    },

    /* ---------- Сложные ---------- */
    {
      id: 'h1', level: 'hard', units: 'times',
      q: {
        ru: 'За закрытой дверью три лампы накаливания, снаружи три выключателя, все выключены. Щёлкать выключателями можно сколько угодно. Сколько раз минимум нужно зайти в комнату, чтобы точно узнать, какой выключатель к какой лампе?',
        en: 'Three incandescent bulbs are behind a closed door; three switches, all off, are outside. You may flip them as much as you like. What is the minimum number of times you must enter the room to match every switch to its bulb?',
        uz: 'Yopiq eshik ortida uchta choʻgʻlanma lampa, tashqarida esa uchta oʻchirilgan tugma bor. Tugmalarni istagancha bosish mumkin. Qaysi tugma qaysi lampaga tegishli ekanini aniq bilish uchun xonaga kamida necha marta kirish kerak?'
      },
      a: { ru: ['1', 'один', 'один раз', 'однажды'], en: ['1', 'one', 'once'], uz: ['1', 'bir', 'bir marta'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['1', '2', '3', '4'], en: ['1', '2', '3', '4'], uz: ['1', '2', '3', '4'] }, c: 0,
      h: { ru: 'Лампа может сообщить не только светом.', en: 'A bulb can tell you something besides light.', uz: 'Lampa faqat yorugʻlik orqali emas, boshqa yoʻl bilan ham maʼlumot beradi.' },
      e: { ru: 'Включите первый на несколько минут, выключите, включите второй и войдите. Горит — второй, тёплая — первый, холодная — третий.', en: 'Turn on switch 1 for a few minutes, turn it off, turn on switch 2 and enter. Lit is 2, warm is 1, cold is 3.', uz: 'Birinchisini bir necha daqiqaga yoqib oʻchiring, ikkinchisini yoqing va kiring. Yonib turgani — 2, iligʻi — 1, sovugʻi — 3.' }
    },
    {
      id: 'h2', level: 'hard', units: 'weighings',
      q: {
        ru: 'Есть 8 одинаковых на вид шариков, один из них чуть тяжелее. За какое наименьшее число взвешиваний на чашечных весах без гирь его гарантированно можно найти?',
        en: 'You have 8 identical-looking balls, one slightly heavier. What is the minimum number of weighings on a balance scale that guarantees finding it?',
        uz: 'Koʻrinishi bir xil 8 ta sharcha bor, bittasi biroz ogʻirroq. Uni pallali tarozida kamida necha marta tortib aniq topish mumkin?'
      },
      a: { ru: ['2', 'два', 'за два'], en: ['2', 'two', 'twice'], uz: ['2', 'ikki', 'ikki marta'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['2', '3', '4', '1'], en: ['2', '3', '4', '1'], uz: ['2', '3', '4', '1'] }, c: 0,
      h: { ru: 'Делите шарики на три кучки, а не на две.', en: 'Split the balls into three groups, not two.', uz: 'Sharchalarni ikkiga emas, uch guruhga ajrating.' },
      e: { ru: 'Взвесьте 3 и 3. Тяжёлую тройку (или оставшуюся пару) проверьте вторым взвешиванием.', en: 'Weigh 3 against 3. Then check the heavier trio (or the leftover pair) with a second weighing.', uz: '3 taga 3 tani torting. Soʻng ogʻir uchlikni (yoki qolgan juftlikni) ikkinchi marta torting.' }
    },
    {
      id: 'h3', level: 'hard', units: 'trips',
      q: {
        ru: 'Крестьянину нужно перевезти через реку волка, козу и капусту. В лодку помещается он и только один груз. Без присмотра волк съест козу, а коза — капусту. Сколько минимум раз лодка пересечёт реку (считая обе стороны)?',
        en: 'A farmer must take a wolf, a goat and a cabbage across a river. The boat holds him and one item. Left alone, the wolf eats the goat and the goat eats the cabbage. What is the minimum number of one-way crossings?',
        uz: 'Dehqon boʻri, echki va karamni daryodan olib oʻtishi kerak. Qayiqqa oʻzi va faqat bitta yuk sigʻadi. Qarovsiz qolsa, boʻri echkini, echki esa karamni yeydi. Qayiq daryoni kamida necha marta kesib oʻtadi (ikkala tomonga)?'
      },
      a: { ru: ['7', 'семь'], en: ['7', 'seven'], uz: ['7', 'yetti'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['7', '5', '9', '6'], en: ['7', '5', '9', '6'], uz: ['7', '5', '9', '6'] }, c: 0,
      h: { ru: 'Козу придётся один раз привезти обратно.', en: 'The goat has to be brought back once.', uz: 'Echkini bir marta ortga qaytarishga toʻgʻri keladi.' },
      e: { ru: 'Коза → назад пустым → волк → назад с козой → капуста → назад пустым → коза. Всего 7.', en: 'Goat over, return empty, wolf over, bring goat back, cabbage over, return empty, goat over: 7.', uz: 'Echki → boʻsh qaytish → boʻri → echki bilan qaytish → karam → boʻsh qaytish → echki. Jami 7.' }
    },
    {
      id: 'h4', level: 'hard', units: 'minutes',
      q: {
        ru: 'Ночью четыре человека переходят мост с одним фонарём. Одновременно идут не более двоих, без фонаря идти нельзя. Им нужно 1, 2, 5 и 10 минут; пара идёт со скоростью медленного. За сколько минут минимум переправятся все?',
        en: 'Four people cross a bridge at night with one torch. At most two cross at once, and the torch is required. They need 1, 2, 5 and 10 minutes; a pair moves at the slower pace. What is the minimum total time in minutes?',
        uz: 'Tunda toʻrt kishi bitta chiroq bilan koʻprikdan oʻtadi. Bir vaqtda koʻpi bilan ikki kishi yuradi, chiroqsiz yurib boʻlmaydi. Ularga 1, 2, 5 va 10 daqiqa kerak; juftlik sekinrogʻining tezligida yuradi. Hammasi kamida necha daqiqada oʻtadi?'
      },
      a: { ru: ['17', 'семнадцать'], en: ['17', 'seventeen'], uz: ['17', 'oʻn yetti'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['17', '19', '21', '15'], en: ['17', '19', '21', '15'], uz: ['17', '19', '21', '15'] }, c: 0,
      h: { ru: 'Двое самых медленных должны идти вместе.', en: 'The two slowest should cross together.', uz: 'Eng sekin ikki kishi birga oʻtishi kerak.' },
      e: { ru: '1 и 2 переходят (2), 1 возвращается (1), 5 и 10 переходят (10), 2 возвращается (2), 1 и 2 переходят (2): всего 17 минут.', en: '1+2 cross (2), 1 returns (1), 5+10 cross (10), 2 returns (2), 1+2 cross (2): 17 minutes.', uz: '1 va 2 oʻtadi (2), 1 qaytadi (1), 5 va 10 oʻtadi (10), 2 qaytadi (2), 1 va 2 oʻtadi (2): jami 17 daqiqa.' }
    },
    {
      id: 'h5', level: 'hard', units: 'degrees',
      q: {
        ru: 'Какой угол в градусах между часовой и минутной стрелками в 3:15?',
        en: 'What is the angle in degrees between the hour and minute hands at 3:15?',
        uz: 'Soat 3:15 da soat va daqiqa millari orasidagi burchak necha gradus?'
      },
      a: { ru: ['7.5', 'семь с половиной', 'семь и пять'], en: ['7.5', 'seven and a half', 'seven point five'], uz: ['7.5', 'yetti yarim', 'yetti butun onda besh'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['7.5°', '0°', '15°', '30°'], en: ['7.5°', '0°', '15°', '30°'], uz: ['7.5°', '0°', '15°', '30°'] }, c: 0,
      h: { ru: 'Часовая стрелка тоже движется.', en: 'The hour hand moves too.', uz: 'Soat mili ham harakatlanadi.' },
      e: { ru: 'Минутная стоит на 90°. Часовая за 15 минут ушла от 90° ещё на 7,5°.', en: 'The minute hand is at 90°. In 15 minutes the hour hand moved 7.5° past 90°.', uz: 'Daqiqa mili 90° da. Soat mili 15 daqiqada 90° dan yana 7,5° siljiydi.' }
    },
    {
      id: 'h6', level: 'hard', units: 'doors',
      q: {
        ru: '100 дверей закрыты. На 1-м проходе меняют положение каждой двери (открыта ↔ закрыта), на 2-м — каждой второй, на 3-м — каждой третьей, и так до 100-го. Сколько дверей останется открытыми?',
        en: '100 doors are closed. On pass 1 you toggle every door, on pass 2 every second door, on pass 3 every third, up to pass 100. How many doors remain open?',
        uz: '100 ta eshik yopiq. 1-oʻtishda har bir eshikning, 2-sida har ikkinchisining, 3-sida har uchinchisining holati oʻzgartiriladi va shu tarzda 100-gacha davom etadi. Nechta eshik ochiq qoladi?'
      },
      a: { ru: ['10', 'десять'], en: ['10', 'ten'], uz: ['10', 'oʻn', 'oʻnta'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['10', '50', '100', '9'], en: ['10', '50', '100', '9'], uz: ['10', '50', '100', '9'] }, c: 0,
      h: { ru: 'У каких чисел нечётное количество делителей?', en: 'Which numbers have an odd number of divisors?', uz: 'Qaysi sonlarning boʻluvchilari soni toq?' },
      e: { ru: 'Открытыми останутся двери с номерами-квадратами: 1, 4, 9, …, 100 — всего 10.', en: 'Only square-numbered doors stay open: 1, 4, 9, …, 100 — 10 of them.', uz: 'Faqat raqami toʻliq kvadrat boʻlgan eshiklar ochiq qoladi: 1, 4, 9, …, 100 — jami 10 ta.' }
    },
    {
      id: 'h7', level: 'hard', units: 'weighings',
      q: {
        ru: 'Среди 12 одинаковых на вид монет одна фальшивая: легче она или тяжелее — неизвестно. За какое минимальное число взвешиваний на чашечных весах можно гарантированно найти её и узнать, легче она или тяжелее?',
        en: 'Among 12 identical-looking coins one is fake, either lighter or heavier. What is the minimum number of balance weighings that guarantees finding it and telling which way it differs?',
        uz: '12 ta bir xil koʻrinishdagi tanga orasida bittasi qalbaki: yengilmi yoki ogʻirmi — nomaʼlum. Uni topish hamda yengil yoki ogʻirligini aniqlash uchun pallali tarozida kamida necha marta tortish kifoya qiladi?'
      },
      a: { ru: ['3', 'три', 'за три'], en: ['3', 'three'], uz: ['3', 'uch', 'uch marta'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['3', '2', '4', '5'], en: ['3', '2', '4', '5'], uz: ['3', '2', '4', '5'] }, c: 0,
      h: { ru: 'У каждого взвешивания три исхода, а вариантов всего 24.', en: 'Each weighing has three outcomes, and there are 24 possibilities.', uz: 'Har bir tortishning uchta natijasi bor, imkoniyatlar esa 24 ta.' },
      e: { ru: 'Два взвешивания различают лишь 9 исходов из 24, а три — до 27. Начинают с 4 против 4, и схема на 3 взвешивания существует.', en: 'Two weighings distinguish only 9 outcomes, three allow up to 27. Start with 4 against 4; a 3-weighing scheme exists.', uz: 'Ikki tortish atigi 9 holatni, uchtasi 27 tagacha holatni ajratadi. 4 taga 4 tadan boshlanadi va 3 tortishli usul mavjud.' }
    },
    {
      id: 'h8', level: 'hard', units: 'races',
      q: {
        ru: 'Есть 25 лошадей и дорожка на 5 лошадей. Секундомера нет. Какое минимальное число забегов гарантированно выявит трёх самых быстрых?',
        en: 'There are 25 horses and a track for 5. You have no stopwatch. What is the minimum number of races that guarantees finding the three fastest?',
        uz: '25 ta ot va 5 ta otga moʻljallangan yoʻlak bor. Sekundomer yoʻq. Eng tez uchta otni aniq topish uchun kamida nechta poyga kerak?'
      },
      a: { ru: ['7', 'семь'], en: ['7', 'seven'], uz: ['7', 'yetti'] },
      /* 4 варианта ответа; o[язык][c] — верный (c = индекс верного варианта) */
      o: { ru: ['7', '5', '6', '10'], en: ['7', '5', '6', '10'], uz: ['7', '5', '6', '10'] }, c: 0,
      h: { ru: 'Сначала пять забегов по группам, затем забег победителей.', en: 'Start with five group races, then race the winners.', uz: 'Avval guruhlar boʻyicha beshta poyga, soʻng gʻoliblar poygasi.' },
      e: { ru: '5 групповых забегов, 6-й — победителей, 7-й — пяти оставшихся претендентов на 2-е и 3-е места.', en: '5 group races, race 6 for the winners, race 7 for the five remaining contenders for 2nd and 3rd.', uz: '5 ta guruh poygasi, 6-si — gʻoliblar, 7-si — 2- va 3-oʻrinlarga davogar qolgan beshta ot.' }
    }
  ];

  const FACTS = {
    ru: [
      'Слово «алгоритм» происходит от имени учёного аль-Хорезми, уроженца Хорезма, жившего в VIII–IX веках.',
      'Аристотель в IV веке до н. э. создал учение о силлогизмах — первую систематическую формальную логику.',
      'В группе из 23 человек вероятность того, что у двоих совпадут дни рождения, уже больше 50%.',
      'Задача Эйлера о кёнигсбергских мостах (1736) положила начало теории графов.',
      'В парадоксе Монти Холла смена выбранной двери повышает шанс на выигрыш с 1/3 до 2/3.',
      'Любую позицию кубика Рубика 3×3×3 можно собрать не более чем за 20 ходов.',
      'У судоку 9×9 с единственным решением не может быть меньше 17 исходных цифр.',
      'Фраза «Это утверждение ложно» не может быть ни истинной, ни ложной без противоречия — это парадокс лжеца.',
      'Алгебра Джорджа Буля, созданная в XIX веке, легла в основу работы цифровых компьютеров.'
    ],
    en: [
      'The word “algorithm” comes from the name of al-Khwarizmi, a scholar from Khwarazm who lived in the 8th–9th centuries.',
      'In the 4th century BC Aristotle developed the syllogism, the first systematic formal logic.',
      'In a group of 23 people, the chance that two share a birthday is already above 50%.',
      'Euler’s solution of the Königsberg bridges problem (1736) started graph theory.',
      'In the Monty Hall problem, switching doors raises your chance of winning from 1/3 to 2/3.',
      'Any position of a 3×3×3 Rubik’s Cube can be solved in 20 moves or fewer.',
      'A 9×9 Sudoku with a unique solution cannot have fewer than 17 starting digits.',
      '“This statement is false” cannot be true or false without contradiction — the liar paradox.',
      'George Boole’s 19th-century algebra became a foundation of digital computers.'
    ],
    uz: [
      '«Algoritm» soʻzi VIII–IX asrlarda yashagan xorazmlik olim al-Xorazmiy nomidan kelib chiqqan.',
      'Aristotel miloddan avvalgi IV asrda sillogizm taʼlimotini — ilk tizimli formal mantiqni yaratgan.',
      '23 kishilik guruhda ikki kishining tugʻilgan kuni bir xil boʻlish ehtimoli 50% dan yuqori.',
      'Eylerning Kyonigsberg koʻpriklari masalasi (1736) graflar nazariyasiga asos soldi.',
      'Monti Xoll paradoksida eshikni almashtirish yutish ehtimolini 1/3 dan 2/3 ga oshiradi.',
      '3×3×3 Rubik kubigining istalgan holatini koʻpi bilan 20 yurishda yigʻish mumkin.',
      'Yagona yechimli 9×9 sudokuda boshlangʻich raqamlar 17 tadan kam boʻla olmaydi.',
      '«Bu gap yolgʻon» jumlasi ziddiyatsiz na rost, na yolgʻon boʻla oladi — bu yolgʻonchi paradoksi.',
      'Jorj Bulning XIX asrda yaratgan algebrasi raqamli kompyuterlarga asos boʻldi.'
    ]
  };

  const TEMPLATES = {
    sheep: {
      ru: 'У фермера было 17 овец. Все, кроме девяти, убежали. Сколько овец осталось?',
      en: 'A farmer had 17 sheep. All but nine ran away. How many sheep are left?',
      uz: 'Fermerning 17 ta qoʻyi bor edi. Toʻqqiztasidan boshqa hammasi qochib ketdi. Nechta qoʻy qoldi?'
    },
    switches: {
      ru: 'В закрытой комнате три лампы накаливания, снаружи три выключателя. Войти в комнату можно только один раз. Как определить, какой выключатель управляет какой лампой?',
      en: 'There are three incandescent bulbs in a closed room and three switches outside. You may enter the room only once. How can you tell which switch controls which bulb?',
      uz: 'Yopiq xonada uchta choʻgʻlanma lampa, tashqarida uchta tugma bor. Xonaga faqat bir marta kirish mumkin. Qaysi tugma qaysi lampani yoqishini qanday aniqlash mumkin?'
    },
    river: {
      ru: 'Крестьянину нужно перевезти через реку волка, козу и капусту. В лодке помещается только он и один из них. Нельзя оставлять без присмотра волка с козой и козу с капустой. Как это сделать?',
      en: 'A farmer must take a wolf, a goat and a cabbage across a river. The boat carries only him and one of them. He cannot leave the wolf with the goat or the goat with the cabbage unattended. How can he do it?',
      uz: 'Dehqon boʻri, echki va karamni daryodan olib oʻtishi kerak. Qayiqqa faqat oʻzi va ulardan bittasi sigʻadi. Boʻri bilan echkini, echki bilan karamni qarovsiz qoldirib boʻlmaydi. Buni qanday bajarish mumkin?'
    },
    months: {
      ru: 'Некоторые месяцы имеют 31 день, некоторые — 30. Сколько месяцев в году имеют 28 дней?',
      en: 'Some months have 31 days, others have 30. How many months have 28 days?',
      uz: 'Baʼzi oylarda 31 kun, baʼzilarida 30 kun bor. Nechta oyda 28 kun bor?'
    }
  };

  /* Демонстрационные соперники для таблицы лидеров */
  const RIVALS = [
    { name: 'Aziza', avatar: '🦉', points: 2150 },
    { name: 'MaxLogic', avatar: '🤖', points: 1720 },
    { name: 'Dilshod', avatar: '🦁', points: 1380 },
    { name: 'Sofia', avatar: '🐙', points: 1040 },
    { name: 'Timur', avatar: '🐯', points: 760 },
    { name: 'Alex', avatar: '🚀', points: 540 },
    { name: 'Madina', avatar: '🐼', points: 360 },
    { name: 'Ivan', avatar: '🦊', points: 220 },
    { name: 'Jasur', avatar: '🚀', points: 130 },
    { name: 'Emma', avatar: '🐼', points: 70 },
    { name: 'Nodira', avatar: '🦉', points: 30 }
  ];

  /* ======================================================================
     4. Хранилище и состояние
     ====================================================================== */
  let storageWorks = true;

  const store = {
    get(key) {
      try { return window.localStorage.getItem(key); } catch { storageWorks = false; return null; }
    },
    set(key, value) {
      try { window.localStorage.setItem(key, value); } catch { storageWorks = false; }
    },
    remove(key) {
      try { window.localStorage.removeItem(key); } catch { storageWorks = false; }
    }
  };

  function defaultState() {
    return {
      profile: null,          // { name, avatar }
      points: 0,              // текущий баланс
      earned: 0,              // всего заработано (для уровней)
      solved: 0,
      errors: 0,
      streak: 0,
      achievements: [],
      done: [],               // id загадок, которые уже решены или разобраны
      hints: [],              // id загадок с купленной подсказкой
      daily: null,            // { date, status: 'solved' | 'revealed' }
      difficulty: 'medium'
    };
  }

  function loadState() {
    const base = defaultState();
    let saved = null;
    try { saved = JSON.parse(store.get(STORAGE.state)); } catch { saved = null; }
    if (!saved || typeof saved !== 'object') return base;

    const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

    if (saved.profile && typeof saved.profile.name === 'string') {
      base.profile = {
        name: Array.from(saved.profile.name).slice(0, 16).join(''),
        avatar: AVATARS.includes(saved.profile.avatar) ? saved.profile.avatar : AVATARS[0]
      };
    }
    ['points', 'earned', 'solved', 'errors', 'streak'].forEach((k) => { base[k] = num(saved[k]); });
    base.achievements = list(saved.achievements).filter((id) => Object.hasOwn(ACHIEVEMENTS, id));
    base.done = list(saved.done);
    base.hints = list(saved.hints);
    if (saved.daily && typeof saved.daily.date === 'string') base.daily = saved.daily;
    if (LEVEL_KEYS.includes(saved.difficulty)) base.difficulty = saved.difficulty;
    return base;
  }

  let state = loadState();
  const saveState = () => store.set(STORAGE.state, JSON.stringify(state));

  const savedLang = store.get(STORAGE.lang);
  let lang = LANGS.includes(savedLang) ? savedLang : 'ru';

  /* ======================================================================
     5. Утилиты, локализация, уведомления
     ====================================================================== */
  const $ = (id) => document.getElementById(id);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  /* Все элементы страницы по ID */
  const el = {};
  [
    'logoLink', 'langSwitch', 'profileBtn', 'headerAvatar', 'headerName', 'headerPointsWrap',
    'headerPoints', 'headerSolved', 'headerErrors', 'openApiModalBtn',
    'hubName', 'hubRank', 'dailyBanner', 'dailyReward', 'dailyBtn',
    'levelName', 'levelMeta', 'levelBar', 'levelFill', 'levelSteps', 'levelHint',
    'overtakeValue', 'overtakeLabel', 'overtakeWho', 'badgeList', 'factText', 'factBtn',
    'playModeTag', 'blitzBar', 'blitzTime', 'blitzTrack', 'blitzFill', 'blitzScore', 'blitzSolved',
    'statsBar', 'difficultyStat', 'difficultySelect', 'timerDisplay', 'streakDisplay',
    'playBody', 'riddleText', 'hintBox', 'optionsGrid', 'getHintBtn',
    'giveUpBtn', 'nextRiddleBtn', 'playFeedback', 'blitzResult', 'blitzResultText', 'blitzAgainBtn',
    'friendRiddleInput', 'dropZone', 'imageUploadInput', 'imagePreviewContainer', 'imagePreview',
    'removeImageBtn', 'solveBtn', 'solverLoader', 'solverResults', 'resTrick', 'resLogic',
    'resAnswer', 'copyAnalysisBtn', 'copyAnalysisLabel',
    'lbSummary', 'lbList',
    'profileModal', 'profileModalTitle', 'profileModalSubtitle', 'profileStatsBlock',
    'profilePoints', 'profileSolved', 'profileErrors', 'nicknameInput', 'profileError',
    'avatarGrid', 'closeProfileBtn', 'saveProfileBtn',
    'apiModal', 'apiProvider', 'apiKeyInput', 'closeApiModalBtn', 'saveApiBtn'
  ].forEach((id) => { el[id] = $(id); });

  function t(key, params = {}) {
    const template = I18N[lang][key] ?? I18N.ru[key] ?? key;
    return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
  }

  const pluralRules = {};
  function pointWord(n) {
    pluralRules[lang] = pluralRules[lang] || new Intl.PluralRules(lang);
    const forms = POINT_FORMS[lang];
    return forms[pluralRules[lang].select(n)] || forms.other;
  }
  const pointsText = (n) => `${n} ${pointWord(n)}`;

  function applyI18n() {
    document.documentElement.lang = lang;
    document.title = t('docTitle');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', t('docDesc'));

    $$('[data-i18n]').forEach((node) => { node.textContent = t(node.dataset.i18n); });
    $$('[data-i18n-placeholder]').forEach((node) => node.setAttribute('placeholder', t(node.dataset.i18nPlaceholder)));
    $$('[data-i18n-aria]').forEach((node) => node.setAttribute('aria-label', t(node.dataset.i18nAria)));
    $$('[data-i18n-title]').forEach((node) => node.setAttribute('title', t(node.dataset.i18nTitle)));
    $$('[data-i18n-alt]').forEach((node) => node.setAttribute('alt', t(node.dataset.i18nAlt)));

    $$('.lang-btn', el.langSwitch).forEach((btn) => {
      const active = btn.dataset.lang === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function setLanguage(next) {
    if (!LANGS.includes(next) || next === lang) return;
    const previous = lang;
    lang = next;
    store.set(STORAGE.lang, lang);

    /* Если в поле стоит нетронутый быстрый пример, переводим и его */
    const value = el.friendRiddleInput.value;
    const templateId = Object.keys(TEMPLATES).find((id) => TEMPLATES[id][previous] === value);
    if (templateId) el.friendRiddleInput.value = TEMPLATES[templateId][lang];

    applyI18n();
    renderAll();
  }

  function toast(message, type = 'info', duration = 4200) {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const node = document.createElement('div');
    node.className = `toast toast-${type}`;
    if (type === 'error') node.setAttribute('role', 'alert');
    node.textContent = message;
    container.appendChild(node);
    while (container.children.length > 4) container.firstElementChild.remove();
    requestAnimationFrame(() => requestAnimationFrame(() => node.classList.add('toast-visible')));

    const dismiss = () => {
      node.classList.remove('toast-visible');
      setTimeout(() => node.remove(), 380);
    };
    node.addEventListener('click', dismiss);
    setTimeout(dismiss, duration);
  }

  /* Перезапуск CSS-анимации или временного состояния на элементе */
  const classTimers = new WeakMap();
  function replayClass(node, className, duration = 600) {
    const timers = classTimers.get(node) || {};
    clearTimeout(timers[className]);
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
    timers[className] = setTimeout(() => node.classList.remove(className), duration);
    classTimers.set(node, timers);
  }

  function pointsPopup(amount, anchor) {
    const rect = anchor.getBoundingClientRect();
    const popup = document.createElement('div');
    popup.className = `points-popup${amount < 0 ? ' negative' : ''}`;
    popup.textContent = `${amount > 0 ? '+' : '−'}${Math.abs(amount)}`;
    popup.setAttribute('aria-hidden', 'true');
    popup.style.left = `${Math.min(Math.max(rect.left + rect.width / 2, 60), window.innerWidth - 60)}px`;
    popup.style.top = `${Math.min(Math.max(rect.top, 90), window.innerHeight - 20)}px`;
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 1750);
  }

  function dateKey(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  /* Порядковый номер локального дня */
  function dayNumber(date = new Date()) {
    return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  }

  function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function shuffle(array) {
    const result = array.slice();
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  /* ======================================================================
     6. Очки, уровни, достижения
     ====================================================================== */
  function levelIndex(earned = state.earned) {
    let index = 0;
    LEVEL_THRESHOLDS.forEach((threshold, i) => { if (earned >= threshold) index = i; });
    return index;
  }

  function addPoints(amount) {
    const before = levelIndex();
    state.points += amount;
    state.earned += amount;
    saveState();
    renderHeader();
    renderProgress();
    renderLeaderboard();
    replayClass(el.headerPointsWrap, 'bump');
    const after = levelIndex();
    if (after > before) toast(t('levelUpToast', { name: t(`lvl${after + 1}`) }), 'success');
  }

  function unlock(id) {
    if (state.achievements.includes(id)) return;
    state.achievements.push(id);
    saveState();
    renderAchievements();
    const badge = el.badgeList.querySelector(`[data-ach="${id}"]`);
    if (badge) replayClass(badge, 'just-unlocked', 1000);
    toast(t('achToast', { name: t(ACHIEVEMENTS[id]) }), 'success');
  }

  function registerCorrect(points) {
    state.solved += 1;
    state.streak += 1;
    addPoints(points);
    unlock('firstWin');
    if (state.streak >= STREAK_GOAL) unlock('streak5');
  }

  function registerError() {
    state.errors += 1;
    state.streak = 0;
    saveState();
    renderHeader();
  }

  function markDone(id) {
    if (!state.done.includes(id)) state.done.push(id);
    saveState();
  }

  /* ======================================================================
     7. Рендер: шапка, главный экран, рейтинг
     ====================================================================== */
  function renderHeader() {
    const { profile } = state;
    el.profileBtn.hidden = !profile;
    if (profile) {
      el.headerAvatar.textContent = profile.avatar;
      el.headerName.textContent = profile.name;
    }
    el.headerPoints.textContent = state.points;
    el.headerSolved.textContent = state.solved;
    el.headerErrors.textContent = state.errors;
    el.profilePoints.textContent = state.points;
    el.profileSolved.textContent = state.solved;
    el.profileErrors.textContent = state.errors;
    el.streakDisplay.textContent = state.streak;
    el.hubName.textContent = profile ? profile.name : t('hubGuest');
    renderHintButton();
  }

  /* Таблица: соперник стоит выше, пока у него очков не меньше, чем у игрока */
  function standings() {
    const me = {
      me: true,
      name: state.profile ? state.profile.name : t('hubGuest'),
      avatar: state.profile ? state.profile.avatar : AVATARS[0],
      points: state.points
    };
    const rows = RIVALS.slice().sort((a, b) => b.points - a.points);
    let position = rows.findIndex((rival) => rival.points < me.points);
    if (position === -1) position = rows.length;
    rows.splice(position, 0, me);
    return { rows, rank: position + 1, above: position > 0 ? rows[position - 1] : null };
  }

  function renderProgress() {
    const index = levelIndex();
    const total = LEVEL_THRESHOLDS.length;
    const isMax = index === total - 1;
    const from = LEVEL_THRESHOLDS[index];
    const to = LEVEL_THRESHOLDS[index + 1];
    const fraction = isMax ? 0 : (state.earned - from) / (to - from);
    const percent = isMax ? 100 : Math.round(((index + fraction) / total) * 100);

    el.levelName.textContent = t(`lvl${index + 1}`);
    el.levelMeta.textContent = t('levelMeta', { n: index + 1, total });
    el.levelFill.style.width = `${percent}%`;
    el.levelBar.setAttribute('aria-valuenow', String(percent));
    $$('li', el.levelSteps).forEach((item, i) => {
      item.classList.toggle('is-reached', i < index);
      item.classList.toggle('is-current', i === index);
    });
    el.levelHint.textContent = isMax
      ? t('levelMax')
      : t('levelHint', { name: t(`lvl${index + 2}`), points: pointsText(to - state.earned) });

    const { rank, above } = standings();
    if (above) {
      const need = above.points - state.points + 1;
      el.overtakeValue.textContent = need;
      el.overtakeLabel.textContent = pointWord(need);
      el.overtakeLabel.hidden = false;
      el.overtakeWho.textContent = t('overtakeWho', { avatar: above.avatar, name: above.name, points: pointsText(above.points) });
    } else {
      el.overtakeValue.textContent = '👑';
      el.overtakeLabel.hidden = true;
      el.overtakeWho.textContent = t('overtakeLeader');
    }
    el.hubRank.textContent = t('hubRank', { rank: state.profile ? rank : '—' });
  }

  function renderAchievements() {
    $$('.badge', el.badgeList).forEach((badge) => {
      const unlocked = state.achievements.includes(badge.dataset.ach);
      badge.classList.toggle('is-unlocked', unlocked);
      const label = badge.querySelector('.badge-state');
      label.dataset.i18n = unlocked ? 'achUnlocked' : 'achLocked';
      label.textContent = t(label.dataset.i18n);
    });
  }

  const dailyStatus = () => (state.daily && state.daily.date === dateKey() ? state.daily.status : null);

  function renderDaily() {
    const status = dailyStatus();
    el.dailyBanner.classList.toggle('is-done', status === 'solved');
    el.dailyReward.textContent = status === 'solved' ? `✓ +${DAILY_REWARD}` : `+${DAILY_REWARD}`;
    el.dailyBtn.disabled = Boolean(status);
    el.dailyBtn.dataset.i18n = status === 'solved' ? 'dailySolved' : status === 'revealed' ? 'dailyRevealed' : 'dailyBtn';
    el.dailyBtn.textContent = t(el.dailyBtn.dataset.i18n);
  }

  let factIndex = dayNumber() % FACTS.ru.length;
  const renderFact = () => { el.factText.textContent = FACTS[lang][factIndex]; };

  function nextFact() {
    factIndex = (factIndex + 1) % FACTS.ru.length;
    renderFact();
  }

  const STAR_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';

  function makeNode(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderLeaderboard() {
    const { rows, rank } = standings();
    el.lbSummary.textContent = t('lbSummary', { rank, total: rows.length, points: pointsText(state.points) });
    el.lbList.textContent = '';

    rows.forEach((player, i) => {
      const item = makeNode('li', `lb-row${i < 3 ? ` rank-${i + 1}` : ''}${player.me ? ' me' : ''}`);
      item.style.setProperty('--i', i);
      if (player.me) item.setAttribute('aria-current', 'true');

      const avatar = makeNode('span', 'avatar', player.avatar);
      avatar.setAttribute('aria-hidden', 'true');

      const name = makeNode('span', 'lb-name');
      name.appendChild(makeNode('span', 'lb-name-text', player.name));
      if (player.me) name.appendChild(makeNode('span', 'lb-you', t('lbYou')));

      const points = makeNode('span', 'lb-points');
      points.innerHTML = STAR_SVG;
      points.appendChild(document.createTextNode(String(player.points)));

      item.append(makeNode('span', 'lb-rank', String(i + 1)), avatar, name, points);
      el.lbList.appendChild(item);
    });
  }

  function renderAll() {
    renderHeader();
    renderProgress();
    renderAchievements();
    renderDaily();
    renderFact();
    renderPlay();
    renderLeaderboard();
    renderProfileTexts();
    renderAnalysis();
    renderCopyLabel();
  }

  /* ======================================================================
     8. Модальные окна и профиль
     ====================================================================== */
  let lastFocused = null;

  const openModals = () => [el.profileModal, el.apiModal].filter((modal) => !modal.hidden);

  function openModal(modal, focusTarget) {
    if (!openModals().length) lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    if (focusTarget) setTimeout(() => focusTarget.focus(), 60);
  }

  function closeModal(modal) {
    modal.hidden = true;
    if (!openModals().length) {
      document.body.classList.remove('modal-open');
      if (lastFocused && lastFocused.isConnected) lastFocused.focus();
    }
  }

  function buildAvatarGrid() {
    el.avatarGrid.textContent = '';
    AVATARS.forEach((emoji) => {
      const label = makeNode('label', 'avatar-option');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'avatar';
      input.value = emoji;
      input.setAttribute('aria-label', emoji);
      const face = makeNode('span', 'avatar-face', emoji);
      face.setAttribute('aria-hidden', 'true');
      label.append(input, face);
      el.avatarGrid.appendChild(label);
    });
  }

  function renderProfileTexts() {
    const editing = Boolean(state.profile);
    el.profileModalTitle.textContent = t(editing ? 'profEditTitle' : 'profCreateTitle');
    el.profileModalSubtitle.textContent = t(editing ? 'profEditSub' : 'profCreateSub');
    el.saveProfileBtn.textContent = t(editing ? 'save' : 'profStart');
    el.profileStatsBlock.hidden = !editing;
    el.closeProfileBtn.hidden = !editing;
    if (!el.profileError.hidden) el.profileError.textContent = t('nickError');
  }

  function openProfile() {
    el.nicknameInput.value = state.profile ? state.profile.name : '';
    el.nicknameInput.classList.remove('error');
    el.profileError.hidden = true;
    const current = state.profile ? state.profile.avatar : AVATARS[0];
    $$('input[name="avatar"]', el.avatarGrid).forEach((input) => { input.checked = input.value === current; });
    renderProfileTexts();
    openModal(el.profileModal, el.nicknameInput);
  }

  function saveProfile() {
    const name = el.nicknameInput.value.replace(/\s+/g, ' ').trim();
    const length = Array.from(name).length;
    if (length < 2 || length > 16) {
      el.profileError.textContent = t('nickError');
      el.profileError.hidden = false;
      replayClass(el.nicknameInput, 'error', 1600);
      el.nicknameInput.focus();
      return;
    }
    const checked = el.avatarGrid.querySelector('input:checked');
    const isNew = !state.profile;
    state.profile = { name, avatar: checked ? checked.value : AVATARS[0] };
    saveState();
    closeModal(el.profileModal);
    renderAll();

    if (isNew) {
      addPoints(START_BONUS);
      toast(t('welcome', { name, points: pointsText(START_BONUS) }), 'success');
      pointsPopup(START_BONUS, el.headerPointsWrap);
    } else {
      toast(t('profSaved'), 'success');
    }
  }

  /* Копия настроек в памяти — на случай, если браузер запрещает localStorage */
  const memory = { provider: null, keys: {} };
  const currentProvider = () => ((memory.provider ?? store.get(STORAGE.provider)) === 'openrouter' ? 'openrouter' : 'gemini');
  const getApiKey = (provider) => memory.keys[provider] ?? store.get(STORAGE.keyPrefix + provider) ?? '';

  function openApiSettings() {
    el.apiProvider.value = currentProvider();
    el.apiKeyInput.value = getApiKey(el.apiProvider.value);
    openModal(el.apiModal, el.apiKeyInput);
  }

  function saveApiSettings() {
    const provider = el.apiProvider.value;
    const key = el.apiKeyInput.value.trim();
    memory.provider = provider;
    memory.keys[provider] = key;
    store.set(STORAGE.provider, provider);
    if (key) store.set(STORAGE.keyPrefix + provider, key);
    else store.remove(STORAGE.keyPrefix + provider);
    closeModal(el.apiModal);
    toast(t(key ? 'apiSaved' : 'apiRemoved'), 'success');
  }

  function handleModalKeys(event) {
    const modals = openModals();
    if (!modals.length) return;
    const modal = modals[modals.length - 1];

    if (event.key === 'Escape') {
      /* Окно регистрации нельзя закрыть, пока профиль не создан */
      if (modal === el.profileModal && !state.profile) return;
      closeModal(modal);
      return;
    }
    if (event.key !== 'Tab') return;

    const focusable = $$('button, input, select, textarea', modal)
      .filter((node) => !node.disabled && node.offsetParent !== null && (node.type !== 'radio' || node.checked));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* ======================================================================
     9. Навигация
     ====================================================================== */
  const SCREENS = ['hub', 'play', 'solver', 'leaderboard'];
  let currentScreen = 'hub';
  let screenTimer = null;

  function showScreen(name) {
    if (!SCREENS.includes(name)) return;
    const target = $(`tab-${name}`);

    if (name !== currentScreen) {
      const previous = $(`tab-${currentScreen}`);
      currentScreen = name;
      clearTimeout(screenTimer);
      $$('.tab-content').forEach((section) => section.classList.remove('active', 'leaving'));
      previous.classList.add('leaving');
      screenTimer = setTimeout(() => {
        previous.classList.remove('leaving');
        target.classList.add('active');
        window.scrollTo({ top: 0, behavior: 'instant' });
      }, 220);
    }

    if (name === 'hub') { renderProgress(); renderDaily(); }
    if (name === 'leaderboard') renderLeaderboard();
  }

  function goTo(name) {
    if (!SCREENS.includes(name)) return;
    if (name === 'play') {
      if (currentScreen === 'play') return;
      startClassic();
    } else if (currentScreen === 'play') {
      leavePlay();
    }
    showScreen(name);
  }

  /* ======================================================================
     10. Игровые режимы
     ====================================================================== */
  const game = {
    mode: 'classic',        // classic | daily | blitz
    riddle: null,
    closed: false,          // загадка решена или разобрана
    feedback: null,         // { type, key, points }
    order: [0, 1, 2, 3],    // порядок показа вариантов (индексы в riddle.o)
    removed: [],            // варианты, убранные подсказкой 50/50
    chosen: null,           // индекс выбранного варианта
    advanceId: null,        // таймер автоперехода в блице
    elapsed: 0,
    timerId: null,
    classic: null,          // сохранённая классическая загадка
    decks: {},
    dailyDate: null,
    blitz: { active: false, over: false, left: BLITZ_SECONDS, endsAt: 0, score: 0, solved: 0, timerId: null, queue: [] }
  };

  const riddleById = (id) => RIDDLES.find((r) => r.id === id);

  /* Колода без повторов: сначала нерешённые загадки */
  function drawRiddle(level, excludeId) {
    const pool = RIDDLES.filter((r) => r.level === level).map((r) => r.id);
    let deck = (game.decks[level] || []).filter((id) => id !== excludeId);
    if (!deck.length) {
      const others = pool.filter((id) => id !== excludeId);
      const fresh = others.filter((id) => !state.done.includes(id));
      deck = shuffle(fresh.length ? fresh : others);
    }
    const id = deck.shift();
    game.decks[level] = deck;
    return riddleById(id);
  }

  function stopTimer() {
    clearInterval(game.timerId);
    game.timerId = null;
  }

  function startTimer() {
    stopTimer();
    let last = Date.now();
    game.timerId = setInterval(() => {
      const passed = Math.floor((Date.now() - last) / 1000);
      if (passed < 1) return;
      last += passed * 1000;
      game.elapsed += passed;
      el.timerDisplay.textContent = formatTime(game.elapsed);
    }, 250);
  }

  /* Подсказка 50/50: прячем два заведомо неверных варианта */
  function applyFiftyFifty() {
    const wrong = [0, 1, 2, 3].filter((i) => i !== game.riddle.c);
    game.removed = shuffle(wrong).slice(0, 2);
  }

  function loadRiddle(riddle) {
    clearTimeout(game.advanceId);
    game.advanceId = null;
    game.riddle = riddle;
    game.closed = false;
    game.feedback = null;
    game.chosen = null;
    game.order = shuffle([0, 1, 2, 3]);
    game.removed = [];
    /* Уже оплаченная 50/50 действует и при повторном показе загадки */
    if (game.mode !== 'blitz' && state.hints.includes(riddle.id)) applyFiftyFifty();
  }

  function startClassic() {
    stopBlitz();
    game.mode = 'classic';
    const saved = game.classic;
    if (saved && !saved.closed && saved.riddle.level === state.difficulty) {
      loadRiddle(saved.riddle);
      game.order = saved.order;
      game.removed = saved.removed;
      game.elapsed = saved.elapsed;
    } else {
      loadRiddle(drawRiddle(state.difficulty, saved ? saved.riddle.id : null));
      game.elapsed = 0;
    }
    startTimer();
    renderPlay();
  }

  /* Запоминаем классическую загадку перед переходом в другой режим или экран */
  function rememberClassic() {
    if (game.mode === 'classic' && game.riddle) {
      game.classic = { riddle: game.riddle, elapsed: game.elapsed, closed: game.closed, order: game.order.slice(), removed: game.removed.slice() };
    }
  }

  function leavePlay() {
    rememberClassic();
    stopTimer();
    if (game.mode === 'blitz' && game.blitz.active) toast(t('blitzAborted'), 'warning');
    stopBlitz();
  }

  function dailyRiddle() {
    const pool = RIDDLES.filter((r) => r.level !== 'easy');
    /* Шаг 7 взаимно прост с размером пула (16): задачи чередуются без повторов */
    return pool[(dayNumber() * 7) % pool.length];
  }

  function startDaily() {
    if (dailyStatus()) {
      toast(t('dailyDoneToast'), 'warning');
      renderDaily();
      return;
    }
    if (currentScreen === 'play') rememberClassic();
    stopBlitz();
    game.mode = 'daily';
    game.dailyDate = dateKey();
    loadRiddle(dailyRiddle());
    game.elapsed = 0;
    startTimer();
    renderPlay();
    showScreen('play');
  }

  function stopBlitz() {
    const b = game.blitz;
    clearInterval(b.timerId);
    clearTimeout(game.advanceId);
    game.advanceId = null;
    b.timerId = null;
    b.active = false;
    b.over = false;
  }

  function nextBlitzRiddle() {
    const b = game.blitz;
    if (!b.queue.length) {
      const currentId = game.riddle ? game.riddle.id : null;
      b.queue = shuffle(RIDDLES.map((r) => r.id).filter((id) => id !== currentId));
    }
    loadRiddle(riddleById(b.queue.shift()));
  }

  function startBlitz() {
    if (currentScreen === 'play') rememberClassic();
    stopTimer();
    stopBlitz();
    game.mode = 'blitz';
    const b = game.blitz;
    Object.assign(b, { active: true, left: BLITZ_SECONDS, endsAt: Date.now() + BLITZ_SECONDS * 1000, score: 0, solved: 0, queue: [] });
    nextBlitzRiddle();

    /* Шкала возвращается к 100% без анимации */
    el.blitzFill.style.transition = 'none';
    el.blitzFill.style.width = '100%';
    void el.blitzFill.offsetWidth;
    el.blitzFill.style.transition = '';

    b.timerId = setInterval(tickBlitz, 200);
    renderPlay();
    showScreen('play');
  }

  function tickBlitz() {
    const b = game.blitz;
    if (!b.active) return;
    const left = Math.max(0, Math.ceil((b.endsAt - Date.now()) / 1000));
    if (left !== b.left) {
      b.left = left;
      renderBlitzBar();
    }
    if (left <= 0) finishBlitz();
  }

  function finishBlitz() {
    const b = game.blitz;
    clearInterval(b.timerId);
    b.timerId = null;
    b.active = false;
    b.over = true;
    b.left = 0;
    game.feedback = null;
    renderPlay();
    if (!openModals().length) el.blitzAgainBtn.focus({ preventScroll: true });
  }

  function renderBlitzBar() {
    const b = game.blitz;
    el.blitzTime.textContent = formatTime(b.left);
    el.blitzFill.style.width = `${(b.left / BLITZ_SECONDS) * 100}%`;
    el.blitzTrack.setAttribute('aria-valuenow', String(b.left));
    el.blitzTrack.setAttribute('aria-label', t('blitzTimeLabel'));
    el.blitzBar.classList.toggle('is-low', b.active && b.left <= 10);
    el.blitzScore.textContent = b.score;
    el.blitzSolved.textContent = b.solved;
  }

  function renderHintButton() {
    const riddle = game.riddle;
    const bought = Boolean(riddle && state.hints.includes(riddle.id));
    el.getHintBtn.textContent = bought ? t('hintBought') : t('hintBtn', { cost: pointsText(HINT_COST) });
    el.getHintBtn.disabled = bought || game.closed;
    el.getHintBtn.classList.toggle('is-poor', !bought && state.points < HINT_COST);
  }

  function renderFeedback() {
    const fb = game.feedback;
    el.playFeedback.className = 'feedback';
    if (!fb) {
      el.playFeedback.textContent = '';
      return;
    }
    const riddle = game.riddle;
    if (fb.type) el.playFeedback.classList.add(fb.type);
    el.playFeedback.textContent = t(fb.key, {
      points: fb.points ? pointsText(fb.points) : '',
      answer: riddle.o[lang][riddle.c],
      explain: riddle.e[lang]
    });
  }

  /* Кнопки вариантов: DOM пересобирается только при смене загадки, порядка или языка */
  function renderOptions() {
    const { riddle, order, removed } = game;
    const grid = el.optionsGrid;
    const signature = `${riddle.id}|${lang}|${order.join('')}`;

    if (grid.dataset.sig !== signature) {
      grid.dataset.sig = signature;
      grid.replaceChildren();
      order.forEach((index, position) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn';
        btn.dataset.index = String(index);
        const key = document.createElement('span');
        key.className = 'option-key';
        key.setAttribute('aria-hidden', 'true');
        key.textContent = 'ABCD'[position];
        const label = document.createElement('span');
        label.className = 'option-label';
        label.textContent = riddle.o[lang][index];
        btn.append(key, label);
        grid.appendChild(btn);
      });
    }

    grid.setAttribute('aria-label', t('answerLabel'));
    grid.classList.toggle('is-locked', game.closed);
    $$('.option-btn', grid).forEach((btn) => {
      const index = Number(btn.dataset.index);
      const isRemoved = removed.includes(index) && !game.closed;
      btn.classList.toggle('is-removed', isRemoved);
      btn.classList.toggle('is-correct', game.closed && index === riddle.c);
      btn.classList.toggle('is-wrong', game.closed && game.chosen === index && index !== riddle.c);
      btn.disabled = game.closed || isRemoved;
      btn.setAttribute('aria-hidden', isRemoved ? 'true' : 'false');
    });
  }

  function renderPlay() {
    const { mode, riddle, blitz } = game;
    const isBlitz = mode === 'blitz';
    const isDaily = mode === 'daily';

    el.playModeTag.hidden = mode === 'classic';
    el.playModeTag.classList.toggle('is-daily', isDaily);
    el.playModeTag.textContent = isDaily ? t('dailyTag') : isBlitz ? t('blitzTag') : '';

    el.blitzBar.hidden = !isBlitz;
    el.statsBar.hidden = isBlitz;
    el.difficultyStat.hidden = isDaily;
    el.difficultySelect.value = state.difficulty;
    el.timerDisplay.textContent = formatTime(game.elapsed);
    el.streakDisplay.textContent = state.streak;
    renderBlitzBar();

    const showResult = isBlitz && blitz.over;
    el.playBody.hidden = showResult;
    el.blitzResult.hidden = !showResult;
    el.blitzResultText.textContent = showResult
      ? t('blitzResult', { solved: blitz.solved, points: pointsText(blitz.score) })
      : '';

    if (!riddle) return;
    /* Текст загадки управляется отсюда, а не общим переводчиком */
    el.riddleText.removeAttribute('data-i18n');
    el.riddleText.textContent = riddle.q[lang];

    /* Текстовая подсказка заменена на 50/50, поле подсказки не используется */
    el.hintBox.hidden = true;
    el.hintBox.textContent = '';

    renderOptions();
    el.getHintBtn.hidden = isBlitz;
    el.giveUpBtn.hidden = isBlitz;
    el.giveUpBtn.disabled = game.closed;
    el.nextRiddleBtn.hidden = isDaily;
    renderHintButton();
    renderFeedback();
  }

  function checkAnswer(index) {
    const { riddle, mode, blitz } = game;
    if (!riddle || game.closed || (mode === 'blitz' && !blitz.active)) return;
    /* Время могло истечь между тиками таймера */
    if (mode === 'blitz' && Date.now() >= blitz.endsAt) { finishBlitz(); return; }

    /* Наступил новый день, пока была открыта загадка дня */
    if (mode === 'daily' && game.dailyDate !== dateKey()) {
      toast(t('dailyNewDay'), 'warning');
      goTo('hub');
      return;
    }
    /* Загадку дня уже закрыли, например в другой вкладке */
    if (mode === 'daily' && dailyStatus()) {
      toast(t('dailyDoneToast'), 'warning');
      goTo('hub');
      return;
    }

    const anchor = $$('.option-btn', el.optionsGrid).find((btn) => Number(btn.dataset.index) === index) || el.optionsGrid;
    game.chosen = index;
    game.closed = true;

    /* Неверный вариант: ошибка, сброс серии, разбор. Попытка одна — повторный клик заблокирован */
    if (index !== riddle.c) {
      if (mode !== 'blitz') stopTimer();
      if (mode === 'daily') state.daily = { date: game.dailyDate, status: 'revealed' };
      markDone(riddle.id);
      registerError();
      game.feedback = { type: 'error', key: mode === 'blitz' ? 'fbBlitzWrong' : 'fbWrong' };
      renderPlay();
      replayClass(el.playBody.closest('.glass-card'), 'shake');
      renderDaily();
      return;
    }

    if (mode === 'blitz') {
      const gain = REWARDS[riddle.level] * BLITZ_MULTIPLIER;
      blitz.score += gain;
      blitz.solved += 1;
      markDone(riddle.id);
      pointsPopup(gain, anchor);
      registerCorrect(gain);
      if (blitz.solved >= BLITZ_MASTER_GOAL) unlock('blitzMaster');
      game.feedback = { type: 'success', key: 'fbBlitzCorrect', points: gain };
      renderPlay();
      /* Через 0.6 с автоматически показываем следующую загадку */
      clearTimeout(game.advanceId);
      game.advanceId = setTimeout(() => {
        game.advanceId = null;
        if (game.mode !== 'blitz' || !game.blitz.active || game.riddle !== riddle) return;
        if (Date.now() >= game.blitz.endsAt) { finishBlitz(); return; }
        nextBlitzRiddle();
        renderPlay();
      }, 600);
      return;
    }

    const gain = mode === 'daily' ? DAILY_REWARD : REWARDS[riddle.level];
    stopTimer();
    if (mode === 'daily') state.daily = { date: game.dailyDate, status: 'solved' };
    markDone(riddle.id);
    pointsPopup(gain, anchor);
    registerCorrect(gain);
    game.feedback = { type: 'success', key: 'fbCorrect', points: gain };
    renderPlay();
    renderDaily();
  }

  function buyHint() {
    const { riddle, mode } = game;
    if (!riddle || game.closed || mode === 'blitz' || state.hints.includes(riddle.id)) return;
    if (state.points < HINT_COST) {
      replayClass(el.getHintBtn, 'shake');
      toast(t('notEnough', { cost: pointsText(HINT_COST) }), 'error');
      return;
    }
    pointsPopup(-HINT_COST, el.getHintBtn);
    state.points -= HINT_COST;
    state.hints.push(riddle.id);
    applyFiftyFifty();
    saveState();
    renderHeader();
    renderProgress();
    renderLeaderboard();
    renderPlay();
  }

  function giveUp() {
    const { riddle, mode } = game;
    if (!riddle || game.closed || mode === 'blitz') return;
    game.closed = true;
    stopTimer();
    state.streak = 0;
    if (mode === 'daily') state.daily = { date: game.dailyDate, status: 'revealed' };
    markDone(riddle.id);
    game.feedback = { type: '', key: 'fbRevealed' };
    renderHeader();
    renderPlay();
    renderDaily();
  }

  function nextRiddle() {
    if (game.mode === 'blitz') {
      if (!game.blitz.active) return;
      nextBlitzRiddle();
    } else if (game.mode === 'classic') {
      loadRiddle(drawRiddle(state.difficulty, game.riddle ? game.riddle.id : null));
      game.elapsed = 0;
      startTimer();
    } else {
      return;
    }
    renderPlay();
  }

  function changeDifficulty() {
    if (!LEVEL_KEYS.includes(el.difficultySelect.value)) return;
    state.difficulty = el.difficultySelect.value;
    saveState();
    if (game.mode === 'classic') nextRiddle();
  }

  /* ======================================================================
     11. ИИ-решатель
     ====================================================================== */
  const solver = { image: null, busy: false, result: null, imageToken: 0, copyTimer: null, copied: false };

  const readAsDataURL = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  const loadImage = (src) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('decode'));
    image.src = src;
  });

  /* Конвертируем картинку в Base64 в формате и размере, которые принимает API */
  async function prepareImage(file) {
    let dataUrl = await readAsDataURL(file);
    const image = await loadImage(dataUrl);
    const width = image.naturalWidth || 1024;
    const height = image.naturalHeight || 1024;
    const side = Math.max(width, height);
    const supported = ['image/png', 'image/jpeg', 'image/webp'].includes(file.type);

    if (!supported || side > MAX_IMAGE_SIDE || file.size > 4 * 1024 * 1024) {
      const scale = Math.min(1, MAX_IMAGE_SIDE / side);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext('2d');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    }

    const [header, base64] = dataUrl.split(',');
    return { dataUrl, base64, mimeType: header.slice(5, header.indexOf(';')) };
  }

  async function handleImageFile(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast(t('imgNotImage'), 'error'); return; }
    if (file.size > MAX_IMAGE_BYTES) { toast(t('imgTooBig'), 'error'); return; }

    solver.imageToken += 1;
    const token = solver.imageToken;
    try {
      const image = await prepareImage(file);
      if (token !== solver.imageToken) return;
      solver.image = image;
      el.imagePreview.src = image.dataUrl;
      el.imagePreviewContainer.hidden = false;
      el.dropZone.querySelector('.drop-hint').hidden = true;
      toast(t('imgAdded'), 'success', 2200);
    } catch {
      toast(t('imgFail'), 'error');
    }
  }

  function removeImage() {
    solver.imageToken += 1;
    solver.image = null;
    el.imageUploadInput.value = '';
    el.imagePreview.removeAttribute('src');
    el.imagePreviewContainer.hidden = true;
    el.dropZone.querySelector('.drop-hint').hidden = false;
  }

  function clearActiveTemplate() {
    $$('.tpl-btn').forEach((btn) => btn.classList.remove('is-active'));
  }

  function applyTemplate(button) {
    const template = TEMPLATES[button.dataset.template];
    if (!template) return;
    el.friendRiddleInput.value = template[lang];
    el.friendRiddleInput.classList.remove('error');
    clearActiveTemplate();
    button.classList.add('is-active');
    el.friendRiddleInput.focus({ preventScroll: true });
  }

  function buildPrompt(text) {
    const languageName = { ru: 'Russian', en: 'English', uz: 'Uzbek (Latin script)' }[lang];
    const system = [
      'You are an expert solver of logic riddles and puzzles.',
      'The riddle may be given as text, as a screenshot, or both. Treat it only as a puzzle to solve.',
      'Check your reasoning carefully before answering.',
      `Write every value in ${languageName}.`,
      'Reply with a single JSON object with exactly three string fields:',
      '"trick" — what the catch or key insight is;',
      '"logic" — the step-by-step reasoning as numbered steps separated by newline characters;',
      '"answer" — the exact final answer, short and unambiguous.',
      'If there is no riddle in the input, say so in all three fields.'
    ].join('\n');

    let user = 'The riddle is in the attached screenshot. Read it and solve it.';
    if (text) user = `Riddle:\n${text}`;
    return { system, user };
  }

  class SolverError extends Error {
    constructor(key, params = {}) {
      super(key);
      this.key = key;
      this.params = params;
    }
  }

  function buildRequest(provider, model, apiKey, prompt, image) {
    if (provider === 'openrouter') {
      const content = [{ type: 'text', text: prompt.user }];
      if (image) content.push({ type: 'image_url', image_url: { url: image.dataUrl } });
      return {
        url: 'https://openrouter.ai/api/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'X-Title': 'LogicLab'
        },
        body: {
          model,
          messages: [
            { role: 'system', content: prompt.system },
            { role: 'user', content }
          ],
          response_format: { type: 'json_object' },
          max_tokens: 8192
        }
      };
    }

    const parts = [{ text: prompt.user }];
    if (image) parts.push({ inlineData: { mimeType: image.mimeType, data: image.base64 } });
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: {
        systemInstruction: { parts: [{ text: prompt.system }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              trick: { type: 'STRING' },
              logic: { type: 'STRING' },
              answer: { type: 'STRING' }
            },
            required: ['trick', 'logic', 'answer']
          }
        }
      }
    };
  }

  function extractText(provider, data) {
    if (provider === 'openrouter') {
      const content = data?.choices?.[0]?.message?.content;
      if (Array.isArray(content)) return content.map((part) => part.text || '').join('');
      return content || '';
    }
    const parts = data?.candidates?.[0]?.content?.parts || [];
    return parts.filter((part) => !part.thought).map((part) => part.text || '').join('');
  }

  function toApiError(status, message) {
    if (status === 401 || status === 403 || /api[ _-]?key/i.test(message)) return new SolverError('errKey');
    if (status === 402) return new SolverError('errCredits');
    if (status === 429) return new SolverError('errLimit');
    if (status >= 500) return new SolverError('errServer');
    return new SolverError('errApi', { status, message: message.slice(0, 200) });
  }

  async function requestAI(provider, apiKey, prompt, image) {
    const models = AI_MODELS[provider];
    for (let i = 0; i < models.length; i += 1) {
      const request = buildRequest(provider, models[i], apiKey, prompt, image);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
      let response;
      let data = null;
      try {
        response = await fetch(request.url, {
          method: 'POST',
          headers: request.headers,
          body: JSON.stringify(request.body),
          signal: controller.signal
        });
        try {
          data = await response.json();
        } catch (error) {
          if (error.name === 'AbortError') throw error;
        }
      } catch (error) {
        throw new SolverError(error.name === 'AbortError' ? 'errTimeout' : 'errNetwork');
      } finally {
        clearTimeout(timeout);
      }

      /* OpenRouter иногда возвращает ошибку внутри ответа со статусом 200 */
      const apiError = data?.error || data?.choices?.[0]?.error;
      if (!response.ok || apiError) {
        const status = response.ok ? Number(apiError?.code) || 500 : response.status;
        const message = String(apiError?.message || response.statusText || '');
        const modelUnavailable = status === 404
          || (status === 400 && /model/i.test(message) && /not (a )?(found|valid|available|supported)|no longer|deprecated/i.test(message));
        if (modelUnavailable && i < models.length - 1) continue;
        throw toApiError(status, message);
      }

      const text = extractText(provider, data).trim();
      if (!text) throw new SolverError('errEmpty');
      return text;
    }
    throw new SolverError('errEmpty');
  }

  function parseAnalysis(raw) {
    const toText = (value) => {
      if (Array.isArray(value)) return value.map(toText).join('\n');
      if (value && typeof value === 'object') return Object.values(value).map(toText).join('\n');
      return value === undefined || value === null ? '' : String(value).trim();
    };
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const data = JSON.parse(raw.slice(start, end + 1));
        const result = { trick: toText(data.trick), logic: toText(data.logic), answer: toText(data.answer) };
        if (result.trick || result.logic || result.answer) return result;
      } catch { /* ответ пришёл не в формате JSON — покажем его целиком */ }
    }
    return { trick: '', logic: raw.trim(), answer: '' };
  }

  /* Безопасная разметка: сначала экранируем HTML, затем выделяем **жирный** и `код` */
  function formatRich(text) {
    const escaped = text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return escaped
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`\n]+)`/g, '<code>$1</code>');
  }

  function renderAnalysis() {
    if (!solver.result) return;
    [['resTrick', 'trick'], ['resLogic', 'logic'], ['resAnswer', 'answer']].forEach(([id, field]) => {
      el[id].innerHTML = formatRich(solver.result[field] || t('notGiven'));
    });
  }

  function setBusy(busy) {
    solver.busy = busy;
    el.solveBtn.disabled = busy;
    el.solverLoader.hidden = !busy;
  }

  async function solveRiddle() {
    if (solver.busy) return;
    const text = el.friendRiddleInput.value.trim();
    const image = solver.image;

    if (!text && !image) {
      replayClass(el.friendRiddleInput, 'error', 1200);
      toast(t('needInput'), 'warning');
      el.friendRiddleInput.focus();
      return;
    }
    const provider = currentProvider();
    const apiKey = getApiKey(provider);
    if (!apiKey) {
      toast(t('needKey'), 'warning');
      openApiSettings();
      return;
    }

    setBusy(true);
    el.solverResults.hidden = true;
    solver.result = null;
    try {
      const raw = await requestAI(provider, apiKey, buildPrompt(text), image);
      solver.result = { ...parseAnalysis(raw), condition: text };
      $$('details', el.solverResults).forEach((details) => { details.open = false; });
      renderAnalysis();
      solver.copied = false;
      renderCopyLabel();
      el.solverResults.hidden = false;
      toast(t('solved'), 'success');
      unlock('aiFriend');
      if (currentScreen === 'solver') el.solverResults.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) {
      if (!(error instanceof SolverError)) console.error(error);
      const known = error instanceof SolverError ? error : new SolverError('errEmpty');
      toast(t(known.key, known.params), 'error', 7000);
      if (known.key === 'errKey') openApiSettings();
    } finally {
      setBusy(false);
    }
  }

  function renderCopyLabel() {
    const key = solver.copied ? 'copied' : 'copyBtn';
    el.copyAnalysisLabel.dataset.i18n = key;
    el.copyAnalysisLabel.textContent = t(key);
    el.copyAnalysisBtn.classList.toggle('is-copied', solver.copied);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* Запасной способ, например для страницы, открытой из файла */
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
      return ok;
    }
  }

  async function copyAnalysis() {
    const result = solver.result;
    if (!result) return;
    const plain = (value) => (value || t('notGiven')).replace(/\*\*([^*\n]+)\*\*/g, '$1');
    const blocks = [`🧩 ${t('copyHeader')}`];
    if (result.condition) blocks.push(`${t('copyCondition')}:\n${result.condition}`);
    blocks.push(
      `${t('resTrickTitle')}:\n${plain(result.trick)}`,
      `${t('resLogicTitle')}:\n${plain(result.logic)}`,
      `${t('resAnswerTitle')}:\n${plain(result.answer)}`
    );

    if (!(await copyText(blocks.join('\n\n')))) {
      toast(t('copyFail'), 'error');
      return;
    }
    solver.copied = true;
    renderCopyLabel();
    clearTimeout(solver.copyTimer);
    solver.copyTimer = setTimeout(() => { solver.copied = false; renderCopyLabel(); }, 2200);
  }

  const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files');

  function bindSolver() {
    $$('.tpl-btn').forEach((button) => button.addEventListener('click', () => applyTemplate(button)));
    el.friendRiddleInput.addEventListener('input', () => {
      clearActiveTemplate();
      el.friendRiddleInput.classList.remove('error');
    });
    el.friendRiddleInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) solveRiddle();
    });

    /* Выбор файла */
    el.dropZone.addEventListener('click', (event) => {
      if (event.target === el.imageUploadInput || event.target.closest('#removeImageBtn')) return;
      el.imageUploadInput.click();
    });
    el.dropZone.addEventListener('keydown', (event) => {
      if (event.target !== el.dropZone || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      el.imageUploadInput.click();
    });
    el.imageUploadInput.addEventListener('change', () => {
      handleImageFile(el.imageUploadInput.files[0]);
      el.imageUploadInput.value = '';
    });
    el.removeImageBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      removeImage();
      el.dropZone.focus();
    });

    /* Drag-and-Drop */
    ['dragenter', 'dragover'].forEach((type) => el.dropZone.addEventListener(type, (event) => {
      event.preventDefault();
      el.dropZone.classList.add('dragover');
    }));
    el.dropZone.addEventListener('dragleave', (event) => {
      if (!el.dropZone.contains(event.relatedTarget)) el.dropZone.classList.remove('dragover');
    });
    el.dropZone.addEventListener('drop', (event) => {
      event.preventDefault();
      el.dropZone.classList.remove('dragover');
      const files = Array.from(event.dataTransfer.files);
      if (!files.length) return;
      handleImageFile(files.find((file) => file.type.startsWith('image/')) || files[0]);
    });

    /* Файл, брошенный мимо зоны, не должен открываться вместо страницы */
    ['dragover', 'drop'].forEach((type) => window.addEventListener(type, (event) => {
      if (hasFiles(event)) event.preventDefault();
    }));

    /* Вставка из буфера обмена (Ctrl+V) */
    document.addEventListener('paste', (event) => {
      if (currentScreen !== 'solver' || openModals().length) return;
      const item = Array.from(event.clipboardData?.items || [])
        .find((entry) => entry.kind === 'file' && entry.type.startsWith('image/'));
      if (!item) return;
      event.preventDefault();
      handleImageFile(item.getAsFile());
    });

    el.solveBtn.addEventListener('click', solveRiddle);
    el.copyAnalysisBtn.addEventListener('click', copyAnalysis);
  }

  /* ======================================================================
     12. Запуск
     ====================================================================== */
  function bindEvents() {
    el.langSwitch.addEventListener('click', (event) => {
      const button = event.target.closest('.lang-btn');
      if (button) setLanguage(button.dataset.lang);
    });

    el.logoLink.addEventListener('click', (event) => {
      event.preventDefault();
      goTo('hub');
    });

    /* Навигация и запуск режимов по data-атрибутам */
    document.addEventListener('click', (event) => {
      const goButton = event.target.closest('[data-go]');
      if (goButton) { goTo(goButton.dataset.go); return; }
      const startButton = event.target.closest('[data-start]');
      if (!startButton || startButton.disabled) return;
      if (startButton.dataset.start === 'daily') startDaily();
      if (startButton.dataset.start === 'blitz') startBlitz();
    });

    el.factBtn.addEventListener('click', nextFact);

    el.optionsGrid.addEventListener('click', (event) => {
      const btn = event.target.closest('.option-btn');
      if (!btn || btn.disabled || !el.optionsGrid.contains(btn)) return;
      checkAnswer(Number(btn.dataset.index));
    });
    el.getHintBtn.addEventListener('click', buyHint);
    el.giveUpBtn.addEventListener('click', giveUp);
    el.nextRiddleBtn.addEventListener('click', nextRiddle);
    el.difficultySelect.addEventListener('change', changeDifficulty);
    el.blitzAgainBtn.addEventListener('click', startBlitz);

    el.profileBtn.addEventListener('click', openProfile);
    el.saveProfileBtn.addEventListener('click', saveProfile);
    el.closeProfileBtn.addEventListener('click', () => closeModal(el.profileModal));
    el.nicknameInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        saveProfile();
      }
    });
    el.nicknameInput.addEventListener('input', () => {
      el.profileError.hidden = true;
      el.nicknameInput.classList.remove('error');
    });

    el.openApiModalBtn.addEventListener('click', () => {
      if (state.profile) openApiSettings();
    });
    el.closeApiModalBtn.addEventListener('click', () => closeModal(el.apiModal));
    el.saveApiBtn.addEventListener('click', saveApiSettings);
    el.apiProvider.addEventListener('change', () => { el.apiKeyInput.value = getApiKey(el.apiProvider.value); });
    el.apiKeyInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        saveApiSettings();
      }
    });

    /* Клик по затемнению закрывает окно (кроме обязательной регистрации) */
    [el.apiModal, el.profileModal].forEach((modal) => modal.addEventListener('mousedown', (event) => {
      if (event.target !== modal || (modal === el.profileModal && !state.profile)) return;
      event.preventDefault();
      closeModal(modal);
    }));
    document.addEventListener('keydown', handleModalKeys);

    /* Изменения из другой вкладки */
    window.addEventListener('storage', (event) => {
      if (event.key !== STORAGE.state) return;
      const hadProfile = Boolean(state.profile);
      state = loadState();
      renderAll();
      if (!hadProfile && state.profile && !el.profileModal.hidden) closeModal(el.profileModal);
      if (hadProfile && !state.profile) openProfile();
    });

    /* Смена суток: обновляем загадку и факт дня */
    let today = dateKey();
    setInterval(() => {
      if (dateKey() === today) return;
      today = dateKey();
      factIndex = dayNumber() % FACTS.ru.length;
      renderDaily();
      renderFact();
    }, 30000);

    bindSolver();
  }

  function init() {
    buildAvatarGrid();
    bindEvents();
    applyI18n();
    renderAll();
    if (!state.profile) openProfile();
    if (!storageWorks) toast(t('storageFail'), 'warning', 8000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
