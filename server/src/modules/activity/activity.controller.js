import * as activityService from './activity.service.js';

export async function getActivities(req, res) {
  const activities = await activityService.listGroupActivities(req.params.groupId);
  res.json({ activities });
}
