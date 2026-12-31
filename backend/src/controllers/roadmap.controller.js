import { z } from "zod";
import * as service from "../services/roadmap.service.js";
import { createLink, createTopic, listQuery, reschedule, updateRoadmap } from "../validators/schemas.js";

const uuid = z.uuid();

export async function listPublic(req, res) {
  res.json(await service.listPublic(listQuery.parse(req.query)));
}

export async function getBySlug(req, res) {
  res.json(await service.getBySlug(req.params.slug, res.locals.user?.id));
}

export async function update(req, res) {
  res.json(await service.update(uuid.parse(req.params.id), res.locals.user.id, updateRoadmap.parse(req.body)));
}

export async function remove(req, res) {
  await service.remove(uuid.parse(req.params.id), res.locals.user.id);
  res.sendStatus(204);
}

export async function addTopic(req, res) {
  res.status(201).json(await service.addTopic(uuid.parse(req.params.id), res.locals.user.id, createTopic.parse(req.body)));
}

export async function addLink(req, res) {
  res.status(201).json(await service.addLink(uuid.parse(req.params.id), res.locals.user.id, createLink.parse(req.body)));
}

export async function getProgress(req, res) {
  res.json(await service.getProgress(uuid.parse(req.params.id), res.locals.user.id));
}

export async function save(req, res) {
  res.json(await service.save(uuid.parse(req.params.id), res.locals.user.id));
}

export async function unsave(req, res) {
  await service.unsave(uuid.parse(req.params.id), res.locals.user.id);
  res.sendStatus(204);
}


export async function copy(req, res) {
  res.status(201).json(await service.copy(uuid.parse(req.params.id), res.locals.user.id));
}

export async function updateSchedule(req, res) {
  res.json(await service.reschedule(uuid.parse(req.params.id), res.locals.user.id, reschedule.parse(req.body)));
}
