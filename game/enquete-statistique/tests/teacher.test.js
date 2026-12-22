import { test } from "node:test";
import assert from "node:assert/strict";
import { execute } from "../engine/service.js";
import { play } from "../engine/game.js";
import { teacherAccess } from "../../commun/engine/teacher.js";

// Même modèle de révision que les deux stockages, sans réseau ni disque.
function memory(initial) {
  const rows = new Map();
  const store = {
    clean() {},
    get(code) {
      return rows.get(code);
    },
    save(code, state, revision, expires) {
      if (rows.get(code)?.revision !== revision) return false;
      rows.set(code, { state, expires, revision: (revision ?? 0) + 1 });
      return true;
    },
  };
  if (initial)
    store.save(initial.code, JSON.stringify(initial), undefined, null);
  return { store, send: (q) => execute(store, q) };
}
test("Reprise avec deux codes, sans place élève ni divulgation aux participants", async () => {
  const { send, store } = memory();
  const { code, token } = await send({ action: "create" });
  const first = { code, token };
  const { secret } = await send({ ...first, action: "teacherCode" });
  assert.match(secret, /^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){2}$/);
  assert(!store.get(code).state.includes(secret.replaceAll("-", "")));
  const resume = {
    action: "resumeTeacher",
    code,
    secret: secret.toLowerCase().replaceAll("-", " "),
  };
  const session = await send(resume);
  assert(session.teacher);
  assert.notEqual(token, session.token);
  const second = { code, token: session.token };
  const { token: pupil } = await send({ action: "join", code, name: "Test" });
  const student = { code, token: pupil };
  for (const action of ["teacherCode", "renewTeacherCode", "logoutTeacher"]) {
    await assert.rejects(send({ ...student, action }), /Accès expiré/);
    await assert.rejects(send({ action, code }), /Accès expiré/);
  }
  await send({ ...second, action: "start" });
  const id = (await send({ ...student, action: "state" })).me.id;
  await send({
    ...first,
    action: "score",
    id,
    score: 62,
    note: "Points validés",
  });
  const live = await send(resume);
  assert.equal(live.status, "live");
  assert.equal(live.players.length, 1);
  assert.equal(live.players[0].score, 62);
  assert.equal(live.players[0].id, id);
  const publicData = JSON.stringify(
    await send({ ...student, action: "state" }),
  );
  for (const key of [
    token,
    second.token,
    secret,
    "teachers",
    "accessKey",
    "secret",
  ])
    assert(!publicData.includes(key));
  await send({ ...second, action: "logoutTeacher" });
  await assert.rejects(send({ ...second, action: "state" }), /Accès expiré/);
  await send({ ...first, action: "renewTeacherCode" });
  await assert.rejects(
    send({ code, token: live.token, action: "state" }),
    /Accès expiré/,
  );
  await assert.rejects(send(resume), /incorrect/);
  const renewed = await send({ ...first, action: "teacherCode" });
  assert.notEqual(renewed.secret, secret);
  assert.equal((await send({ ...student, action: "state" })).me.score, 62);
  await send({ ...first, action: "close" });
  const expires = store.get(code).expires;
  const view = await send({ ...resume, ...renewed });
  assert.equal(view.status, "closed");
  assert.equal(view.players[0].score, 62);
  assert.equal(store.get(code).expires, expires);
  await assert.rejects(
    send({ code, token: view.token, action: "start" }),
    /terminée/,
  );
  store.get(code).expires = Date.now() - 1;
  await assert.rejects(send({ ...resume, ...renewed }), /expirée/);
});
test("Ancienne séance, seul le poste enseignant peut activer la reprise", async () => {
  const {
    state: s,
    response: { code, token },
  } = play(null, { action: "create" });
  s.admin = token;
  delete s.teachers;
  delete s.accessKey;
  const { send } = memory(s);
  const pupil = await send({ action: "join", name: "Test", code });
  await send({ action: "start", code, token });
  await assert.rejects(
    send({ action: "teacherCode", code, token: pupil.token }),
    /Accès expiré/,
  );
  await assert.rejects(
    send({ action: "resumeTeacher", code, secret: "" }),
    /incorrect/,
  );
  const { secret } = await send({ action: "teacherCode", code, token });
  const joined = await send({ action: "resumeTeacher", code, secret });
  assert.equal(joined.players[0].id, pupil.me.id);
  assert.equal(joined.status, "live");
  assert((await send({ action: "state", code, token })).teacher);
  const solo = await send({ action: "solo" });
  await assert.rejects(
    send({ action: "resumeTeacher", code: solo.code, secret }),
    /incorrect/,
  );
  await assert.rejects(
    send({ action: "teacherCode", code: solo.code, token: solo.token }),
    /Accès expiré/,
  );
});
test("Les essais sont limités par séance et la reprise redevient possible sans bloquer le cours", async () => {
  const { send, store } = memory();
  const { code, token } = await send({ action: "create" });
  const { secret } = await send({ code, token, action: "teacherCode" });
  const request = { code, secret, action: "resumeTeacher" };
  for (let j = 0; j < 5; j++)
    await assert.rejects(
      send({ ...request, secret: "code invalide" }),
      j === 4 ? /minute/ : /incorrect/,
    );
  await assert.rejects(send(request), /minute/);
  await send({ action: "start", code, token });
  const saved = JSON.parse(store.get(code).state);
  assert.equal(saved.status, "live");
  const again = await teacherAccess(saved, request, saved.unlockAt + 1);
  assert(again.issued);
});
test("Les reprises simultanées ne perdent pas les modifications de séance", async () => {
  const { send } = memory();
  const { code, token } = await send({ action: "create" });
  const { secret } = await send({ code, token, action: "teacherCode" });
  const [a, b] = await Promise.all([
    send({ code, secret, action: "resumeTeacher" }),
    send({ code, secret, action: "resumeTeacher" }),
    send({ code, token, action: "start" }),
  ]);
  assert.notEqual(a.token, b.token);
  for (const key of [token, a.token, b.token])
    assert.equal(
      (await send({ code, token: key, action: "state" })).status,
      "live",
    );
});
