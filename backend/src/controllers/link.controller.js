import { z } from "zod";
import * as service from "../services/link.service.js";

const uuid = z.uuid();

export async function remove(req, res) {
  await service.remove(uuid.parse(req.params.id), res.locals.user.id);
  res.sendStatus(204);
}

