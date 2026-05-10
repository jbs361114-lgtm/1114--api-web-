// ================================================
//  전주시 분리수거함 지도 — app.js
//  학번: 1114  이름: 이상건
//  기반: 기존 Gemini 코드 + 기능 확장
// ================================================

// ── 설정 ──────────────────────────────────────
const AUTH_KEY  = "599f4697dbbe04db4184154f9f82144d0bd5b5c234f1f489e057dff5ce68f300";
const API_BASE  = "https://openapi.jeonju.go.kr/rest/recyclingbin/getRecyclingbinList";
const PROXY     = "https://api.allorigins.win/get?url=";
const MAX_PAGES = 5;   // 최대 조회 페이지 수
const PER_PAGE  = 100; // 페이지당 항목 수

// ── 샘플 데이터 (API 실패 시 폴백) ──────────────
const SAMPLE_DATA = [
    { lat: 35.82422, lng: 127.14795, addr: "전주시청 앞 (샘플)", type: "캔·플라스틱" },
    { lat: 35.8145,  lng: 127.1526,  addr: "한옥마을 입구 (샘플)", type: "종이·유리" },
    { lat: 35.8465,  lng: 127.1288,  addr: "전북대학교 정문 (샘플)", type: "일반 분리수거함" },
    { lat: 35.8300,  lng: 127.1420,  addr: "덕진공원 입구 (샘플)", type: "캔·병류" },
    { lat: 35.8160,  lng: 127.1560,  addr: "경기전 앞 (샘플)", type: "플라스틱·종이" },
    { lat: 35.8110,  lng: 127.1490,  addr: "전주역 광장 (샘플)", type: "일반·재활용" },
    { lat: 35.8220,  lng: 127.1600,  addr: "남부시장 입구 (샘플)", type: "캔·플라스틱·유리" },
    { lat: 35.8350,  lng: 127.1460,  addr: "완산구청 부근 (샘플)", type: "분리수거함" },
];

// ── 전역 상태 ──────────────────────────────────
let allBins   = [];   // 전체 데이터
let markers   = [];   // 지도 마커 배열
let activeIdx = null; // 현재 활성 마커 인덱스

// ── 1. 지도 초기화 (전주시청 중심) ────────────
const map = L.map('map').setView([35.82422, 127.14795], 14);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors',
    maxZoom: 19
}).addTo(map);

