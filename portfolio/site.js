const projectButtons = document.querySelectorAll('[data-dialog]');

for (const button of projectButtons) {
  const dialog = document.getElementById(button.dataset.dialog);
  button.addEventListener('click', () => dialog.showModal());
}

const copyButton = document.querySelector('.copy-email');
const copyStatus = document.querySelector('.copy-status');

if (navigator.clipboard?.writeText) {
  copyButton.hidden = false;
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(copyButton.dataset.email);
      copyStatus.textContent = 'Email copied.';
    } catch {
      copyStatus.textContent = copyButton.dataset.email;
    }
  });
}

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const motionToggle = document.querySelector('.motion-toggle');
let manuallyPaused = false;

function syncMotionPreference() {
  const paused = motionPreference.matches || manuallyPaused;
  document.documentElement.dataset.motion = paused ? 'paused' : 'running';
  motionToggle.hidden = motionPreference.matches;
  motionToggle.textContent = manuallyPaused ? 'Resume motion' : 'Pause motion';
  document.dispatchEvent(new Event('portfolio-motion-change'));
}

motionToggle.addEventListener('click', () => {
  manuallyPaused = !manuallyPaused;
  syncMotionPreference();
});
motionPreference.addEventListener('change', syncMotionPreference);
syncMotionPreference();

if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove('reveal-pending');
        revealObserver.unobserve(entry.target);
      }
    }
  }, { threshold: 0.08 });

  const revealTargets = document.querySelectorAll(
    '.section-heading, .project-card, .experience-intro, .experience-list li, .stack-grid, .contact-panel',
  );

  for (const target of revealTargets) {
    if (target.getBoundingClientRect().top < window.innerHeight) continue;
    target.classList.add('reveal-pending');
    revealObserver.observe(target);
  }
}

const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
for (const visual of document.querySelectorAll('.project-visual')) {
  visual.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || event.pointerType !== 'mouse' ||
        document.documentElement.dataset.motion === 'paused') return;

    const bounds = visual.getBoundingClientRect();
    visual.style.setProperty('--card-x', ((event.clientX - bounds.left) / bounds.width * 100) + '%');
    visual.style.setProperty('--card-y', ((event.clientY - bounds.top) / bounds.height * 100) + '%');
  }, { passive: true });
}
