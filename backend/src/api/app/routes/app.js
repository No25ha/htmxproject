'use strict';

// Custom routes: Strapi returns HTML *fragments* consumed by the separate
// frontend app via htmx. All public (auth:false) — this small project has no login.
module.exports = {
  routes: [
    // Role/member dashboard fragments
    { method: 'GET', path: '/app/fragments/member/:token', handler: 'app.memberFragment', config: { auth: false } },
    { method: 'GET', path: '/app/fragments/:role', handler: 'app.roleFragment', config: { auth: false } },

    // Actions (return HTML fragments too)
    { method: 'POST', path: '/app/invitations', handler: 'app.invite', config: { auth: false } },
    { method: 'POST', path: '/app/worklogs', handler: 'app.createLog', config: { auth: false } },
    { method: 'GET', path: '/app/worklogs/:id/edit', handler: 'app.editLog', config: { auth: false } },
    { method: 'GET', path: '/app/worklogs/:id/row', handler: 'app.rowLog', config: { auth: false } },
    { method: 'PUT', path: '/app/worklogs/:id', handler: 'app.updateLog', config: { auth: false } },
    { method: 'DELETE', path: '/app/worklogs/:id', handler: 'app.deleteLog', config: { auth: false } },
  ],
};
