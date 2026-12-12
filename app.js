const regionsEl = document.getElementById('regions');
const statusEl = document.getElementById('status');
const cardsEl = document.getElementById('cards');

// 데이터는 웹에서 모은 것이라 innerHTML 대신 textContent 로만 넣는다.
function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function card(place) {
  const li = document.createElement('li');
  li.append(el('span', place.kind, 'kind'), el('h3', place.name), el('p', place.desc));
  if (/^https?:\/\//.test(place.source)) {
    const link = el('a', '참고한 곳 보기');
    link.href = place.source;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `${place.name} 참고한 곳 보기 (새 창)`);
    li.append(link);
  }
  return li;
}

function show(region, places) {
  const found = places.filter((p) => p.region === region);
  for (const button of regionsEl.children) {
    button.setAttribute('aria-pressed', String(button.textContent === region));
  }
  cardsEl.replaceChildren(...found.map(card));
  statusEl.textContent = found.length ? `${region} 추천 ${found.length}곳` : `${region}에는 아직 장소가 없어요.`;
}

fetch('data/places.json', { cache: 'no-store' })
  .then((res) => {
    if (!res.ok) throw new Error(res.status);
    return res.json();
  })
  .then(({ regions, places }) => {
    for (const region of regions) {
      const button = el('button', region);
      button.type = 'button';
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => show(region, places));
      regionsEl.append(button);
    }
    statusEl.textContent = '지역을 누르면 갈 만한 곳이 나와요.';
  })
  .catch((err) => {
    console.error(err);
    statusEl.textContent = '장소 데이터를 불러오지 못했어요. data/places.json 을 확인하고 새로고침해 주세요.';
  });
