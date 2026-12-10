/* global document, window, localStorage, navigator */
const terms = [
  [
    'go sightseeing',
    'осматривать достопримечательности',
    'We’re going sightseeing along the Thames.',
  ],
  [
    'take a river cruise',
    'отправиться на прогулку по реке',
    'We’re taking a river cruise after lunch.',
  ],
  ['visit an art gallery', 'посетить художественную галерею', 'I’m going to visit an art gallery.'],
  ['climb a tower', 'подняться на башню', 'Let’s climb a tower for the view.'],
  [
    'browse the market stalls',
    'прогуляться по торговым рядам',
    'I usually browse the market stalls before I buy anything.',
  ],
  ['try local dishes', 'попробовать местные блюда', 'Let’s try local dishes at the market.'],
  [
    'explore the old town',
    'исследовать старый город',
    'We’re going to explore the old town on foot.',
  ],
  [
    'take a walking tour',
    'сходить на пешую экскурсию',
    'We’re taking a walking tour with a local guide.',
  ],
  ['visit a temple', 'посетить храм', 'We’re visiting a temple with our host tomorrow.'],
  [
    'take a scenic train ride',
    'прокатиться на поезде по красивому маршруту',
    'I’d love to take a scenic train ride.',
  ],
  [
    'hike to a viewpoint',
    'дойти пешком до смотровой площадки',
    'We’re going to hike to a viewpoint.',
  ],
  ['take photos at sunset', 'фотографировать на закате', 'I want to take photos at sunset.'],
  ['go sunbathing', 'позагорать', 'I usually go sunbathing in the morning.'],
  [
    'go scuba diving',
    'заняться дайвингом с аквалангом',
    'We’re going scuba diving with an instructor.',
  ],
  [
    'explore ancient ruins',
    'осмотреть древние руины',
    'Let’s explore ancient ruins on a day trip.',
  ],
];
const offers = [
  [0, 1, 2, 3, 7, 11],
  [4, 5, 2, 3, 7, 11],
  [8, 9, 10, 5, 11, 7],
  [12, 13, 14, 6, 5, 11],
];
const events = [
  'Your guide is running late. Find something to do nearby and agree on a new meeting time.',
  'It’s too hot for your first activity. Move it to the evening and choose something else for the morning.',
  'Your friend has already tried one of your activities. Replace it with something new for both of you.',
  'Your first activity takes twice as long as you thought. Decide what to drop and agree where to meet afterwards.',
  'Your friend wants one activity that costs nothing. Change your route and offer to organise it.',
  'You have just one hour together before your train. Pick one highlight and decide what to save for next time.',
];

const cities = [
  [
    'London',
    'Along the Thames',
    'Tate Modern',
    'Shakespeare’s Globe',
    'Walk along the river from the gallery to the theatre. Which stop would you book first?',
  ],
  [
    'Paris',
    'From the Louvre to the gardens',
    'Musée du Louvre',
    'Jardin des Tuileries',
    'You have an hour after the Louvre. Would you stay inside or walk through the gardens?',
  ],
  [
    'Kyoto',
    'A walk through Higashiyama',
    'Kiyomizu-dera',
    'Sannenzaka',
    'Plan a temple visit and a walk through the old streets. Where are you meeting your guide?',
  ],
  [
    'Antalya',
    'From the gate to the sea',
    'Hadrian’s Gate',
    'Old Harbour',
    'Explore the old town, then meet at the harbour. What will you do if it starts to rain?',
  ],
];
const $ = (selector) => document.querySelector(selector);
const sections = [...document.querySelector('main').children];
const controls = [...document.querySelectorAll('input,select,textarea')];
const plan = cities.map(() => []);
let city = 0,
  step = 0,
  previous = -1,
  draftKey = '';
