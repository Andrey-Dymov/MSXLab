import { addSample, forecast, averageSpeeds } from './burndown.mjs';
import { REGIONS, parseAddressList, indexEntries, coverage, hex, RECENT_MS, updateActivity } from './memory-map-data.mjs';

const addressEl = document.querySelector('#address');
const statusEl = document.querySelector('#status');
const linksEl = document.querySelector('#links');
const regionsEl = document.querySelector('#regions');
const documentUrl = new URL('../../docs/rom-addresses.md', import.meta.url);
const canvases = [];
let indexed, selected = null, entryCount = 0;
let activity = null, expiryTimer;
// A new series avoids treating the newly included data as work done at refresh time.
const HISTORY_KEY = 'msx-basic-memory-map-burndown-v3-multiple-files';
let history = [];
try { const stored = JSON.parse(localStorage.getItem(HISTORY_KEY)); if (Array.isArray(stored)) history = stored; } catch { /* Start a new local history. */ }

const STORAGE_KEY = 'msx-basic-memory-map-activity-v1';
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (saved && saved.signatures && saved.recent) activity = saved;
} catch { /* Continue without persisted activity. */ }

function rememberActivity() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(activity)); } catch { /* Storage is optional. */ }
}


function show(address) {
  const region = REGIONS.find(item => address >= item.start && address <= item.end);
  addressEl.textContent = hex(address);
  linksEl.replaceChildren();
  if (!region) { statusEl.textContent = 'Этот адрес находится вне показанных областей.'; return; }
  const entries = indexed[address];
  const isRecent = activity?.recent[address] !== undefined && Date.now() - activity.recent[address] < RECENT_MS;
  const hasData = entries.some(entry => entry.type === 'data');
  const hasCode = entries.some(entry => entry.type !== 'data');
  statusEl.textContent = entries.length ? `${region.label} · ${hasData ? 'данные ROM' : ''}${hasData && hasCode ? ' · ' : ''}${hasCode ? `диапазон связан с JavaScript; проверка может быть частичной${isRecent ? ' · недавно обновлено' : ''}` : ''}` : `${region.label} · отсутствует в реестре`;
  for (const entry of entries) {
    const section = document.createElement('p');
    const link = document.createElement('a'); link.href = entry.url; link.textContent = entry.name; link.target = '_blank'; link.rel = 'noopener';
    section.append(link, document.createElement('br'), document.createTextNode(entry.ranges.map(r => `${hex(r.start)}–${hex(r.end)}`).join(', ')), document.createElement('br'), document.createTextNode(entry.description));
    linksEl.append(section);
  }
}

function render() {
  for (const region of REGIONS) {
    const block = document.createElement('div'); block.className = 'region';
    const heading = document.createElement('div'); heading.className = 'region-title';
    const name = document.createElement('strong'); name.textContent = region.label;
    const range = document.createElement('span'); range.textContent = `${hex(region.start)} — ${hex(region.end)}`;
    heading.append(name, range);
    const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = ((region.end - region.start + 1) / 128) * 2;
    canvas.tabIndex = 0; canvas.setAttribute('aria-label', `${region.label}: ${hex(region.start)} — ${hex(region.end)}. Используйте поиск для выбора адреса.`);
    function position(event) { const rect = canvas.getBoundingClientRect(); const x = Math.max(0, Math.min(127, Math.floor((event.clientX - rect.left) * canvas.width / rect.width / 2))); const y = Math.max(0, Math.min(canvas.height / 2 - 1, Math.floor((event.clientY - rect.top) * canvas.height / rect.height / 2))); return Math.min(region.end, region.start + y * 128 + x); }
    canvas.addEventListener('pointermove', event => { show(position(event)); });
    canvas.addEventListener('click', event => { selected = position(event); show(selected); });
    canvas.addEventListener('pointerleave', () => { if (selected !== null) show(selected); });
    block.append(heading, canvas); regionsEl.append(block); canvases.push({ region, canvas });
  }
}

document.querySelector('#lookup').addEventListener('submit', event => {
  event.preventDefault(); const value = document.querySelector('#address-input').value.trim().replace(/^\$/, ''); const error = document.querySelector('#error');
  if (!/^[0-9a-f]{1,4}$/i.test(value)) { error.textContent = 'Введите адрес от 0000 до FFFF.'; return; }
  error.textContent = ''; selected = parseInt(value, 16); show(selected);
});

function redraw() {
  for (const { region, canvas } of canvases) {
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#343b38'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#58d387';
    for (let a = region.start; a <= region.end; a++) if (indexed[a].length) { const i = a - region.start; ctx.fillStyle = indexed[a].some(entry => entry.type === 'data') ? '#65bfff' : activity?.recent[a] !== undefined && Date.now() - activity.recent[a] < RECENT_MS ? '#c1ffd4' : '#58d387'; ctx.fillRect((i % 128) * 2, Math.floor(i / 128) * 2, 2, 2); }
  }
  const result = coverage(indexed, REGIONS[1]);
  const label = document.querySelector('#coverage');
  label.replaceChildren(document.createTextNode('ROM BASIC $4000–$7FFF: '));
  const value = document.createElement('strong'); value.textContent = `${result.percent.toFixed(2)} %`;
  const speed = averageSpeeds(history).at(-1)?.value;
  const speedText = speed === undefined ? '—' : new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(speed);
  label.append(value, document.createTextNode(` · ${speedText} байт/мин · учтено (${result.covered} из ${result.total} байтов) · записей: ${entryCount}`));
  if (selected !== null) show(selected);
}

