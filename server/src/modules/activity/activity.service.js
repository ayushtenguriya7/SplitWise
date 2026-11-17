import { Activity } from './activity.model.js';

// Record an event in the group's audit trail.
// Accepts an optional Mongoose session so it can participate in ACID transactions.
export async function logActivity({ groupId, actorId, type, message, details = {} }, session = null) {
  const payload = {
    group: groupId,
    actor: actorId,
    type,
    message,
    details,
  };

  if (session) {
    await Activity.create([payload], { session });
    return;
  }

  await Activity.create(payload);
}

export async function listGroupActivities(groupId, limit = 50) {
  const rows = await Activity.find({ group: groupId })
    .populate('actor', 'name email')
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return rows.map((row) => ({
    id: row._id.toString(),
    type: row.type,
    message: row.message,
    details: row.details ?? {},
    actor: row.actor
      ? {
          id: row.actor._id.toString(),
          name: row.actor.name,
          email: row.actor.email,
        }
      : null,
    createdAt: row.createdAt,
  }));
}
