import { upload } from '@vercel/blob/client';

const $ = (id) => document.getElementById(id);
const api = (a, p = '') => `/api/app?a=${a}${p && '&p=' + encodeURIComponent(p)}`;
const size = (n) => {
  const i = n ? Math.min(4, Math.floor(Math.log(n) / Math.log(1024))) : 0;
  return `${+(n / 1024 ** i).toFixed(i ? 2 : 0)} ${['B', 'KB', 'MB', 'GB', 'TB'][i]}`;
};
let files = [];

function show(open) {
  $('login').hidden = open;
  $('drive').hidden = !open;
}

async function clearOffline() {
  await caches.delete('offline');
  await caches.delete('list');
}

async function refresh() {
  try {
    const res = await fetch(api('list'));
    const data = await res.json();
    if (res.status === 401) { await clearOffline(); return show(false); }
    if (!res.ok) throw new Error(data.error);
    files = data.files.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
    $('used').textContent = size(data.used);
    $('free').textContent = `${size(data.capacity - data.used)} free of 512 GB`;
    $('meter').max = data.capacity;
    $('meter').value = data.used;
    show(true);
    await render();
  } catch (e) {
    $('status').textContent = $('error').textContent = e.message;
  }
}

async function render() {
  const q = $('search').value.toLowerCase();
  const saved = await caches.open('offline');
  const rows = await Promise.all(files.filter((f) => f.pathname.toLowerCase().includes(q)).map(async (f) => {
    const url = api('get', f.pathname);
    const kept = Boolean(await saved.match(url));
    const li = document.createElement('li');
    const name = document.createElement('a');
    name.href = url;
    name.target = '_blank';
    name.textContent = f.pathname.slice(6).replace(/-[A-Za-z0-9]{20,}(?=\.[^.]*$|$)/, '');
    const meta = document.createElement('small');
    meta.textContent = `${size(f.size)}, ${new Date(f.uploadedAt).toLocaleDateString()}`;
    const button = (label, run) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = async () => {
        b.disabled = true;
        try { await run(); } catch (e) { $('status').textContent = e.message; }
        b.disabled = false;
      };
      return b;
    };
    li.append(name, meta,
      button(kept ? 'Remove offline copy' : 'Keep offline', async () => {
        if (kept) await saved.delete(url); else await saved.add(url);
        await render();
      }),
      button('Delete', async () => {
        if (!confirm(`Delete ${name.textContent}? This cannot be undone.`)) return;
        const res = await fetch(api('delete', f.pathname), { method: 'POST' });
        if (!res.ok) throw new Error('Delete failed. Check your connection.');
        await saved.delete(url);
        await refresh();
      }));
    return li;
  }));
  $('list').replaceChildren(...rows);
  $('empty').hidden = rows.length > 0;
}

async function send(list) {
  for (const file of [...list]) {
    try {
      await upload(`files/${file.name}`, file, {
        access: 'private',
        handleUploadUrl: api('upload'),
        multipart: file.size > 100 * 1024 ** 2,
        onUploadProgress: ({ percentage }) => ($('status').textContent = `Uploading ${file.name}: ${Math.round(percentage)}%`),
      });
      $('status').textContent = `Uploaded ${file.name}`;
    } catch (e) {
      $('status').textContent = `${file.name} did not upload. ${e.message}`;
      break;
    }
  }
  await refresh();
}

$('login').onsubmit = async (e) => {
  e.preventDefault();
  $('error').textContent = '';
  try {
    const res = await fetch(api('login'), { method: 'POST', body: JSON.stringify({ password: $('password').value }) });
    if (!res.ok) { $('error').textContent = (await res.json()).error; return; }
    $('password').value = '';
    await refresh();
  } catch { $('error').textContent = 'Could not sign in. Check your connection.'; }
};
$('lock').onclick = async () => {
  await clearOffline();
  await fetch(api('logout'), { method: 'POST' }).catch(() => {});
  location.reload();
};
$('picker').onchange = async (e) => { await send(e.target.files); e.target.value = ''; };
$('search').oninput = render;
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); if (!$('drive').hidden) send(e.dataTransfer.files); });

navigator.serviceWorker?.register('/sw.js');
refresh();
