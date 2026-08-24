'use strict';

const H = require('../services/html');

const MEMBER = 'api::member.member';
const COMPANY = 'api::company.company';
const WORKLOG = 'api::work-log.work-log';

const html = (ctx, markup) => {
  ctx.type = 'text/html';
  ctx.body = markup;
};

const randomToken = () =>
  'inv-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

// ---- data helpers -------------------------------------------------------

async function getCompany(strapi) {
  const [company] = await strapi.db.query(COMPANY).findMany({
    populate: { owner: true },
    limit: 1,
  });
  return company;
}

async function getMembers(strapi, companyId) {
  return strapi.db.query(MEMBER).findMany({
    where: { company: companyId },
    populate: { manager: true },
    orderBy: { id: 'asc' },
  });
}

async function getLogsFor(strapi, memberIds) {
  if (!memberIds.length) return [];
  return strapi.db.query(WORKLOG).findMany({
    where: { member: { id: { $in: memberIds } } },
    populate: { member: true },
    orderBy: { startTime: 'desc' },
  });
}

const roleLabel = (r) => H.ROLE_LABEL[r] || r;

function membersTbody(members) {
  return members
    .map(
      (m) => `<tr>
        <td><strong>${H.esc(m.name)}</strong><br><span class="muted">${H.esc(m.email || '')}</span></td>
        <td><span class="pill">${H.esc(roleLabel(m.roleType))}</span></td>
        <td>${m.manager ? H.esc(m.manager.name) : '—'}</td>
        <td><a href="member.html?token=${encodeURIComponent(m.token)}">Open link ↗</a></td>
      </tr>`
    )
    .join('');
}

// ---- role fragments (body only, no page shell) --------------------------

