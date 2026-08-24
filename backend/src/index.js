'use strict';

// Seeds one demo company with an owner, a team leader, and two employees,
// plus a few work logs — so each role screen has something to show.
// Runs only once (skips if any company already exists).
async function seedDemoData(strapi) {
  const existing = await strapi.db.query('api::company.company').count();
  if (existing > 0) return;

  const company = await strapi.db.query('api::company.company').create({
    data: { name: 'Acme Inc.' },
  });

  const owner = await strapi.db.query('api::member.member').create({
    data: {
      name: 'Sara Owner',
      email: 'owner@acme.test',
      roleType: 'owner',
      token: 'owner-demo',
      company: company.id,
    },
  });

  await strapi.db.query('api::company.company').update({
    where: { id: company.id },
    data: { owner: owner.id },
  });

  const leader = await strapi.db.query('api::member.member').create({
    data: {
      name: 'Omar Leader',
      email: 'leader@acme.test',
      roleType: 'team-leader',
      token: 'leader-demo',
      company: company.id,
      manager: owner.id,
    },
  });

  const emp1 = await strapi.db.query('api::member.member').create({
    data: {
      name: 'Youssef',
      email: 'youssef@acme.test',
      roleType: 'employee',
      token: 'emp1-demo',
      company: company.id,
      manager: leader.id,
    },
  });

  const emp2 = await strapi.db.query('api::member.member').create({
    data: {
      name: 'Mona',
      email: 'mona@acme.test',
      roleType: 'employee',
      token: 'emp2-demo',
      company: company.id,
      manager: leader.id,
    },
  });

  const today = new Date();
  const at = (h, m = 0) => {
    const d = new Date(today);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };

  const logs = [
    { title: 'Fix login page bug', description: 'Investigated and patched the redirect.', startTime: at(9), endTime: at(11), member: emp1.id },
    { title: 'Code review', description: 'Reviewed 3 pull requests.', startTime: at(11, 30), endTime: at(12, 30), member: emp1.id },
    { title: 'Design new dashboard', description: 'Sketched layout in Figma.', startTime: at(10), endTime: at(13), member: emp2.id },
  ];
  for (const log of logs) {
    await strapi.db.query('api::work-log.work-log').create({ data: log });
  }

  strapi.log.info('[seed] Demo company, members and work logs created.');
}

module.exports = {
  register(/*{ strapi }*/) {},

  async bootstrap({ strapi }) {
    await seedDemoData(strapi);
  },
};
