const theme = document.querySelector('#theme');
function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  theme.setAttribute('aria-pressed', String(dark));
  theme.textContent = dark ? '☾' : '☼';
}
let preference;
try { preference = localStorage.getItem('theme'); } catch {}
setTheme(preference !== 'light');
theme.addEventListener('click', () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
});
const bioSwitch = document.querySelector('#bio-switch');
if (bioSwitch) {
  bioSwitch.hidden = false;
  bioSwitch.addEventListener('click', event => {
    const choice = event.target.closest('[data-length]');
    if (!choice) return;
    for (const button of bioSwitch.querySelectorAll('button')) {
      const selected = button === choice;
      document.getElementById(button.dataset.length).hidden = !selected;
      button.setAttribute('aria-pressed', String(selected));
    }
  });
}

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit'
});
function updateClock() {
  document.querySelector('#local-time').textContent = formatter.format(new Date());
}
updateClock();
setInterval(updateClock, 30000);

async function showActivity() {
  const panel = document.querySelector('#activity');
  if (!panel) return;
  try {
    const response = await fetch('https://api.github.com/users/Bhargavvvvvv/repos?sort=pushed&per_page=3');
    if (!response.ok) return;
    const repos = await response.json();
    const items = document.createDocumentFragment();
    for (const repo of repos) {
      const item = document.createElement('div');
      const link = document.createElement('a');
      link.href = 'https://github.com/Bhargavvvvvv/' + encodeURIComponent(repo.name);
      link.textContent = repo.name;
      const date = document.createElement('small');
      date.textContent = 'Last push · ' + new Date(repo.pushed_at).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short', year: 'numeric'
      });
      item.append(link, date);
      items.append(item);
    }
    if (items.childElementCount) panel.replaceChildren(items);
  } catch {
    // The static profile link also works when the public API is unavailable.
  }
}
showActivity();
