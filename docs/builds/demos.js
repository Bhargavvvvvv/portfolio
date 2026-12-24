// Show the first exchange, reminder and trace when the visitor reaches them.
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('seen');
    observer.unobserve(entry.target);
  }
}, { threshold: .25 });

for (const demo of document.querySelectorAll('.demo')) {
  const button = demo.querySelector('button');
  observer.observe(demo);
  button.addEventListener('click', () => demo.classList.toggle('changed'));
  button.hidden = false;
}
