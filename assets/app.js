/* ========= YOUR SETTINGS ========= */
const CONFIG = {
  API_KEY: 'YOUR_API_KEY',
  CHANNEL_ID: 'UCnFV__jMDZr6yE5oP3Y5gyw', // starts with "UC"
  HANDLE: '@aymanskaik',           // used if CHANNEL_ID is not set
  VIDEO_IDS: [],                   // manual option, e.g. ['abc123XYZ_0']
  PER_PAGE: 9
};
/* ================================= */
const $ = id => document.getElementById(id);
const hasKey = CONFIG.API_KEY && CONFIG.API_KEY !== 'YOUR_API_KEY';
const hasChannel = /^UC[\w-]{22}$/.test(CONFIG.CHANNEL_ID);
let uploadsId = hasChannel ? 'UU' + CONFIG.CHANNEL_ID.slice(2) : '';
let nextPage = '';

function addVideo(src, title, wide) {
  const card = document.createElement('figure');
  if (wide) card.className = 'sm:col-span-2 lg:col-span-3 w-full max-w-4xl mx-auto';
  const frame = document.createElement('iframe');
  Object.assign(frame, { src, title, loading: 'lazy', allowFullscreen: true,
    allow: 'accelerometer; encrypted-media; gyroscope; picture-in-picture',
    referrerPolicy: 'strict-origin-when-cross-origin',
    className: 'w-full aspect-video rounded-lg bg-night' });
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
  const caption = document.createElement('figcaption');
  caption.className = 'mt-3 font-semibold';
  caption.textContent = title;
  card.append(frame, caption);
  $('grid').append(card);
}

function showFallback() {
  $('grid').innerHTML = '';
  $('moreBtn').classList.add('hidden');
  if (CONFIG.VIDEO_IDS.length) {
    CONFIG.VIDEO_IDS.forEach((id, i) => addVideo('https://www.youtube-nocookie.com/embed/' + id, 'Video ' + (i + 1)));
  } else if (uploadsId) {
    addVideo('https://www.youtube-nocookie.com/embed/videoseries?list=' + uploadsId, 'Latest uploads', true);
  } else {
    for (let i = 0; i < 6; i++) {
      $('grid').insertAdjacentHTML('beforeend',
        `<a href="https://youtube.com/@aymanskaik" target="_blank" rel="noopener" class="group block">
          <span class="flex aspect-video items-center justify-center rounded-lg border border-amber/30 bg-night group-hover:border-amber">
            <span class="flex h-14 w-14 items-center justify-center rounded-full bg-amber text-night text-xl">▶</span>
          </span>
          <span class="block mt-3 text-muted">Watch on the YouTube channel</span>
        </a>`);
    }
  }
}

async function api(path, params) {
  const url = 'https://www.googleapis.com/youtube/v3/' + path + '?' + new URLSearchParams({ ...params, key: CONFIG.API_KEY });
  const res = await fetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || res.status);
  return data;
}

async function loadVideos() {
  $('moreBtn').disabled = true;
  try {
    if (!uploadsId) {
      const ch = await api('channels', { part: 'contentDetails', forHandle: CONFIG.HANDLE });
      uploadsId = ch.items[0].contentDetails.relatedPlaylists.uploads;
    }
    const data = await api('playlistItems', { part: 'snippet', playlistId: uploadsId,
      maxResults: CONFIG.PER_PAGE, ...(nextPage && { pageToken: nextPage }) });
    data.items
      .filter(v => !['Private video', 'Deleted video'].includes(v.snippet.title))
      .forEach(v => addVideo('https://www.youtube-nocookie.com/embed/' + v.snippet.resourceId.videoId, v.snippet.title));
    nextPage = data.nextPageToken || '';
    $('moreBtn').classList.toggle('hidden', !nextPage);
    $('status').textContent = '';
  } catch (err) {
    console.error('YouTube API:', err);
    $('status').textContent = 'The video list could not load. Visit the YouTube channel to watch.';
    if (!$('grid').children.length) showFallback();
  }
  $('moreBtn').disabled = false;
}

if (hasKey) { $('status').textContent = 'Loading videos…'; loadVideos(); } else showFallback();
$('moreBtn').addEventListener('click', loadVideos);

// Mobile menu
function setMenu(open) {
  $('menu').classList.toggle('hidden', !open);
  $('menu').classList.toggle('flex', open);
  $('menuBtn').setAttribute('aria-expanded', open);
}
$('menuBtn').addEventListener('click', () => setMenu($('menu').classList.contains('hidden')));
$('menu').addEventListener('click', e => { if (e.target.tagName === 'A') setMenu(false); });

// Scroll reveal
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('show'); io.unobserve(e.target); }
}), { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Hero strings: they vibrate when the pointer or a finger crosses them
const canvas = $('strings'), ctx = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const energy = [0, 26, 0, 18, 0, 10];
let w, h;
const stringY = i => h * (0.2 + i * 0.13);
function resize() {
  w = canvas.width = canvas.offsetWidth;
  h = canvas.height = canvas.offsetHeight;
  draw(0);
}
function draw(t) {
  ctx.clearRect(0, 0, w, h);
  energy.forEach((a, i) => {
    const y = stringY(i);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(w / 2, y + (still ? 0 : Math.sin(t / (28 + i * 4)) * a * 2), w, y);
    ctx.strokeStyle = `rgba(232,169,58,${0.18 + Math.min(a / 40, 0.5)})`;
    ctx.lineWidth = 2.5 - i * 0.3;
    ctx.stroke();
    energy[i] *= 0.975;
  });
}
function animate(t) { draw(t); requestAnimationFrame(animate); }
$('home').addEventListener('pointermove', e => {
  const y = e.clientY - canvas.getBoundingClientRect().top;
  energy.forEach((_, i) => { if (Math.abs(y - stringY(i)) < 12) energy[i] = 28; });
});
addEventListener('resize', resize);
resize();
if (!still) requestAnimationFrame(animate);
