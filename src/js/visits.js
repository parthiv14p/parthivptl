/**
 * VISITS: Vercel Web Analytics, without cookies. The numbers are in the Vercel dashboard under "Analytics".
 * The first page is one long page, so it also counts how far people come: /reached/projects, /reached/contact, /reached/end.
 */
export function initVisits() {
  if (/^(localhost|127\.|\[::1\])/.test(window.location.hostname)) return;
  window.va = window.va || function va(...args) { (window.vaq = window.vaq || []).push(args); };
  const script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  document.head.append(script);

  const io = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    io.unobserve(target);
    const path = `/reached/${target.dataset.reached}`;
    window.va('pageview', { route: path, path });
  }));
  document.querySelectorAll('[data-reached]').forEach((el) => io.observe(el));
}
