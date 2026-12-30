import { z } from "zod";
import * as service from "../services/resource.service.js";
import { updateResource } from "../validators/schemas.js";

const uuid = z.uuid();

export async function update(req, res) {
  res.json(await service.update(uuid.parse(req.params.id), res.locals.user.id, updateResource.parse(req.body)));
}

export async function remove(req, res) {
  await service.remove(uuid.parse(req.params.id), res.locals.user.id);
  res.sendStatus(204);
}

