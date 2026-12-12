const regionsEl = document.getElementById('regions');
const statusEl = document.getElementById('status');
const cardsEl = document.getElementById('cards');
const mapEl = document.getElementById('map');
const indoorEl = document.getElementById('indoor');
let selected;

// 데이터는 웹에서 모은 것이라 innerHTML 대신 textContent 로만 넣는다.
function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

// 지도 라이브러리를 못 불러와도(오프라인 등) 카드는 그대로 나와야 한다.
const map = window.L && L.map('map', { scrollWheelZoom: false }).setView([37.5665, 126.978], 11);
const markers = map && L.layerGroup().addTo(map);
if (map) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
} else {
  mapEl.hidden = true;
}

const hasSpot = (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng);

// 핀 색은 style.css 의 .pin 에서 정한다.
function pin(place) {
  const popup = el('div', '');
  popup.append(el('strong', place.name), el('div', place.desc));
  return L.circleMarker([place.lat, place.lng], { radius: 9, className: 'pin' }).bindPopup(popup);
}

function showPins(found) {
  if (!map) return new Map();
  const pins = new Map(found.filter(hasSpot).map((p) => [p, pin(p)]));
  markers.clearLayers();
  pins.forEach((marker) => markers.addLayer(marker));
  mapEl.hidden = pins.size === 0;
  if (pins.size) {
    map.invalidateSize();
    map.fitBounds(found.filter(hasSpot).map((p) => [p.lat, p.lng]), { padding: [40, 40], maxZoom: 15 });
  }
  return pins;
}

function card(place, marker) {
  const li = document.createElement('li');
  li.append(el('span', place.kind, 'kind'), el('h3', place.name), el('p', place.desc));
  if (/^(https:\/\/|images\/)/.test(place.image)) {
    const img = el('img', '', 'photo');
    img.alt = `${place.name} 사진`;
    img.loading = 'lazy';
    // 외부 주소는 언젠가 깨질 수 있으니, 그때는 사진 없는 카드로 둔다.
    img.onerror = () => img.remove();
    img.src = place.image;
    li.prepend(img);
  }
  if (marker) {
    const button = el('button', '지도에서 보기', 'locate');
    button.type = 'button';
    button.setAttribute('aria-label', `${place.name} 지도에서 보기`);
    button.addEventListener('click', () => {
      mapEl.scrollIntoView({ block: 'nearest' });
      map.setView(marker.getLatLng(), 15);
      marker.openPopup();
    });
    li.append(button);
  }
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
  selected = region;
  const indoorOnly = indoorEl.getAttribute('aria-pressed') === 'true';
  const found = places.filter((p) => p.region === region && (!indoorOnly || p.indoor));
  for (const button of regionsEl.children) {
    button.setAttribute('aria-pressed', String(button.textContent === region));
  }
  const pins = showPins(found);
  cardsEl.replaceChildren(...found.map((p) => card(p, pins.get(p))));
  const label = indoorOnly ? '실내 ' : '';
  statusEl.textContent = found.length ? `${region} ${label}추천 ${found.length}곳` : `${region}에는 아직 ${label}장소가 없어요.`;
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
    indoorEl.addEventListener('click', () => {
      indoorEl.setAttribute('aria-pressed', String(indoorEl.getAttribute('aria-pressed') !== 'true'));
      if (selected) show(selected, places);
    });
    statusEl.textContent = '지역을 누르면 갈 만한 곳이 나와요.';
  })
  .catch((err) => {
    console.error(err);
    statusEl.textContent = '장소 데이터를 불러오지 못했어요. data/places.json 을 확인하고 새로고침해 주세요.';
  });
