import * as service from "../services/me.service.js";

export async function listMine(_req, res) {
  res.json(await service.listMine(res.locals.user.id));
}

export async function listSaved(_req, res) {
  res.json(await service.listSaved(res.locals.user.id));
}