function button(label, action) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.onclick = action;
  return b;
}
function saveDraft() {
  if (!draftKey) return;
  try {
    localStorage.setItem(
      draftKey,
      JSON.stringify({ values: controls.map((f) => f.value), plan, city, step }),
    );
    $('#draft-status').textContent = 'Черновик сохранён в этом браузере.';
  } catch {
    $('#draft-status').textContent = 'Браузер не смог сохранить черновик.';
  }
}
function selectCity(i) {
  city = i;
  const [name, title, first, second, question] = cities[i];
  const detail = $('#city-detail');
  detail.innerHTML =
    '<img class="district"><div><h3></h3><ol><li></li><li></li></ol><p></p><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></small></div>';
  const img = detail.querySelector('img');
  img.src = name.toLowerCase() + '.svg';
  img.alt = 'План района: 1 — ' + first + ', 2 — ' + second;
  detail.querySelector('h3').textContent = title;
  detail.querySelector('li').textContent = first;
  detail.querySelector('li:last-child').textContent = second;
  detail.querySelector('p').textContent = question;
  $('#cities').replaceChildren(
    ...cities.map(([label], n) => {
      const b = button(label, () => {
        selectCity(n);
        saveDraft();
      });
      b.setAttribute('aria-pressed', String(n === i));
      return b;
    }),
  );
  document
    .querySelectorAll('[data-city]')
    .forEach((pin, n) => pin.setAttribute('aria-pressed', String(n === i)));
  $('#popup').replaceChildren(
    ...offers[i].map((id) => {
      const b = button(terms[id][0], () => {
        plan[i].push(id);
        selectCity(i);
        saveDraft();
      });
      b.disabled = plan[i].includes(id);
      b.title = terms[id][1];
      return b;
    }),
  );
  const route = $('#route');
  route.replaceChildren();
  plan.forEach((ids, n) => {
    if (!ids.length) return;
    const group = document.createElement('div'),
      label = document.createElement('b');
    label.textContent = cities[n][0];
    group.append(label);
    ids.forEach((id) =>
      group.append(
        button(terms[id][0] + ' ×', () => {
          plan[n].splice(plan[n].indexOf(id), 1);
          selectCity(i);
          saveDraft();
        }),
      ),
    );
    route.append(group);
  });
  if (!route.children.length) route.textContent = 'Выбери первое занятие для своего маршрута.';
}
function show(index, scroll = true) {
  step = Math.min(sections.length - 1, Math.max(0, index));
  sections.forEach((s, i) => (s.hidden = i !== step));
  document
    .querySelectorAll('[data-step]')
    .forEach((b, i) => b.setAttribute('aria-current', i === step ? 'step' : 'false'));
  $('#back').disabled = step === 0;
  $('#next').hidden = step === sections.length - 1;
  $('#position').textContent = step + 1 + ' / ' + sections.length;
  if (scroll) {
    document.querySelector('nav').scrollIntoView();
    saveDraft();
  }
}
document.querySelectorAll('[data-city]').forEach((p, i) => {
  p.onclick = () => {
    selectCity(i);
    saveDraft();
  };
  p.onkeydown = (e) => {
    if (['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      p.onclick();
    }
  };
});
document.querySelectorAll('[data-step]').forEach((b, i) => (b.onclick = () => show(i)));
$('#back').onclick = () => show(step - 1);
$('#next').onclick = () => show(step + 1);
$('#draw').onclick = () => {
  previous = (previous + 1 + Math.floor(Math.random() * (events.length - 1))) % events.length;
  $('#event').textContent = events[previous];
};
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.!?,]/g, '')
    .trim()
    .replace(/\s+/g, ' ');
document.querySelectorAll('.activity').forEach((ex) => {
  const fields = [...ex.querySelectorAll('.control')],
    score = ex.querySelector('.score');
  ex.querySelector('.check').onclick = () => {
    let correct = 0;
    fields.forEach((f) => {
      const match = f.dataset.answer.split('|').some((a) => normalize(a) === normalize(f.value));
      f.setAttribute('aria-invalid', String(!match));
      if (match) correct++;
      const hint = document.getElementById(f.getAttribute('aria-describedby'));
      if (hint) hint.textContent = match ? 'Верно' : f.value ? 'Проверь по тексту' : 'Выбери ответ';
    });
    score.textContent = 'Верно: ' + correct + ' из ' + fields.length;
  };
  fields.forEach((f) =>
    f.addEventListener('input', () => {
      f.removeAttribute('aria-invalid');
      const hint = document.getElementById(f.getAttribute('aria-describedby'));
      if (hint) hint.textContent = '';
      score.textContent =
        fields.filter((n) => n.value).length + ' из ' + fields.length + ' заполнено';
    }),
  );
});
$('#copy').onclick = async () => {
  const f = $('#message');
  if (!f.value.trim()) {
    f.focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(f.value);
    $('#copy-status').textContent = 'Сообщение скопировано.';
  } catch {
    f.select();
    $('#copy-status').textContent = 'Нажми Ctrl+C или ⌘C, чтобы скопировать.';
  }
};
window.openStudentDraft = (id) => {
  draftKey = 'english-platform:next-stop:v1:' + id;
  try {
    const data = JSON.parse(localStorage.getItem(draftKey) || 'null');
    if (data) {
      controls.forEach((f, i) => {
        if (typeof data.values?.[i] === 'string') f.value = data.values[i];
      });
      plan.forEach((a, i) => a.push(...offers[i].filter((n) => data.plan?.[i]?.includes(n))));
      selectCity(cities[data.city] ? data.city : 0);
      show(Number.isInteger(data.step) ? data.step : 0, false);
    }
  } catch {
    /* Start with a blank draft when storage is unavailable. */
  }
  $('#handin').hidden = false;
};
document.addEventListener('input', saveDraft);
selectCity(0);
show(0, false);
