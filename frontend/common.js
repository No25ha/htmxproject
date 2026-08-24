window.STRAPI_BASE = 'http://localhost:1337';

document.addEventListener('htmx:load', () => {
  if (window.htmx) window.htmx.config.selfRequestsOnly = false;
});
if (window.htmx) window.htmx.config.selfRequestsOnly = false;

document.addEventListener('htmx:configRequest', (event) => {
  if (event.detail.path && event.detail.path.startsWith('/api/')) {
    event.detail.path = window.STRAPI_BASE + event.detail.path;
  }
});
