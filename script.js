(() => {
  'use strict';

  const SECONDS = 60;
  const BEST_KEY = 'fata-cesam-quiz-best';
  const WHATSAPP = 'https://wa.me/212674072510?text=' + encodeURIComponent('Bonjour, je souhaite rejoindre la communauté fata Maroc.');

  // La première réponse de chaque liste est la bonne ; l'ordre est mélangé à l'affichage.
  const QUESTIONS = [
    { q: 'Quel est le statut de fata.school ?',
      a: ['Une association à but non lucratif, loi de 1901', 'Une université publique', 'Une société cotée en bourse', 'Une agence gouvernementale'],
      why: 'fata.school est une association à but non lucratif de droit français, régie par la loi de 1901.' },
    { q: 'Quel est le rôle de fata.dev ?',
      a: ["Créer des logiciels d'apprentissage du numérique", 'Vendre des ordinateurs', 'Fournir un accès à Internet', 'Délivrer des diplômes universitaires'],
      why: "fata.dev est une entreprise sociale qui crée des logiciels d'apprentissage du numérique." },
    { q: 'Combien de questions contient le quiz du jour ?',
      a: ['10', '5', '20', '50'],
      why: 'Le quiz du jour compte 10 questions, avec le langage et la difficulté au choix, sans compte.' },
    { q: "Sur quelles plateformes l'application fata est-elle disponible ?",
      a: ['iOS, Android et Web', 'iOS uniquement', 'Android uniquement', 'Web uniquement'],
      why: 'fata est disponible sur trois plateformes : iOS, Android et Web.' },
    { q: 'Que se passe-t-il après avoir utilisé fata hors connexion ?',
      a: ['Tout se synchronise au retour du réseau', 'La progression est effacée', 'Il faut créer un nouveau compte', "Il faut réinstaller l'application"],
      why: 'Le mode hors connexion permet de continuer sans réseau, puis se synchronise au retour de la connexion.' },
    { q: "Que comprend l'offre Core ?",
      a: ['Les contenus débutant et intermédiaire, gratuitement', 'Les parcours de carrière', "La gestion d'équipe et les rapports", 'Uniquement les contenus avancés'],
      why: "L'offre Core est gratuite et donne accès aux contenus débutant et intermédiaire." },
    { q: "Quel est le prix mensuel de l'offre Organisation ?",
      a: ['25 $ par siège', '5 $ par siège', '50 $ par siège', '250 $ par siège'],
      why: "L'offre Organisation coûte 25 $ par siège et par mois ou 250 $ par an, à partir de 5 sièges." },
    { q: 'En quoi consiste la répétition espacée ?',
      a: ['Réviser à intervalles réguliers pour mieux retenir', 'Tout réviser la veille', 'Lire une leçon une seule fois', 'Apprendre sans jamais réviser'],
      why: "Revoir une notion à intervalles réguliers limite l'oubli : la mémorisation remonte à chaque révision." }
  ];

  const play = document.getElementById('play');
  const stage = document.getElementById('stage');
  const live = document.getElementById('live');
  const nav = [...document.querySelectorAll('.nav a')];
  const layers = [...stage.children];
  const brace = '<svg viewBox="0 0 60 400"><path d="M52 12C28 12 28 28 28 60V150C28 184 20 200 6 200C20 200 28 216 28 250V340C28 372 28 388 52 388"/></svg>';
  layers.forEach(l => { l.innerHTML = `<div class="figure">${brace}<b></b>${brace}</div><div class="unit"></div>`; });

  let n = 0;
  let answers = [];     // { ok, given } par question
  let timed = true;
  let timer = null;

  /* ---------- Outils ---------- */
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function button(cls, text, fn) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function setStage(figure, unit, level, mode = '') {
    stage.className = 'stage ' + mode;
    stage.style.setProperty('--level', level);
    layers.forEach(l => {
      l.querySelector('b').textContent = figure;
      l.querySelector('.unit').textContent = unit;
    });
  }

  function link(cls, text, href) {
    const a = el('a', cls, text);
    a.href = href;
    if (!href.startsWith('#')) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }

  function screen(...nodes) {
    const s = el('section', 'screen');
    s.append(...nodes);
    play.replaceChildren(s);
    play.scrollTop = 0;
    return s;
  }

  function readBest() {
    try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { return 0; }
  }

  function saveBest(score) {
    const best = Math.max(score, readBest());
    try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* stockage indisponible */ }
    return best;
  }

  /* ---------- Accueil ---------- */
  function start() {
    const total = QUESTIONS.length;
    document.body.classList.remove('playing');
    setStage(total, 'questions', .42);

    const label = el('label', 'check');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = !timed;
    label.append(box, 'Jouer sans chronomètre');

    const actions = el('div', 'actions');
    actions.append(button('btn main big', 'Commencer le quiz', () => {
      timed = !box.checked;
      n = 0;
      answers = [];
      document.body.classList.add('playing');
      question();
    }));

    const nodes = [
      el('h1', '', "Qu'avez-vous retenu de fata ?"),
      el('p', 'lead', `${total} questions, 1 minute chacune. Une explication suit chaque réponse et votre score s'affiche à la fin.`),
      actions,
      label
    ];
    const partner = el('div', 'partner');
    partner.innerHTML = '<img src="assets/cesam.png" width="498" height="612" alt="Logo du CESAM"><p>Quiz de la session d\'information fata, en partenariat avec le CESAM</p>';
    nodes.push(partner);
    if (readBest()) nodes.splice(4, 0, el('p', 'best', `Votre meilleur score : ${readBest()} sur ${total}`));
    screen(...nodes);
  }

  /* ---------- Question ---------- */
  function stepBar() {
    const bar = el('div', 'steps');
    bar.setAttribute('aria-hidden', 'true');
    QUESTIONS.forEach((_, i) => bar.append(el('i', answers[i] ? (answers[i].ok ? 'ok' : 'ko') : i === n ? 'now' : '')));
    return bar;
  }

  function question() {
    const item = QUESTIONS[n];
    const total = QUESTIONS.length;
    const last = n === total - 1;
    live.textContent = '';

    const head = el('div', 'head');
    head.append(el('span', '', `Question ${n + 1} sur ${total}`), stepBar());
    const title = el('h2', '', item.q);
    title.tabIndex = -1;

    const opts = el('div', 'opts');
    const after = el('div', 'after');
    after.setAttribute('aria-live', 'polite');

    shuffle(item.a).forEach((text, i) => {
      const b = button('opt', null, () => answer(text));
      b.dataset.value = text;
      const key = el('kbd', '', 'ABCD'[i]);
      key.setAttribute('aria-hidden', 'true');
      b.append(key, el('span', '', text), el('em'));
      opts.append(b);
    });

    screen(head, title, opts, after);
    title.focus({ preventScroll: true });

    if (timed) countdown(); else setStage(n + 1, `sur ${total}`, (n + 1) / total);

    function countdown() {
      const end = Date.now() + SECONDS * 1000;
      let shown = SECONDS;
      setStage(SECONDS, 'secondes', 1);
      timer = setInterval(() => {
        const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
        if (left === shown) return;
        shown = left;
        setStage(left, left > 1 ? 'secondes' : 'seconde', left / SECONDS, 'run');
        if (left === 10) live.textContent = '10 secondes restantes';
        if (left === 0) answer(null);
      }, 200);
    }

    function answer(given) {
      if (answers[n]) return;
      clearInterval(timer);
      const right = item.a[0];
      const ok = given === right;
      answers[n] = { ok, given };

      [...opts.children].forEach(b => {
        b.setAttribute('aria-disabled', 'true');
        const mark = b.dataset.value === right ? 'ok' : b.dataset.value === given ? 'ko' : '';
        if (!mark) return;
        b.classList.add(mark);
        b.lastChild.textContent = mark === 'ok' ? '✓' : '✗';
        b.lastChild.setAttribute('role', 'img');
        b.lastChild.setAttribute('aria-label', mark === 'ok' ? 'bonne réponse' : 'votre réponse, incorrecte');
      });
      head.lastChild.replaceWith(stepBar());

      const verdict = ok ? 'Correct' : given === null ? 'Temps écoulé' : 'Incorrect';
      setStage(ok ? '✓' : '✗', verdict, 1, ok ? 'right' : 'wrong');

      const p = el('p');
      p.append(el('b', ok ? 't-ok' : 't-ko', verdict + '. '), item.why);
      const next = button('btn main', last ? 'Voir mes résultats' : 'Question suivante', () => {
        if (last) return results();
        n++;
        question();
      });
      after.append(p, next);
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    }
  }

  /* ---------- Résultats ---------- */
  function results() {
    const total = QUESTIONS.length;
    const score = answers.filter(a => a.ok).length;
    const best = saveBest(score);
    document.body.classList.remove('playing');
    setStage(score, `sur ${total}`, 0);
    stage.getBoundingClientRect(); // fixe le niveau zéro avant l'animation
    requestAnimationFrame(() => setStage(score, `sur ${total}`, score / total));

    const title = el('h1', '', score === total ? 'Sans faute, bravo !' : score >= total * .6 ? 'Très bon résultat !' : 'Une révision, et on recommence ?');
    title.tabIndex = -1;
    const line = el('p', 'best');
    line.append('Votre score : ', el('b', '', `${score} sur ${total}`), '. Meilleur score : ', el('b', '', `${best} sur ${total}`), '.');

    const actions = el('div', 'actions');
    actions.append(link('btn sun', 'Rejoindre fata', 'https://fata.app'), button('btn', 'Rejouer', start), link('btn', 'Voir les challenges', '#challenges'));

    const join = el('div', 'join');
    join.append(el('h2', '', 'Rejoignez la communauté fata Maroc'), inviteText(), whatsappButton('btn main'));

    const review = el('div', 'review');
    const list = el('ol');
    QUESTIONS.forEach((q, i) => {
      const { ok, given } = answers[i];
      const li = el('li');
      const mark = el('i', 'mark ' + (ok ? 'ok' : 'ko'), ok ? '✓' : '✗');
      mark.style.fontStyle = 'normal';
      mark.setAttribute('role', 'img');
      mark.setAttribute('aria-label', ok ? 'Correct' : 'Incorrect');
      const text = el('div');
      text.append(el('b', '', q.q), el('span', '', ok ? q.a[0] : `Bonne réponse : ${q.a[0]}. ${given === null ? 'Temps écoulé.' : 'Votre réponse : ' + given + '.'}`));
      li.append(mark, text);
      list.append(li);
    });
    review.append(el('h2', '', 'Vos réponses'), list);

    screen(title, line, actions, join, review);
    title.focus({ preventScroll: true });
  }

  /* ---------- fata Maroc ---------- */
  function inviteText() {
    const p = el('p');
    p.innerHTML = 'Vous voulez en faire partie ? Tout le monde est le bienvenu. Écrivez-moi sur WhatsApp au <b class="tel">+212 674 072 510</b>.';
    return p;
  }

  function whatsappButton(cls) {
    const a = link(cls, '', WHATSAPP);
    a.innerHTML = '<svg class="wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 20.500l1.300-4.300A8.600 8.600 0 1 1 8 19.300z"/><path d="M9 8.200c-.7.600-.6 1.900.6 3.500 1.300 1.800 3.200 3 4.400 2.900 1-.1 1.600-1 1.400-1.600l-1.900-1-.9.900c-1-.4-1.900-1.300-2.300-2.200l.8-.9-.8-1.900c-.4-.2-.9-.1-1.300.3z"/></svg>Écrire sur WhatsApp';
    return a;
  }

  function maroc() {
    setStage('+1', 'fata Maroc', .55);
    const box = el('div', 'invite');
    const text = el('div');
    const lead = inviteText();
    lead.className = 'lead';
    const actions = el('div', 'actions');
    actions.append(whatsappButton('btn main big'));
    text.append(lead, actions);
    const qr = el('figure', 'qr');
    qr.innerHTML = '<img src="assets/whatsapp-qr.png" width="780" height="784" alt="QR code qui ouvre la conversation WhatsApp au +212 674072510"><figcaption>Scannez pour m\'écrire</figcaption>';
    box.append(text, qr);
    screen(heading('Rejoignez la communauté fata Maroc'), box);
  }

  /* ---------- Challenges ---------- */
  function challenges() {
    setStage('XP', 'à gagner sur fata', .7);

    const app = el('article', 'inapp');
    app.innerHTML = `
      <h2>Dans l'application</h2>
      <dl>
        <div><dt>Quiz du jour</dt><dd>10 questions, un nouveau chaque jour</dd></div>
        <div><dt>Défis entre amis</dt><dd>Vous les lancez ou vous les recevez</dd></div>
        <div><dt>Challenges XP</dt><dd>Un objectif d'XP à atteindre</dd></div>
      </dl>`;

    const how = el('div', 'how');
    how.innerHTML = `
      <h2>Comment monter au classement</h2>
      <ol class="stairs">
        <li><b>Relevez un challenge</b><span>Ils sont organisés directement sur fata.</span></li>
        <li><b>Gagnez des XP</b><span>Chaque challenge vous en rapporte.</span></li>
        <li><b>Montez au classement général</b><span>Plus vous avez d'XP, plus votre place est haute.</span></li>
      </ol>`;

    const asso = el('div', 'how');
    asso.innerHTML = `
      <h2>Les challenges avec l'association</h2>
      <ul class="cards">
        <li><span>MIABE Hackathon 2026</span><b>1 440 participants</b><span>En ligne, dans 8 pays. Accès Pro et certificat pour les qualifiés.</span></li>
        <li><span>DevFest Lomé 2026</span><b>30 000 XP en une semaine</b><span>Ou 5 000 XP le jour même, pour gagner des cadeaux fata.</span></li>
        <li><span>DevFest Nairobi 2025</span><b>311 participants</b><span>Avec GDG Nairobi, pour continuer à pratiquer après le DevFest.</span></li>
        <li><span>Guinée, janvier 2025</span><b>2 ordinateurs portables à gagner</b><span>Une gagnante et un gagnant, par tirage au sort.</span></li>
      </ul>`;

    const activities = el('div', 'how');
    activities.innerHTML = `
      <h2>Les activités de l'association</h2>
      <ul class="activities">
        <li><b>Masterclass HTML et CSS</b><span>Conakry, 25 juillet 2026</span></li>
        <li><b>Masterclass en ligne : Internet et le Web</b><span>1er novembre 2026</span></li>
        <li><b>Hackathon : une nuit de code avec 22 équipes</b><span>Nairobi, 25 et 26 septembre 2026</span></li>
        <li><b>Journée d'orientation après le bac</b><span>Abidjan, 8 août 2026</span></li>
        <li><b>Forum des métiers du numérique</b><span>Abomey-Calavi, 18 juillet 2026</span></li>
        <li><b>DevFest : un stand et un challenge XP</b><span>Lomé, 12 et 13 décembre 2026</span></li>
      </ul>
      <p class="source">Source : <a href="https://fata.school/fr/actions" target="_blank" rel="noopener">fata.school/fr/actions</a></p>`;

    const actions = el('div', 'actions');
    actions.append(link('btn main', 'Relever un challenge sur fata', 'https://fata.app'), link('btn', 'Rejoindre fata Maroc', '#maroc'));
    screen(heading('Gagnez des XP, grimpez au classement'), app, how, asso, activities, actions);
  }

  function heading(text) {
    const h = el('h1', '', text);
    h.tabIndex = -1;
    return h;
  }

  /* ---------- Pages (#quiz, #challenges, #maroc) ---------- */
  function route(e) {
    clearInterval(timer);
    document.body.classList.remove('playing');
    live.textContent = '';
    const page = { '#challenges': challenges, '#maroc': maroc }[location.hash] || start;
    const hash = page === start ? '#quiz' : location.hash;
    nav.forEach(a => a.getAttribute('href') === hash ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    page();
    const h = play.querySelector('h1');
    if (e && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }
  window.addEventListener('hashchange', route);
  // Le logo ramène à l'accueil même si l'adresse contient déjà #quiz
  document.querySelector('.brand').addEventListener('click', () => { if (location.hash === '#quiz') route(true); });

  /* ---------- Clavier : A à D ou 1 à 4 ---------- */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const i = Math.max('abcd'.indexOf(e.key.toLowerCase()), '1234'.indexOf(e.key));
    const opt = document.querySelectorAll('.opt')[i];
    if (opt && e.key.length === 1) opt.click();
  });

  route();
})();