function drawBurndown() {
  const svg = document.querySelector('#burndown'), message = document.querySelector('#forecast');
  svg.replaceChildren();
  if (!history.length) return;
  const ns = 'http://www.w3.org/2000/svg';
  function element(tag, attributes, text) {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    svg.append(node); return node;
  }
  const first = history[0], last = history.at(-1), finish = forecast(history);
  const start = first.time;
  const end = finish ?? Math.max(last.time, start + 60000);
  const x = t => 35 + (t - start) / Math.max(1, end - start) * 225;
  const y = remaining => 10 + (100 - remaining) / 100 * 110;
  const remaining = sample => 100 * (1 - sample.covered / sample.total);
  for (const percent of [0, 25, 50, 75, 100]) {
    const pos = y(percent);
    element('line', { x1: 35, y1: pos, x2: 260, y2: pos, stroke: '#35433a', 'stroke-width': 1 });
    element('text', { x: 30, y: pos + 3, 'text-anchor': 'end' }, `${percent}%`);
  }
  const points = history.map(sample => `${x(sample.time)},${y(remaining(sample))}`).join(' ');
  element('polyline', { points, fill: 'none', stroke: '#58d387', 'stroke-width': 2 });
  element('circle', { cx: x(last.time), cy: y(remaining(last)), r: 2.5, fill: '#c1ffd4' });
  const speeds = averageSpeeds(history);
  if (speeds.length) {
    const values = speeds.map(point => point.value);
    const max = Math.max(0.01, ...values), min = Math.min(0, ...values);
    const sy = value => 10 + (max - value) / (max - min) * 110;
    const speedPoints = speeds.map(point => `${x(point.time)},${sy(point.value)}`).join(' ');
    element('polyline', { points: speedPoints, fill: 'none', stroke: '#71acff', 'stroke-width': 2 });
    const latest = speeds.at(-1);
    element('circle', { cx: x(latest.time), cy: sy(latest.value), r: 2.5, fill: '#71acff' });
    const fmt = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 3 });
    for (let step = 0; step <= 4; step++) {
      const value = min + (max - min) * step / 4;
      element('text', { x: 265, y: sy(value) + 3, class: 'speed-axis' }, fmt.format(value));
    }
  }
  const date = t => new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(t);
  element('text', { x: 35, y: 138 }, date(start));
  element('text', { x: 260, y: 138, 'text-anchor': 'end' }, date(end));
  if (last.covered === last.total) message.textContent = 'Все адреса учтены.';
  else if (!finish) message.textContent = 'Прогноз: —';
  else {
    const fraction = Math.min(1, (end - last.time) / (finish - last.time));
    element('line', { x1: x(last.time), y1: y(remaining(last)), x2: x(end), y2: y(remaining(last) * (1 - fraction)), stroke: '#9ad9ae', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
    message.textContent = `Прогноз: ~${date(finish)} ${new Date(finish).getFullYear()} г.`;
  }
}

function scheduleExpiry() {
  clearTimeout(expiryTimer);
  const now = Date.now();
  const times = Object.values(activity.recent).map(time => time + RECENT_MS).filter(time => time > now);
  if (times.length) expiryTimer = setTimeout(() => {
    activity = updateActivity(activity.signatures, indexed, activity.recent, Date.now());
    rememberActivity(); redraw(); scheduleExpiry();
  }, Math.max(1, Math.min(...times) - now));
}

async function refresh() {
  try {
    const response = await fetch(documentUrl, { cache: 'no-store' }); if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const entries = parseAddressList(await response.text(), documentUrl);
    const updated = indexEntries(entries);
    activity = updateActivity(activity?.signatures ?? null, updated, activity?.recent ?? {}, Date.now());
    indexed = updated;
    entryCount = entries.length;
    rememberActivity();
    scheduleExpiry();
    if (!canvases.length) render();
    const result = coverage(indexed, REGIONS[1]);
    history = addSample(history, Date.now(), result.covered, result.total);
    redraw();
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* Continue without storage. */ }
    drawBurndown();
    document.querySelector('#load-error').textContent = '';
    document.querySelector('#lookup button').disabled = false;
  } catch (error) {
    document.querySelector('#load-error').textContent = `Не удалось обновить список адресов: ${error.message}. Повторная попытка через 30 секунд.`;
    if (!indexed) document.querySelector('#lookup button').disabled = true;
  }
}

await refresh();
setInterval(refresh, 30000);
