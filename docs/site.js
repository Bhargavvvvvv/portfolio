const theme = document.querySelector('#theme');
function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark);
  if (theme) {
    theme.setAttribute('aria-pressed', String(dark));
    theme.textContent = dark ? '☾' : '☼';
  }
}
let preference;
try { preference = localStorage.getItem('theme'); } catch {}
setTheme(preference !== 'light');
theme?.addEventListener('click', () => {
  const dark = !document.documentElement.classList.contains('dark');
  setTheme(dark);
  try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
});

const bioSwitch = document.querySelector('#bio-switch');
if (bioSwitch) {
  const choices = Array.from(bioSwitch.querySelectorAll('button[data-length]'), button => ({
    button, panel: document.getElementById(button.dataset.length)
  }));
  if (choices.length && choices.every(choice => choice.panel)) {
    bioSwitch.hidden = false;
    for (const choice of choices) {
      choice.button.addEventListener('click', () => {
        for (const { button, panel } of choices) {
          const selected = button === choice.button;
          panel.hidden = !selected;
          button.setAttribute('aria-pressed', String(selected));
        }
      });
    }
  }
}

const clock = document.querySelector('#local-time');
if (clock) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Stockholm', hour: '2-digit', minute: '2-digit'
  });
  function updateClock() { clock.textContent = formatter.format(new Date()); }
  updateClock();
  setInterval(updateClock, 30000);
}

const activityTimes = document.querySelectorAll('#activity time[datetime]');
if (activityTimes.length) {
  function updateActivityAges() {
    const now = Date.now();
    for (const time of activityTimes) {
      const minutes = Math.max(0, Math.floor((now - Date.parse(time.dateTime)) / 60000));
      if (minutes >= 1440) time.textContent = Math.floor(minutes / 1440) + 'd ago';
      else if (minutes >= 60) time.textContent = Math.floor(minutes / 60) + 'h ago';
      else time.textContent = minutes ? minutes + 'm ago' : 'just now';
    }
  }
  for (const time of activityTimes) time.title = time.textContent;
  updateActivityAges();
  setInterval(updateActivityAges, 60000);
}