function ownerFragment(company, members, logs) {
  const teamLeaders = members.filter((m) => m.roleType === 'team-leader');
  const leaderOptions = teamLeaders
    .map((m) => `<option value="${m.id}">${H.esc(m.name)}</option>`)
    .join('');

  const logRows = logs.length
    ? logs
        .map(
          (l) => `<tr>
            <td>${H.esc(l.member?.name || '—')}</td>
            <td><strong>${H.esc(l.title)}</strong>${l.description ? `<br><span class="muted">${H.esc(l.description)}</span>` : ''}</td>
            <td>${H.fmtDateTime(l.startTime)}</td>
            <td>${H.fmtDateTime(l.endTime)}</td>
            <td><span class="pill">${H.duration(l.startTime, l.endTime)}</span></td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="5" class="muted">No work logged yet.</td></tr>`;

  return `
    <h1 class="title">${H.esc(company.name)}</h1>
    <p class="sub">Owner console — invite people and see everyone's work.</p>

    <div class="card">
      <h2>Invite a person</h2>
      <form class="formrow four" hx-post="/api/app/invitations" hx-target="#invite-result" hx-swap="innerHTML"
            hx-on::after-request="if(event.detail.successful) this.reset()">
        <div>
          <label>Full name</label>
          <input name="name" placeholder="e.g. Ahmed Ali" required />
          <label>Email</label>
          <input type="email" name="email" placeholder="person@company.com" />
        </div>
        <div>
          <label>Role</label>
          <select name="roleType">
            <option value="team-leader">Team Leader</option>
            <option value="employee">Employee</option>
          </select>
        </div>
        <div>
          <label>Manager (for employees)</label>
          <select name="managerId">
            <option value="">— none —</option>
            ${leaderOptions}
          </select>
        </div>
        <div><button class="btn" type="submit">Send invite</button></div>
      </form>
      <div id="invite-result"></div>
    </div>

    <div class="card">
      <h2>People (${members.length})</h2>
      <table>
        <thead><tr><th>Name</th><th>Role</th><th>Manager</th><th>Access link</th></tr></thead>
        <tbody id="members-body">${membersTbody(members)}</tbody>
      </table>
    </div>

    <div class="card">
      <h2>All work logs</h2>
      <table>
        <thead><tr><th>Person</th><th>Task</th><th>Start</th><th>End</th><th>Duration</th></tr></thead>
        <tbody>${logRows}</tbody>
      </table>
    </div>`;
}

function leaderFragment(leader, team, teamLogs, ownLogs) {
  const teamRows = team.length
    ? team
        .map(
          (m) => `<tr>
            <td><strong>${H.esc(m.name)}</strong></td>
            <td>${H.esc(m.email || '—')}</td>
            <td><a href="member.html?token=${encodeURIComponent(m.token)}">Open link ↗</a></td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="3" class="muted">No employees under you yet.</td></tr>`;

  const teamLogRows = teamLogs.length
    ? teamLogs
        .map(
          (l) => `<tr>
            <td>${H.esc(l.member?.name || '—')}</td>
            <td><strong>${H.esc(l.title)}</strong></td>
            <td>${H.fmtDateTime(l.startTime)}</td>
            <td>${H.fmtDateTime(l.endTime)}</td>
            <td><span class="pill">${H.duration(l.startTime, l.endTime)}</span></td>
          </tr>`
        )
        .join('')
    : `<tr><td colspan="5" class="muted">No work logged by your team yet.</td></tr>`;

  return `
    <h1 class="title">Hi ${H.esc(leader.name)}</h1>
    <p class="sub">Team Leader — your team and your own work.</p>

    <div class="card">
      <h2>My team (${team.length})</h2>
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Access link</th></tr></thead>
        <tbody>${teamRows}</tbody>
      </table>
    </div>

    <div class="card">
      <h2>My team's work logs</h2>
      <table>
        <thead><tr><th>Person</th><th>Task</th><th>Start</th><th>End</th><th>Duration</th></tr></thead>
        <tbody>${teamLogRows}</tbody>
      </table>
    </div>

    ${H.workLogSection(leader, ownLogs)}`;
}

function employeeFragment(member, logs) {
  return `
    <h1 class="title">Hi ${H.esc(member.name)}</h1>
    <p class="sub">Employee — log what you worked on today.</p>
    ${H.workLogSection(member, logs)}`;
}

// Build the right fragment for a member based on their role.
async function memberFragment(strapi, member) {
  const company = await getCompany(strapi);

  if (member.roleType === 'owner') {
    const members = await getMembers(strapi, company.id);
    const logs = await getLogsFor(strapi, members.map((m) => m.id));
    return ownerFragment(company, members, logs);
  }

  if (member.roleType === 'team-leader') {
    const team = await strapi.db.query(MEMBER).findMany({ where: { manager: member.id } });
    const teamLogs = await getLogsFor(strapi, team.map((m) => m.id));
    const ownLogs = await getLogsFor(strapi, [member.id]);
    return leaderFragment(member, team, teamLogs, ownLogs);
  }

  const logs = await getLogsFor(strapi, [member.id]);
  return employeeFragment(member, logs);
}

// ---- controller ---------------------------------------------------------

module.exports = {
  // Fragment for a role, using a representative demo member.
  async roleFragment(ctx) {
    const strapi = global.strapi;
    const { role } = ctx.params;
    const member = await strapi.db.query(MEMBER).findOne({ where: { roleType: role }, orderBy: { id: 'asc' } });
    if (!member) return html(ctx, `<div class="card muted">No ${H.esc(role)} found.</div>`);
    html(ctx, await memberFragment(strapi, member));
  },

  // Fragment for a specific person by their access token.
  async memberFragment(ctx) {
    const strapi = global.strapi;
    const member = await strapi.db.query(MEMBER).findOne({ where: { token: ctx.params.token } });
    if (!member) { ctx.status = 404; return html(ctx, `<div class="card muted">This link is not valid.</div>`); }
    html(ctx, await memberFragment(strapi, member));
  },

  // Owner creates an invite -> new member + a shareable link.
  async invite(ctx) {
    const strapi = global.strapi;
    const { name, email, roleType, managerId } = ctx.request.body || {};
    const company = await getCompany(strapi);

    const token = randomToken();
    await strapi.db.query(MEMBER).create({
      data: {
        name: name || 'Unnamed',
        email: email || null,
        roleType: ['team-leader', 'employee'].includes(roleType) ? roleType : 'employee',
        token,
        company: company.id,
        manager: managerId ? Number(managerId) : null,
      },
    });

    const link = `${ctx.request.header.origin || ''}/member.html?token=${token}`;
    strapi.log.info(`[invite] Invitation link for ${email || name}: ${link}`);

    const members = await getMembers(strapi, company.id);
    html(
      ctx,
      `<div class="ok">Invitation created for <strong>${H.esc(name)}</strong>. Share this link:
         <div class="link">${H.esc(link)}</div>
       </div>
       <tbody id="members-body" hx-swap-oob="true">${membersTbody(members)}</tbody>`
    );
  },

  // Add a work log for a member.
  async createLog(ctx) {
    const strapi = global.strapi;
    const { memberId, title, description, startTime, endTime } = ctx.request.body || {};
    const created = await strapi.db.query(WORKLOG).create({
      data: {
        title: title || 'Untitled',
        description: description || null,
        startTime: startTime || null,
        endTime: endTime || null,
        member: Number(memberId),
      },
    });
    html(ctx, H.workLogRow(created, { editable: true }) + `<tr id="empty" hx-swap-oob="delete"></tr>`);
  },

  async editLog(ctx) {
    const strapi = global.strapi;
    const log = await strapi.db.query(WORKLOG).findOne({ where: { id: Number(ctx.params.id) } });
    if (!log) { ctx.status = 404; ctx.body = ''; return; }
    html(ctx, H.workLogEditRow(log));
  },

  async rowLog(ctx) {
    const strapi = global.strapi;
    const log = await strapi.db.query(WORKLOG).findOne({ where: { id: Number(ctx.params.id) } });
    if (!log) { ctx.status = 404; ctx.body = ''; return; }
    html(ctx, H.workLogRow(log, { editable: true }));
  },

  async updateLog(ctx) {
    const strapi = global.strapi;
    const { title, description, startTime, endTime } = ctx.request.body || {};
    const updated = await strapi.db.query(WORKLOG).update({
      where: { id: Number(ctx.params.id) },
      data: {
        title: title || 'Untitled',
        description: description || null,
        startTime: startTime || null,
        endTime: endTime || null,
      },
    });
    html(ctx, H.workLogRow(updated, { editable: true }));
  },

  async deleteLog(ctx) {
    const strapi = global.strapi;
    await strapi.db.query(WORKLOG).delete({ where: { id: Number(ctx.params.id) } });
    ctx.type = 'text/html';
    ctx.body = '';
  },
};