// ── 2. 마커 아이콘 ────────────────────────────
function makeIcon(color) {
    const svg = encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
          <ellipse cx="14" cy="34" rx="6" ry="2" fill="rgba(0,0,0,0.18)"/>
          <path d="M14 1C8.2 1 3.5 5.7 3.5 11.5C3.5 19.5 14 33 14 33S24.5 19.5 24.5 11.5C24.5 5.7 19.8 1 14 1z"
            fill="${color}" stroke="white" stroke-width="1.8"/>
          <text x="14" y="15" text-anchor="middle" font-size="10" fill="white" font-family="sans-serif">♻</text>
        </svg>`
    );
    return L.divIcon({
        html: `<img src="data:image/svg+xml,${svg}" width="28" height="36"/>`,
        className: '',
        iconSize:   [28, 36],
        iconAnchor: [14, 36],
        popupAnchor:[0, -38]
    });
}
const ICON_DEFAULT = makeIcon('#2e7d32');
const ICON_ACTIVE  = makeIcon('#e65100');

// ── 3. XML 태그 값 추출 헬퍼 ─────────────────
function getTag(el, ...names) {
    for (const name of names) {
        const val = el.getElementsByTagName(name)[0]?.textContent?.trim();
        if (val) return val;
    }
    return '';
}

// ── 4. API 데이터 로드 ────────────────────────
async function loadData() {
    const collected = [];

    for (let page = 1; page <= MAX_PAGES; page++) {
        const target = `${API_BASE}?authKey=${AUTH_KEY}&pageNo=${page}&numOfRows=${PER_PAGE}`;
        const url    = PROXY + encodeURIComponent(target);

        try {
            const res  = await fetch(url, { signal: AbortSignal.timeout(8000) });
            const json = await res.json();
            const xml  = new DOMParser().parseFromString(json.contents || '', 'text/xml');

            // 태그명 후보 탐색 (list / item)
            let items = Array.from(xml.getElementsByTagName('list'));
            if (!items.length) items = Array.from(xml.getElementsByTagName('item'));
            if (!items.length) break;

            items.forEach(item => {
                const lat  = parseFloat(getTag(item, 'posy', 'lat', 'latitude', 'y'));
                const lng  = parseFloat(getTag(item, 'posx', 'lng', 'longitude', 'x'));
                const addr = getTag(item, 'address', 'addr', 'location') || '전주시';
                const type = getTag(item, 'crate', 'crateType', 'binType', 'type') || '분리수거함';

                // 좌표 유효성 검사 (전라북도 범위)
                if (!isNaN(lat) && !isNaN(lng) && lat > 35 && lat < 36 && lng > 126 && lng < 128) {
                    collected.push({ lat, lng, addr, type });
                }
            });

            if (items.length < PER_PAGE) break; // 마지막 페이지
        } catch (e) {
            console.warn(`[API] page ${page} 실패:`, e.message);
            break;
        }
    }

    return collected;
}

// ── 5. 마커 렌더링 ───────────────────────────
function renderMarkers(bins) {
    // 기존 마커 제거
    markers.forEach(m => map.removeLayer(m.marker));
    markers = [];

    bins.forEach((bin, i) => {
        const marker = L.marker([bin.lat, bin.lng], { icon: ICON_DEFAULT })
            .addTo(map)
            .bindPopup(
                `<div class="popup-title">${bin.addr}</div>
                 <span class="popup-type">♻ ${bin.type}</span>`,
                { maxWidth: 250 }
            );

        marker.on('click', () => setActive(i));
        markers.push({ marker, bin });
    });
}

// ── 6. 목록 렌더링 ───────────────────────────
function renderList(bins) {
    document.getElementById('stat-shown').textContent = bins.length;
    const list = document.getElementById('bin-list');

    if (!bins.length) {
        list.innerHTML = '<li class="empty-msg">검색 결과가 없습니다.</li>';
        return;
    }

    list.innerHTML = bins.map((bin, i) =>
        `<li class="bin-item" data-i="${i}" onclick="setActive(${i})">
            <span class="bin-icon">♻️</span>
            <div>
                <div class="bin-addr">${bin.addr}</div>
                <div class="bin-type">${bin.type}</div>
            </div>
        </li>`
    ).join('');
}

// ── 7. 활성 마커 전환 ────────────────────────
function setActive(idx) {
    // 이전 마커 원복
    if (activeIdx !== null && markers[activeIdx]) {
        markers[activeIdx].marker.setIcon(ICON_DEFAULT);
    }
    activeIdx = idx;

    const m = markers[idx];
    if (!m) return;

    // 마커 강조 + 지도 이동 + 팝업
    m.marker.setIcon(ICON_ACTIVE);
    map.flyTo([m.bin.lat, m.bin.lng], 17, { duration: 0.8 });
    m.marker.openPopup();

    // 목록 하이라이트
    document.querySelectorAll('.bin-item').forEach(el => el.classList.remove('active'));
    const el = document.querySelector(`.bin-item[data-i="${idx}"]`);
    if (el) {
        el.classList.add('active');
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// ── 8. 검색 필터 ─────────────────────────────
document.getElementById('search-input').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    const filtered = q
        ? allBins.filter(b =>
            b.addr.toLowerCase().includes(q) ||
            b.type.toLowerCase().includes(q))
        : allBins;

    renderMarkers(filtered);
    renderList(filtered);
    activeIdx = null;
});

// ── 9. 진입점 ────────────────────────────────
(async () => {
    let bins = [];

    try {
        bins = await loadData();
    } catch (e) {
        console.error('[APP] loadData 오류:', e);
    }

    // API 실패 시 샘플 데이터 사용
    if (!bins.length) {
        bins = SAMPLE_DATA;
        const banner = document.getElementById('error-banner');
        banner.textContent =
            '⚠️ 실시간 API 데이터를 불러오지 못해 샘플 데이터를 표시합니다. (CORS 제한 또는 인증키 확인 필요)';
        banner.style.display = 'block';
        setTimeout(() => { banner.style.display = 'none'; }, 7000);
    }

    allBins = bins;
    document.getElementById('stat-total').textContent = bins.length;
    document.getElementById('stat-shown').textContent = bins.length;

    renderMarkers(bins);
    renderList(bins);

    // 로딩 오버레이 숨기기
    document.getElementById('loading-overlay').style.display = 'none';
})();
