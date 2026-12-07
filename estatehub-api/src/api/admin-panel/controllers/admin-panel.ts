import type { Core } from '@strapi/strapi';

const USER = 'plugin::users-permissions.user';
const ROLE = 'plugin::users-permissions.role';
const AGENT = 'api::agent.agent';
const PROPERTY = 'api::property.property';
const APP = 'api::agent-application.agent-application';
const PHONE = /^[0-9+\-\s]{10,15}$/;

// Second lock: even if a permission is ticked by mistake, only admins get through
const isAdmin = (ctx: any) => ctx.state.user?.role?.type === 'admin';

const paging = (ctx: any, defaultSize = 10) => {
  const page = Math.max(1, parseInt(ctx.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(ctx.query.pageSize, 10) || defaultSize));
  return { page, pageSize, offset: (page - 1) * pageSize };
};

const meta = (page: number, pageSize: number, total: number) => ({
  pagination: { page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)), total },
});

export default ({ strapi }: { strapi: Core.Strapi }) => {
  const count = (uid: string, where: any = {}) => strapi.db.query(uid as any).count({ where });

  return {
    // GET /api/admin-panel/stats
    async stats(ctx: any) {
      if (!isAdmin(ctx)) return ctx.forbidden('Admins only');

      const [customers, agents, admins, properties, pendingApplications, newInquiries, pendingAppointments] =
        await Promise.all([
          count(USER, { role: { type: 'customer' } }),
          count(USER, { role: { type: 'agent' } }),
          count(USER, { role: { type: 'admin' } }),
          count(PROPERTY),
          count(APP, { applicationStatus: 'pending' }),
          count('api::inquiry.inquiry', { inquiryStatus: 'new' }),
          count('api::appointment.appointment', { appointmentStatus: 'pending' }),
        ]);

      return {
        data: { customers, agents, admins, properties, pendingApplications, newInquiries, pendingAppointments },
      };
    },

    // GET /api/admin-panel/users?page=&pageSize=&q=&role=
    async users(ctx: any) {
      if (!isAdmin(ctx)) return ctx.forbidden('Admins only');

      const { page, pageSize, offset } = paging(ctx);
      const q = String(ctx.query.q ?? '').trim().slice(0, 100);
      const role = String(ctx.query.role ?? '').trim();

      const where: any = {};
      if (q) where.$or = [{ username: { $containsi: q } }, { email: { $containsi: q } }];
      if (role) where.role = { type: role };

      const [rows, total] = await Promise.all([
        strapi.db.query(USER).findMany({
          where,
          populate: { role: true, agent: true },
          orderBy: { createdAt: 'desc' },
          offset,
          limit: pageSize,
        }),
        count(USER, where),
      ]);

      const data = await Promise.all(
        rows.map(async (u: any) => ({
          id: u.id,
          documentId: u.documentId,
          username: u.username,
          email: u.email,
          phone: u.phone,
          blocked: u.blocked,
          createdAt: u.createdAt,
          role: u.role ? { name: u.role.name, type: u.role.type } : null,
          agent: u.agent ? { documentId: u.agent.documentId, fullName: u.agent.fullName } : null,
          propertyCount: u.agent ? await count(PROPERTY, { agent: { id: u.agent.id } }) : 0,
        }))
      );

      return { data, meta: meta(page, pageSize, total) };
    },

    // PUT /api/admin-panel/users/:id/role   body: { data: { role, fullName?, phone? } }
    async setRole(ctx: any) {
      if (!isAdmin(ctx)) return ctx.forbidden('Admins only');

      const me = ctx.state.user;
      const body = ctx.request.body?.data;
      const wanted = body?.role;

      if (!['customer', 'agent'].includes(wanted)) {
        return ctx.badRequest('Role must be "customer" or "agent"');
      }

      const target: any = await strapi.db.query(USER).findOne({
        where: { documentId: ctx.params.id },
        populate: { role: true, agent: true },
      });
      if (!target) return ctx.notFound('User not found');
      if (target.id === me.id) return ctx.badRequest('You cannot change your own role');
      if (target.role?.type === 'admin') return ctx.forbidden('You cannot change another admin');
      if (target.role?.type === wanted) return ctx.badRequest(`This user is already a ${wanted}`);

      const newRole: any = await strapi.db.query(ROLE).findOne({ where: { type: wanted } });
      if (!newRole) return ctx.badRequest(`No "${wanted}" role exists`);

      if (wanted === 'agent' && !target.agent) {
        const fullName = String(body.fullName ?? '').trim();
        const phone = String(body.phone ?? '').trim();
        if (fullName.length < 3) {
          return ctx.badRequest('A full name (3+ characters) is needed to create the agent profile');
        }
        if (!PHONE.test(phone)) {
          return ctx.badRequest('A valid phone number is needed to create the agent profile');
        }
        await strapi.documents(AGENT).create({
          data: { fullName, phone, user: { connect: [target.documentId] } } as any,
        });
      }

      if (wanted === 'customer' && target.agent) {
        const owned = await count(PROPERTY, { agent: { id: target.agent.id } });
        if (owned > 0) {
          return ctx.conflict(`This agent still owns ${owned} propert${owned === 1 ? 'y' : 'ies'}. Delete them first.`);
        }
      }

      await strapi.db.query(USER).update({ where: { id: target.id }, data: { role: newRole.id } });

      strapi.log.info(`[admin-panel] ${me.username} changed ${target.username} to ${wanted}`);
      return { data: { documentId: target.documentId, role: { name: newRole.name, type: newRole.type } } };
    },

    // GET /api/admin-panel/agents?page=&q=
    async agents(ctx: any) {
      if (!isAdmin(ctx)) return ctx.forbidden('Admins only');

      const { page, pageSize, offset } = paging(ctx);
      const q = String(ctx.query.q ?? '').trim().slice(0, 100);
      const where: any = q ? { fullName: { $containsi: q } } : {};

      const [rows, total] = await Promise.all([
        strapi.db.query(AGENT).findMany({
          where,
          populate: { user: { populate: { role: true } } },
          orderBy: { fullName: 'asc' },
          offset,
          limit: pageSize,
        }),
        count(AGENT, where),
      ]);

      const data = await Promise.all(
        rows.map(async (a: any) => ({
          documentId: a.documentId,
          fullName: a.fullName,
          phone: a.phone,
          experienceYears: a.experienceYears,
          propertyCount: await count(PROPERTY, { agent: { id: a.id } }),
          user: a.user
            ? {
                username: a.user.username,
                email: a.user.email,
                role: a.user.role ? { name: a.user.role.name, type: a.user.role.type } : null,
              }
            : null,
        }))
      );

      return { data, meta: meta(page, pageSize, total) };
    },

    // GET /api/admin-panel/agents/:id/properties   (:id = the agent's documentId)
    async agentProperties(ctx: any) {
      if (!isAdmin(ctx)) return ctx.forbidden('Admins only');

      const items = await strapi.db.query(PROPERTY).findMany({
        where: { agent: { documentId: ctx.params.id } },
        populate: { images: true, category: true, location: { populate: { city: true } } },
        orderBy: { createdAt: 'desc' },
        limit: 100,
      });

      return { data: items };
    },

    // GET /api/admin-panel/applications?status=pending
    async applications(ctx: any) {
      if (!isAdmin(ctx)) return ctx.forbidden('Admins only');

      const status = String(ctx.query.status ?? '').trim();
      const where: any = ['pending', 'approved', 'rejected'].includes(status)
        ? { applicationStatus: status }
        : {};

      const rows = await strapi.db.query(APP).findMany({
        where,
        populate: { applicant: true },
        orderBy: { createdAt: 'desc' },
        limit: 50,
      });

      return {
        data: rows.map((r: any) => ({
          documentId: r.documentId,
          fullName: r.fullName,
          phone: r.phone,
          licenseNumber: r.licenseNumber,
          experienceYears: r.experienceYears,
          bio: r.bio,
          applicationStatus: r.applicationStatus,
          adminNote: r.adminNote,
          createdAt: r.createdAt,
          applicant: r.applicant ? { username: r.applicant.username, email: r.applicant.email } : null,
        })),
      };
    },

    // PUT /api/admin-panel/applications/:id   body: { data: { status, adminNote? } }
    async decideApplication(ctx: any) {
      if (!isAdmin(ctx)) return ctx.forbidden('Admins only');

      const body = ctx.request.body?.data;
      const status = body?.status;
      const note = String(body?.adminNote ?? '').trim().slice(0, 500);

      if (!['approved', 'rejected'].includes(status)) {
        return ctx.badRequest('Status must be "approved" or "rejected"');
      }
      if (status === 'rejected' && !note) {
        return ctx.badRequest('Please give a reason for rejecting');
      }

      const app: any = await strapi.db.query(APP).findOne({ where: { documentId: ctx.params.id } });
      if (!app) return ctx.notFound('Application not found');
      if (app.applicationStatus !== 'pending') {
        return ctx.conflict('This application was already processed');
      }

      // The lifecycle in agent-application creates the agent profile and switches the role
      await strapi.documents(APP).update({
        documentId: ctx.params.id,
        data: { applicationStatus: status, adminNote: note } as any,
      });

      return { data: { documentId: ctx.params.id, applicationStatus: status } };
    },
  };
};