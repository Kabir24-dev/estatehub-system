import type { Core } from '@strapi/strapi';
import { removeUnusedFiles } from '../../../utils/files';

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const AVATAR_MAX = 2 * 1024 * 1024; // 2 MB

const pickUrl = (file: any): string | null =>
  file ? file.formats?.small?.url ?? file.url ?? null : null;

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  // GET /api/profile
  async me(ctx: any) {
    const user: any = await strapi.db
      .query('plugin::users-permissions.user')
      .findOne({
        where: { id: ctx.state.user.id },
        populate: { role: true, avatar: true, agent: { populate: ['photo'] } },
      });

    return {
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        role: user.role ? { name: user.role.name, type: user.role.type } : null,
        agent: user.agent
          ? { documentId: user.agent.documentId, fullName: user.agent.fullName }
          : null,
        avatarUrl: pickUrl(user.avatar) ?? pickUrl(user.agent?.photo),
      },
    };
  },

  // GET /api/profile/summary  (numbers for the navbar badges)
  async summary(ctx: any) {
    const user = ctx.state.user;
    const type = user?.role?.type;

    if (type === 'agent') {
      const agent: any = await strapi.db
        .query('api::agent.agent')
        .findOne({ where: { user: { id: user.id } } });
      if (!agent) return { data: { inquiries: 0, appointments: 0 } };

      const [inquiries, appointments] = await Promise.all([
        strapi.db.query('api::inquiry.inquiry').count({
          where: { inquiryStatus: 'new', property: { agent: { id: agent.id } } },
        }),
        strapi.db.query('api::appointment.appointment').count({
          where: { appointmentStatus: 'pending', agent: { id: agent.id } },
        }),
      ]);
      return { data: { inquiries, appointments } };
    }

    if (type === 'customer') {
      const appointments = await strapi.db.query('api::appointment.appointment').count({
        where: { appointmentStatus: 'confirmed', customer: { id: user.id } },
      });
      return { data: { inquiries: 0, appointments } };
    }

    return { data: { inquiries: 0, appointments: 0 } };
  },

  // POST /api/profile/avatar  (form-data field "avatar")
  async uploadAvatar(ctx: any) {
    const user = ctx.state.user;
    const sent = ctx.request.files?.avatar;
    const file = Array.isArray(sent) ? sent[0] : sent;

    if (!file) {
      return ctx.badRequest('Send the picture in a form-data field named "avatar"');
    }
    if (!AVATAR_TYPES.includes(file.mimetype)) {
      return ctx.badRequest('Only JPG, PNG or WEBP images are allowed');
    }
    if (file.size > AVATAR_MAX) {
      return ctx.badRequest('The image must be 2 MB or smaller');
    }

    const current: any = await strapi.db
      .query('plugin::users-permissions.user')
      .findOne({ where: { id: user.id }, populate: { avatar: true } });

    const [uploaded]: any[] = await strapi
      .plugin('upload')
      .service('upload')
      .upload({ data: {}, files: file });

    await strapi
      .documents('plugin::users-permissions.user')
      .update({ documentId: user.documentId, data: { avatar: uploaded.id } as any });

    if (current?.avatar) await removeUnusedFiles(strapi, [current.avatar]);

    return { data: { avatarUrl: pickUrl(uploaded) } };
  },

  // DELETE /api/profile/avatar
  async removeAvatar(ctx: any) {
    const user = ctx.state.user;

    const current: any = await strapi.db
      .query('plugin::users-permissions.user')
      .findOne({ where: { id: user.id }, populate: { avatar: true } });

    if (!current?.avatar) return { data: { avatarUrl: null } };

    await strapi
      .documents('plugin::users-permissions.user')
      .update({ documentId: user.documentId, data: { avatar: null } as any });

    await removeUnusedFiles(strapi, [current.avatar]);
    return { data: { avatarUrl: null } };
  },

  // PUT /api/profile  (only phone and username can be changed)
  async update(ctx: any) {
    const user = ctx.state.user;
    const data = ctx.request.body?.data;

    if (!data || typeof data !== 'object') {
      return ctx.badRequest('"data" object is required');
    }

    const updates: Record<string, string> = {};

    if (data.phone !== undefined) {
      const phone = String(data.phone).trim();
      if (phone !== '' && !/^[0-9+\-\s]{10,15}$/.test(phone)) {
        return ctx.badRequest('Invalid phone number');
      }
      if (phone !== '' && (phone.replace(/\D/g, '').length < 10 || phone.replace(/\D/g, '').length > 15)) {
        return ctx.badRequest('Invalid phone number');
      }
      updates.phone = phone;
    }

    if (data.username !== undefined) {
      const username = String(data.username).trim();
      if (username.length < 3) {
        return ctx.badRequest('Username must be at least 3 characters');
      }
      const taken = await strapi.db
        .query('plugin::users-permissions.user')
        .findOne({ where: { username, id: { $ne: user.id } } });
      if (taken) {
        return ctx.badRequest('Username is already taken');
      }
      updates.username = username;
    }

    if (Object.keys(updates).length === 0) {
      return ctx.badRequest('Nothing to update');
    }

    const updated: any = await strapi.db
      .query('plugin::users-permissions.user')
      .update({ where: { id: user.id }, data: updates });

    return {
      data: {
        id: updated.id,
        username: updated.username,
        email: updated.email,
        phone: updated.phone,
      },
    };
  },
});