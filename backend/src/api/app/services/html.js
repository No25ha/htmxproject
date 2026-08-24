'use strict';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const ROLE_LABEL = {
  owner: 'Company Owner',
  'team-leader': 'Team Leader',
  employee: 'Employee',
};

const fmtDateTime = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const duration = (start, end) => {
  if (!start || !end) return '—';
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (Number.isNaN(ms) || ms < 0) return '—';
  const mins = Math.round(ms / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h > 0 ? h + 'h ' : ''}${m}m`;
};

const toLocalInput = (v) => {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

/** One work log as a table row (read mode). */
function workLogRow(log, { editable = false } = {}) {
  const actions = editable
    ? `<div class="row-actions">
         <button class="btn-ghost btn-sm" hx-get="/api/app/worklogs/${log.id}/edit"
                 hx-target="#log-${log.id}" hx-swap="outerHTML">Edit</button>
         <button class="btn-ghost btn-sm btn-danger" hx-delete="/api/app/worklogs/${log.id}"
                 hx-target="#log-${log.id}" hx-swap="outerHTML"
                 hx-confirm="Delete this task?">Delete</button>
       </div>`
    : '';
  return `<tr id="log-${log.id}">
    <td><strong>${esc(log.title)}</strong>${log.description ? `<br><span class="muted">${esc(log.description)}</span>` : ''}</td>
    <td>${fmtDateTime(log.startTime)}</td>
    <td>${fmtDateTime(log.endTime)}</td>
    <td><span class="pill">${duration(log.startTime, log.endTime)}</span></td>
    ${editable ? `<td>${actions}</td>` : ''}
  </tr>`;
}

/** Inline edit row for a work log. */
function workLogEditRow(log) {
  return `<tr id="log-${log.id}">
    <td colspan="5">
      <form class="formrow four" hx-put="/api/app/worklogs/${log.id}" hx-target="#log-${log.id}" hx-swap="outerHTML">
        <div>
          <label>Task</label>
          <input name="title" value="${esc(log.title)}" required />
          <label>Description</label>
          <input name="description" value="${esc(log.description || '')}" />
        </div>
        <div><label>Start</label><input type="datetime-local" name="startTime" value="${toLocalInput(log.startTime)}" /></div>
        <div><label>End</label><input type="datetime-local" name="endTime" value="${toLocalInput(log.endTime)}" /></div>
        <div class="row-actions">
          <button class="btn btn-sm" type="submit">Save</button>
          <button class="btn-ghost btn-sm" type="button"
                  hx-get="/api/app/worklogs/${log.id}/row" hx-target="#log-${log.id}" hx-swap="outerHTML">Cancel</button>
        </div>
      </form>
    </td>
  </tr>`;
}

/** The add-work-log form + table of a member's own logs. */
function workLogSection(member, logs) {
  const rows = logs.length
    ? logs.map((l) => workLogRow(l, { editable: true })).join('')
    : `<tr id="empty"><td colspan="5" class="muted">No tasks logged yet.</td></tr>`;

  return `<div class="card">
    <h2>Log a task</h2>
    <form class="formrow four" hx-post="/api/app/worklogs" hx-target="#log-body" hx-swap="afterbegin"
          hx-on::after-request="if(event.detail.successful) this.reset()">
      <input type="hidden" name="memberId" value="${member.id}" />
      <div>
        <label>What did you work on?</label>
        <input name="title" placeholder="e.g. Fix login bug" required />
        <label>Description (optional)</label>
        <input name="description" placeholder="Details…" />
      </div>
      <div><label>Started at</label><input type="datetime-local" name="startTime" /></div>
      <div><label>Ended at</label><input type="datetime-local" name="endTime" /></div>
      <div><button class="btn" type="submit">Add</button></div>
    </form>
  </div>
  <div class="card">
    <h2>My tasks</h2>
    <table>
      <thead><tr><th>Task</th><th>Start</th><th>End</th><th>Duration</th><th></th></tr></thead>
      <tbody id="log-body">${rows}</tbody>
    </table>
  </div>`;
}

module.exports = {
  esc,
  workLogRow,
  workLogEditRow,
  workLogSection,
  ROLE_LABEL,
  fmtDateTime,
  duration,
  toLocalInput,
};
