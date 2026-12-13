(() => {
  const STORAGE_KEY = 'sara_world_state_v1';

  const defaultState = {
    page: 1,
    sound: true,
    labAdded: [],
    scores: { memory: 0, quiz: 0, click: 0 },
    quizAnswered: 0,
    wishes: [],
    customMemories: [
      {
        title: 'الإطار الأول',
        quote: 'بعض الأشخاص وجودهم يجعل اليوم ألطف.',
        hidden: 'وجودك يغيّر إيقاع اليوم بالكامل للأجمل.',
        image: ''
      },
      {
        title: 'الإطار الثاني',
        quote: 'فيه ضحكات صغيرة تظل عالقة في الذاكرة.',
        hidden: 'أكثر ما يستحق الحفظ هو اللحظات التي نضحك فيها بلا سبب.',
        image: ''
      },
      {
        title: 'الإطار الثالث',
        quote: 'مو كل شيء يحتاج كلاماً كثيراً، أحياناً يكفي إننا نرجع بخير.',
        hidden: 'العودة بهدوء وتفاهم هي أجمل مكسب.',
        image: ''
      },
      {
        title: 'الإطار الرابع',
        quote: 'أجمل شيء إننا نعطي بعض فرصة لبداية أحلى.',
        hidden: 'صفحة جديدة مكتوبة بصبر ومحبة.',
        image: ''
      }
    ]
  };

  let state = loadState();
  let audioCtx = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        ...parsed,
        scores: { ...defaultState.scores, ...(parsed.scores || {}) },
        customMemories: Array.isArray(parsed.customMemories) && parsed.customMemories.length
          ? parsed.customMemories
          : structuredClone(defaultState.customMemories)
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // تجاهل أخطاء امتلاء التخزين في المتصفح
    }
  }

  // مؤثرات صوتية خفيفة عبر Web Audio API
  function playTone(freq = 520, duration = 0.14, type = 'sine') {
    if (!state.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // يتطلب تفاعل المستخدم أولاً
    }
  }

  // خلفية النجوم والقلوب
  const canvas = document.getElementById('ambientCanvas');
  const ctx = canvas.getContext('2d');
  const particles = Array.from({ length: 42 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.5 + Math.random() * 2.8,
    vy: 0.00025 + Math.random() * 0.0005,
    isHeart: Math.random() > 0.72,
    alpha: 0.25 + Math.random() * 0.55
  }));

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  function drawParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      p.y -= p.vy;
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      const px = p.x * canvas.width;
      const py = p.y * canvas.height;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.isHeart ? '#f4a7c5' : '#fff5d6';
      if (p.isHeart) {
        ctx.font = `${Math.round(p.r * 5)}px serif`;
        ctx.fillText('💗', px, py);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    requestAnimationFrame(drawParticles);
  }
  drawParticles();

  // التنقل بين الصفحات الثماني
  const pages = Array.from(document.querySelectorAll('.page'));
  const dotsWrap = document.getElementById('pageDots');
  const progressBar = document.getElementById('progressBar');
  const progressText = document.getElementById('progressText');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  pages.forEach((p, i) => {
    const dot = document.createElement('button');
    dot.className = 'dot';
    dot.type = 'button';
    dot.ariaLabel = `الانتقال إلى الصفحة ${i + 1}`;
    dot.addEventListener('click', () => goToPage(i + 1));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.querySelectorAll('.dot'));

  function goToPage(num, withGate = false) {
    const target = Math.min(8, Math.max(1, num));
    const apply = () => {
      state.page = target;
      document.body.dataset.page = String(target);
      pages.forEach((p) => p.classList.toggle('active', Number(p.dataset.index) === target));
      dots.forEach((d, idx) => d.classList.toggle('active', idx + 1 === target));
      progressBar.style.width = `${(target / 8) * 100}%`;
      progressText.textContent = `${target} / 8`;
      prevBtn.disabled = target === 1;
      nextBtn.disabled = target === 8;
      playTone(440 + target * 35, 0.12);
      saveState();
      if (target === 2) startLetterStream();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (!withGate) return apply();
    const gate = document.getElementById('gateTransition');
    gate.classList.add('active');
    setTimeout(() => {
      apply();
      setTimeout(() => gate.classList.remove('active'), 450);
    }, 520);
  }

  prevBtn.addEventListener('click', () => goToPage(state.page - 1));
  nextBtn.addEventListener('click', () => goToPage(state.page + 1));

  // الصوت وإعادة الضبط
  const soundToggle = document.getElementById('soundToggle');
  function syncSoundBtn() {
    soundToggle.textContent = state.sound ? '🔊 الصوت: يعمل' : '🔇 الصوت: متوقف';
    soundToggle.setAttribute('aria-pressed', String(state.sound));
  }
  soundToggle.addEventListener('click', () => {
    state.sound = !state.sound;
    syncSoundBtn();
    saveState();
  });
  syncSoundBtn();

  document.getElementById('resetProgress').addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    state = structuredClone(defaultState);
    syncSoundBtn();
    renderLab();
    renderScores();
    renderMuseum();
    renderGarden();
    goToPage(1);
  });

  // 1. البوابة
  const nameEl = document.getElementById('typewriterName');
  const targetName = 'سارة ✨';
  let charIdx = 0;
  function typeName() {
    if (charIdx <= targetName.length) {
      nameEl.textContent = targetName.slice(0, charIdx++);
      setTimeout(typeName, 170);
    }
  }
  typeName();

  document.getElementById('enterWorldBtn').addEventListener('click', () => {
    playTone(660, 0.25, 'triangle');
    goToPage(2, true);
  });

  // 2. رسالة من القلب
  const letterParagraphs = [
    'سارة…',
    'يمكن ما كانت كل الأيام مثالية، ويمكن حصل بيننا زعل وسوء تفاهم، لكن فيه أشياء حلوة تستحق إننا نحافظ عليها.',
    'أنا سعيد إننا تصالحنا، وسعيد إننا قدرنا نرجع نتكلم ونفتح صفحة جديدة.',
    'ما أبغى تكون مجرد كلمة صلح وخلاص، أبغاها بداية لأيام أحلى، وضحكات أكثر، ومواقف نتذكرها ونضحك عليها.',
    'وجودك له قيمة، وابتسامتك تستحق كل هذا الجمال.',
    'وأهم شيء، لا تنسي إن هذا العالم كله معمول عشانك.'
  ];
  let letterTimer = null;
  function startLetterStream() {
    clearTimeout(letterTimer);
    const container = document.getElementById('letterStream');
    container.innerHTML = '';
    let i = 0;
    const step = () => {
      if (i >= letterParagraphs.length) return;
      const p = document.createElement('p');
      p.textContent = letterParagraphs[i++];
      p.style.animation = 'pageIn 0.45s ease';
      container.appendChild(p);
      letterTimer = setTimeout(step, 520);
    };
    step();
  }

  document.getElementById('secretLetterBtn').addEventListener('click', () => {
    document.getElementById('secretLetterBox').classList.remove('hidden');
    playTone(740, 0.2);
  });

  // 3. مختبر الاعتذار
  const ingredients = [
    { id: 'honesty', label: 'ملعقتان من الصراحة' },
    { id: 'understanding', label: 'كوب من التفاهم' },
    { id: 'laughter', label: 'جرعة كبيرة من الضحك' },
    { id: 'patience', label: 'قليل من الصبر' },
    { id: 'intentions', label: 'كمية غير محدودة من النوايا الطيبة' }
  ];
  const ingListEl = document.getElementById('ingredientsList');
  const flaskLiquid = document.getElementById('flaskLiquid');
  const flaskCount = document.getElementById('flaskCount');
  const mixBtn = document.getElementById('mixBtn');
  const labResult = document.getElementById('labResult');

  function renderLab() {
    ingListEl.innerHTML = '';
    ingredients.forEach((ing) => {
      const added = state.labAdded.includes(ing.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ing-btn ${added ? 'added' : ''}`;
      btn.innerHTML = `<span>${ing.label}</span><span>${added ? '✓ أُضيف' : '+ أضيفي'}</span>`;
      btn.addEventListener('click', () => {
        if (state.labAdded.includes(ing.id)) return;
        state.labAdded.push(ing.id);
        playTone(500 + state.labAdded.length * 60, 0.14);
        saveState();
        renderLab();
      });
      ingListEl.appendChild(btn);
    });
    const count = state.labAdded.length;
    flaskLiquid.style.height = `${(count / ingredients.length) * 86}%`;
    flaskCount.textContent = `${count} / ${ingredients.length}`;
    mixBtn.disabled = count < ingredients.length;
  }

  mixBtn.addEventListener('click', () => {
    const flask = document.getElementById('flask');
    flask.classList.add('mixing');
    playTone(620, 0.35, 'triangle');
    setTimeout(() => {
      flask.classList.remove('mixing');
      labResult.classList.remove('hidden');
      playTone(880, 0.3, 'sine');
    }, 1100);
  });

  // 4. مدينة الضحك
  const jokes = [
    'ليش القهوة دايماً متفائلة؟ لأنها تشوف الكوب نصه مليان… وأنا أشوف يومي أحلى بوجودك.',
    'اتفقنا على الصلح، والآن نحتاج فقط لجنة تحكيم تمنع الزعل من الدخول بدون تأشيرة.',
    'أسرع شيء في العالم: نسيان سبب الزعل أول ما نبدأ نضحك.',
    'لو كان التفاهم تطبيقاً، لكان تحديثه اليومي هو ضحكة سارة.'
  ];
  let jokeIdx = 0;
  const mascot = document.getElementById('mascot');
  const jokeText = document.getElementById('jokeText');

  function nextJoke() {
    jokeText.textContent = jokes[jokeIdx % jokes.length];
    jokeIdx++;
    mascot.textContent = ['😂', '😄', '🤣', '✨'][jokeIdx % 4];
    playTone(700, 0.12);
  }
  document.getElementById('laughBtn').addEventListener('click', nextJoke);
  mascot.addEventListener('click', nextJoke);

  const gifts = [
    'كوبون ضحكة مجانية بلا حدود 🎟️',
    'أولوية اختيار الفيلم أو المطعم المرة الجاية 🍿',
    'رسالة شكر لأنك رجعتِ تنوّرين المكان 🌷'
  ];
  document.getElementById('giftBoxBtn').addEventListener('click', () => {
    const pick = gifts[Math.floor(Math.random() * gifts.length)];
    document.getElementById('giftResult').textContent = pick;
    playTone(790, 0.2);
  });

  document.querySelectorAll('.stubborn-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('stubbornVerdict').textContent =
        `اخترتِ (${btn.dataset.choice}) — واضح إن لجنة التحكيم تحتاج اجتماعاً طارئاً 😂`;
      playTone(580, 0.15);
    });
  });

  // 5. التحديات
  const scoreMemoryEl = document.getElementById('scoreMemory');
  const scoreQuizEl = document.getElementById('scoreQuiz');
  const scoreClickEl = document.getElementById('scoreClick');
  const badgeEl = document.getElementById('happinessBadge');

  function renderScores() {
    scoreMemoryEl.textContent = state.scores.memory;
    scoreQuizEl.textContent = state.scores.quiz;
    scoreClickEl.textContent = state.scores.click;
    const total = state.scores.memory + state.scores.quiz + state.scores.click;
    badgeEl.classList.toggle('hidden', total < 3);
  }

  // 5.1 الذاكرة
  const symbols = ['💗', '⭐', '🌹', '✨', '💗', '⭐', '🌹', '✨'];
  const memoryBoard = document.getElementById('memoryBoard');
  let flipped = [];
  let lockBoard = false;

  function initMemory() {
    memoryBoard.innerHTML = '';
    flipped = [];
    lockBoard = false;
    const deck = [...symbols].sort(() => Math.random() - 0.5);
    deck.forEach((sym) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'mem-card';
      card.dataset.sym = sym;
      card.textContent = '؟';
      card.addEventListener('click', () => {
        if (lockBoard || card.classList.contains('revealed') || card.classList.contains('matched')) return;
        card.classList.add('revealed');
        card.textContent = sym;
        flipped.push(card);
        if (flipped.length === 2) {
          lockBoard = true;
          const [a, b] = flipped;
          if (a.dataset.sym === b.dataset.sym) {
            a.classList.add('matched');
            b.classList.add('matched');
            state.scores.memory += 1;
            saveState();
            renderScores();
            flipped = [];
            lockBoard = false;
            playTone(820, 0.15);
          } else {
            setTimeout(() => {
              a.classList.remove('revealed');
              b.classList.remove('revealed');
              a.textContent = '؟';
              b.textContent = '؟';
              flipped = [];
              lockBoard = false;
            }, 650);
          }
        }
      });
      memoryBoard.appendChild(card);
    });
  }
  document.getElementById('restartMemory').addEventListener('click', initMemory);

  // 5.2 الاختيارات
  const quizQuestions = [
    'مين يبدأ بالصلح غالباً؟',
    'مين يضحك أسرع؟',
    'مين ممكن ينسى ليش كان زعلان؟',
    'مين يحب المفاجآت أكثر؟'
  ];
  let quizIndex = 0;
  const quizQuestionEl = document.getElementById('quizQuestion');
  const quizFeedbackEl = document.getElementById('quizFeedback');
  quizQuestionEl.textContent = quizQuestions[0];

  document.querySelectorAll('.quiz-ans').forEach((btn) => {
    btn.addEventListener('click', () => {
      quizFeedbackEl.textContent = `تم تسجيل اختيارك: ${btn.dataset.who} — نتيجة لطيفة جداً!`;
      state.scores.quiz += 1;
      quizIndex = (quizIndex + 1) % quizQuestions.length;
      quizQuestionEl.textContent = quizQuestions[quizIndex];
      saveState();
      renderScores();
      playTone(640, 0.14);
    });
  });

  // 5.3 سرعة الضغط (15 ثانية)
  const clickArena = document.getElementById('clickArena');
  const clickTimerEl = document.getElementById('clickTimer');
  const clickCountEl = document.getElementById('clickCount');
  let clickInterval = null;
  let spawnInterval = null;

  function startClickChallenge() {
    clearInterval(clickInterval);
    clearInterval(spawnInterval);
    let timeLeft = 15;
    let roundScore = 0;
    clickTimerEl.textContent = '15';
    clickCountEl.textContent = '0';
    clickArena.innerHTML = '';

    const spawn = () => {
      const token = document.createElement('button');
      token.type = 'button';
      token.className = 'target-token';
      token.textContent = Math.random() > 0.5 ? '💗' : '⭐';
      token.style.left = `${10 + Math.random() * 78}%`;
      token.style.top = `${10 + Math.random() * 72}%`;
      token.addEventListener('click', () => {
        roundScore += 1;
        clickCountEl.textContent = String(roundScore);
        playTone(760, 0.08);
        token.remove();
      });
      clickArena.appendChild(token);
      setTimeout(() => token.remove(), 1100);
    };

    spawn();
    spawnInterval = setInterval(spawn, 550);
    clickInterval = setInterval(() => {
      timeLeft -= 1;
      clickTimerEl.textContent = String(timeLeft);
      if (timeLeft <= 0) {
        clearInterval(clickInterval);
        clearInterval(spawnInterval);
        state.scores.click = Math.max(state.scores.click, roundScore);
        saveState();
        renderScores();
        clickArena.innerHTML = `<button id="startClickGame" class="btn small primary" type="button">إعادة التحدي (${roundScore})</button>`;
        document.getElementById('startClickGame').addEventListener('click', startClickChallenge);
      }
    }, 1000);
  }
  document.getElementById('startClickGame').addEventListener('click', startClickChallenge);

  // 6. متحف الذكريات
  const framesGrid = document.getElementById('framesGrid');
  const dialog = document.getElementById('frameDialog');
  const dialogImg = document.getElementById('dialogImg');
  const dialogTitle = document.getElementById('dialogTitle');
  const dialogHiddenMsg = document.getElementById('dialogHiddenMsg');

  function renderMuseum() {
    framesGrid.innerHTML = '';
    state.customMemories.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'art-frame';
      if (item.image) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = item.title;
        card.appendChild(img);
      }
      const h3 = document.createElement('h3');
      h3.textContent = item.title;
      const p = document.createElement('p');
      p.textContent = item.quote;
      card.append(h3, p);
      card.addEventListener('click', () => {
        dialogTitle.textContent = item.title;
        dialogHiddenMsg.textContent = item.hidden;
        if (item.image) {
          dialogImg.src = item.image;
          dialogImg.classList.remove('hidden');
        } else {
          dialogImg.classList.add('hidden');
        }
        dialog.showModal();
        playTone(600, 0.15);
      });
      framesGrid.appendChild(card);
    });
  }
  document.getElementById('closeDialog').addEventListener('click', () => dialog.close());

  document.getElementById('addMemoryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('memTitle').value.trim();
    const note = document.getElementById('memNote').value.trim();
    const file = document.getElementById('memImage').files[0];
    if (!title || !note) return;

    const pushMemory = (imageData = '') => {
      state.customMemories.push({
        title,
        quote: 'ذكرى أضافتها سارة إلى المتحف.',
        hidden: note,
        image: imageData
      });
      saveState();
      renderMuseum();
      e.target.reset();
    };

    if (file) {
      const reader = new FileReader();
      reader.onload = () => pushMemory(String(reader.result || ''));
      reader.readAsDataURL(file);
    } else {
      pushMemory();
    }
  });

  // 7. حديقة الأمنيات
  const presetWishes = [
    'أيام مليئة بالضحك.',
    'تفاهم أكثر.',
    'ذكريات أجمل.',
    'مفاجآت غير متوقعة.',
    'ألا يطول الزعل بيننا.'
  ];
  const presetsWrap = document.getElementById('wishPresets');
  const gardenPlot = document.getElementById('gardenPlot');

  function plantWish(wish) {
    if (!wish) return;
    state.wishes.push(wish);
    saveState();
    renderGarden();
    playTone(720, 0.22, 'triangle');
  }

  presetWishes.forEach((w) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'wish-chip';
    chip.textContent = `🌹 ${w}`;
    chip.addEventListener('click', () => plantWish(w));
    presetsWrap.appendChild(chip);
  });

  document.getElementById('customWishForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('customWishInput');
    plantWish(input.value.trim());
    input.value = '';
  });

  function renderGarden() {
    gardenPlot.innerHTML = '';
    state.wishes.forEach((wish) => {
      const card = document.createElement('div');
      card.className = 'rose-card';
      card.innerHTML = `<span class="rose-bloom">🌸</span><strong>${wish}</strong>`;
      gardenPlot.appendChild(card);
    });
  }

  // 8. النهاية
  document.getElementById('finalSurpriseBtn').addEventListener('click', () => {
    document.getElementById('finalSurpriseBox').classList.remove('hidden');
    playTone(880, 0.35, 'triangle');
  });

  // تهيئة أولية
  renderLab();
  initMemory();
  renderScores();
  renderMuseum();
  renderGarden();
  goToPage(state.page);
})();