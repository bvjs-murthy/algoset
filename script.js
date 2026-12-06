const DATA_URL = 'strivers_a2z_dsa_categorized.json';

let data = null;
const $ = (id) => document.getElementById(id);

// Load the JSON at runtime
fetch(DATA_URL)
  .then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then(init)
  .catch((err) => {
    $('content').innerHTML =
      `<p class="error">Could not load ${DATA_URL} (${err.message}).<br>` +
      `Serve this folder over HTTP, e.g. <code>python -m http.server</code>, ` +
      `or pick the file manually: <input type="file" id="file" accept=".json"></p>`;
    $('file').addEventListener('change', async (e) => {
      init(JSON.parse(await e.target.files[0].text()));
    });
  });

function init(json) {
  data = json;
  const { metadata } = data;
  $('summary').textContent =
    `${metadata.total_problems} problems across ${metadata.total_categories} categories · Source: ${metadata.source}`;

  // Fill category dropdown from metadata
  const sel = $('category');
  sel.length = 1;
  metadata.categories.forEach((c) => sel.add(new Option(c, c)));

  ['search', 'difficulty', 'category'].forEach((id) =>
    $(id).addEventListener('input', render));
  render();
}

function render() {
  const q = $('search').value.trim().toLowerCase();
  const diff = $('difficulty').value;
  const cat = $('category').value;
  const filtering = q || diff || cat;

  const out = $('content');
  out.innerHTML = '';

  for (const name of data.metadata.categories) {
    if (cat && cat !== name) continue;

    const problems = data[name].filter(
      (p) => (!diff || p.difficulty === diff) &&
             (!q || p.title.toLowerCase().includes(q)));
    if (!problems.length) continue;

    // Group by subtopic, keeping original order
    const groups = new Map();
    for (const p of problems) {
      if (!groups.has(p.subtopic)) groups.set(p.subtopic, []);
      groups.get(p.subtopic).push(p);
    }

    const details = document.createElement('details');
    details.open = Boolean(filtering);
    details.innerHTML =
      `<summary>${esc(name)}<small>${problems.length} problems</small></summary>`;

    for (const [sub, items] of groups) {
      const h = document.createElement('h3');
      h.textContent = sub;
      const table = document.createElement('table');
      table.innerHTML =
        '<thead><tr><th>#</th><th>Title</th><th>Level</th></tr></thead><tbody>' +
        items.map((p) =>
          `<tr><td>${p.id}</td><td>${esc(p.title)}</td>` +
          `<td class="${esc(p.difficulty)}">${esc(p.difficulty)}</td></tr>`).join('') +
        '</tbody>';
      details.append(h, table);
    }
    out.append(details);
  }

  if (!out.children.length) out.innerHTML = '<p class="empty">No matching problems.</p>';
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
