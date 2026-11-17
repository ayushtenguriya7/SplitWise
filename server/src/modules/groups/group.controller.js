import * as groupService from './group.service.js';

export async function createGroup(req, res) {
  const group = await groupService.createGroup(req.user.id, req.body);
  res.status(201).json({ group });
}

export async function listMyGroups(req, res) {
  const groups = await groupService.listMyGroups(req.user.id);
  res.json({ groups });
}

export async function getGroupDetails(req, res) {
  const group = await groupService.getGroupDetails(req.params.groupId);
  res.json({ group });
}

export async function addMember(req, res) {
  const invite = await groupService.addMember(req.params.groupId, req.user.id, req.body);
  res.status(201).json({ member: invite });
}

export async function listMyInvites(req, res) {
  const invites = await groupService.listMyInvites(req.user.id);
  res.json({ invites });
}

export async function acceptInvite(req, res) {
  const group = await groupService.acceptInvite(req.params.groupId, req.user.id);
  res.json({ group });
}

export async function declineInvite(req, res) {
  const result = await groupService.declineInvite(req.params.groupId, req.user.id);
  res.json(result);
}
