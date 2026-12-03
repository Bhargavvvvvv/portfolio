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
