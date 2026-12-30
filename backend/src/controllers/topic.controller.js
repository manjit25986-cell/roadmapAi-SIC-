import { z } from "zod";
import * as service from "../services/topic.service.js";
import { createResource, progress, updateTopic } from "../validators/schemas.js";

const uuid = z.uuid();

export async function update(req, res) {
  res.json(await service.update(uuid.parse(req.params.id), res.locals.user.id, updateTopic.parse(req.body)));
}

export async function remove(req, res) {
  await service.remove(uuid.parse(req.params.id), res.locals.user.id);
  res.sendStatus(204);
}

export async function setProgress(req, res) {
  res.json(await service.setProgress(uuid.parse(req.params.id), res.locals.user.id, progress.parse(req.body)));
}

export async function addResource(req, res) {
  res.status(201).json(await service.addResource(uuid.parse(req.params.id), res.locals.user.id, createResource.parse(req.body)));
}

