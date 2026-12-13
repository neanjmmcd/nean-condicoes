/* Registro das condições no menu do token, aplicar/remover, contador de turnos e aviso no chat */

import { ID, PREFIXO, t, esc, paraHTML, statusId, normalizar, nomeComDuracao, ligado } from "./util.js";
import { sistema, changesDa, regrasDa, textoEfeito } from "./sistemas.js";

let originais = null;   // condições do sistema, guardadas na primeira vez

export const usaItens = () => !!sistema().usaItens;   // PF2e

export function condicoes() {
  const lista = game.settings.get(ID, "condicoes");
  return (Array.isArray(lista) ? lista : []).map(normalizar);
}

export async function salvarCondicoes(lista) {
  await game.settings.set(ID, "condicoes", lista.map(normalizar));
}

export function porId(id) {
  return condicoes().find(c => c.id === id) ?? null;
}

export function porStatus(sid) {
  return sid?.startsWith(PREFIXO) ? porId(sid.slice(PREFIXO.length)) : null;
}

/** Condição a que um efeito (ActiveEffect ou item de efeito do PF2e) pertence */
export function condDoDoc(doc) {
  const id = doc?.getFlag?.(ID, "condicao");
  if (id) return porId(id);
  for (const s of doc?.statuses ?? []) {
    const c = porStatus(s);
    if (c) return c;
  }
  return null;
}

/** Monta CONFIG.statusEffects: as nossas primeiro, depois as do sistema (ou só "Morto") */
export function registrar() {
  const atual = CONFIG.statusEffects;
  const ehLista = Array.isArray(atual);
  const valores = ehLista ? atual : Object.values(atual ?? {});
  if (!originais) originais = valores.filter(s => !String(s?.id ?? "").startsWith(PREFIXO));

  const morto = CONFIG.specialStatusEffects?.DEFEATED ?? "dead";
  const noMenu = ligado("menuToken");
  const base = noMenu && game.settings.get(ID, "modo") === "minhas" ? originais.filter(s => s.id === morto) : originais;
  const nossas = !noMenu ? [] : condicoes().map((c, i) => ({
    id: statusId(c),
    name: c.nome,
    img: c.img,
    description: paraHTML(c.descricao),
    order: -10000 + i,
    tint: "#ffffff",
    system: { changes: usaItens() ? [] : changesDa(c) },
    flags: { [ID]: { condicao: c.id } }
  }));
  const lista = [...nossas, ...base];
  CONFIG.statusEffects = ehLista ? lista : Object.fromEntries(lista.map(s => [s.id, s]));
  if (canvas?.ready && canvas.tokens?.hud?.rendered) canvas.tokens.hud.render();
}

/* ---------------- Aplicar e remover ---------------- */

function itemDe(actor, cond) {
  return actor?.items.find(i => i.getFlag(ID, "condicao") === cond.id) ?? null;
}

export function estaAtiva(actor, cond) {
  if (!actor) return false;
  if (usaItens()) return !!itemDe(actor, cond);
  return actor.effects.some(e => e.statuses.has(statusId(cond)) || e.getFlag(ID, "condicao") === cond.id);
}

/** Liga (ativo true), desliga (false) ou alterna (undefined) a condição no ator */
export async function aplicar(actor, cond, ativo) {
  if (!actor || !cond) return;
  const ligada = estaAtiva(actor, cond);
  const ligar = ativo ?? !ligada;
  if (ligar === ligada) return;

  if (!usaItens()) return actor.toggleStatusEffect(statusId(cond), { active: ligar });

  if (!ligar) return itemDe(actor, cond)?.delete();
  const turnos = cond.duracao.tipo === "turnos" ? cond.duracao.turnos : null;
  return actor.createEmbeddedDocuments("Item", [{
    type: "effect",
    name: nomeComDuracao(cond),
    img: cond.img,
    system: {
      slug: statusId(cond),
      description: { value: paraHTML(cond.descricao) },
      rules: regrasDa(cond),
      tokenIcon: { show: true },
      level: { value: 1 },
      duration: { value: -1, unit: "unlimited", expiry: null, sustained: false },
      badge: turnos ? { type: "counter", value: turnos } : null
    },
    flags: { [ID]: { condicao: cond.id, restante: turnos } }
  }]);
}

/** Antes de criar o efeito pelo menu do token: nome com a duração e o contador */
export function prepararEfeito(effect) {
  const cond = condDoDoc(effect);
  if (!cond) return;
  const turnos = cond.duracao.tipo === "turnos" ? cond.duracao.turnos : null;
  effect.updateSource({
    name: nomeComDuracao(cond),
    img: cond.img,
    flags: { [ID]: { condicao: cond.id, restante: turnos } }
  });
}

/** Depois de editar: atualiza a condição onde ela já está aplicada (atores do mundo e tokens da cena) */
export async function sincronizar(cond) {
  if (!game.user.isGM || !cond || !ligado("sincronizar")) return;
  const atores = new Set(game.actors.contents);
  for (const tk of canvas?.scene?.tokens ?? []) if (!tk.actorLink && tk.actor) atores.add(tk.actor);
  for (const a of atores) {
    const docs = usaItens() ? a.items.contents : a.effects.contents;
    for (const doc of docs) {
      if (doc.getFlag(ID, "condicao") !== cond.id) continue;
      const nome = nomeComDuracao(cond, doc.getFlag(ID, "restante"));
      const upd = usaItens()
        ? { name: nome, img: cond.img, "system.rules": regrasDa(cond), "system.description.value": paraHTML(cond.descricao) }
        : { name: nome, img: cond.img, description: paraHTML(cond.descricao), "system.changes": changesDa(cond) };
      await doc.update(upd, { neanSilencio: true });
    }
  }
}

/* ---------------- Contador de turnos ---------------- */

function avancou(anterior, atual) {
  if (!anterior || anterior.round == null) return true;
  if (atual.round > anterior.round) return true;
  return atual.round === anterior.round && atual.turn > anterior.turn;
}

/** No começo do turno de uma criatura, desconta 1 das condições dela */
export async function aoMudarTurno(combat, anterior, atual) {
  if (!game.users.activeGM?.isSelf || !combat.started || !ligado("contarTurnos")) return;
  if (!avancou(anterior, atual)) return;
  const actor = combat.combatants.get(atual.combatantId)?.actor;
  if (!actor) return;
  const docs = usaItens() ? actor.items.contents : actor.effects.contents;
  for (const doc of docs) {
    const restante = doc.getFlag(ID, "restante");
    if (!(restante > 0)) continue;
    const cond = condDoDoc(doc) ?? normalizar({ nome: doc.name, duracao: { tipo: "turnos" } });
    const novo = restante - 1;
    if (novo <= 0) {
      await doc.delete({ neanFim: true });
      continue;
    }
    const upd = { name: nomeComDuracao(cond, novo), [`flags.${ID}.restante`]: novo };
    if (usaItens()) upd["system.badge.value"] = novo;
    await doc.update(upd);
  }
}

/* ---------------- Aviso no chat ---------------- */

function destinatarios(actor) {
  // todos | personagens (NPC só para o mestre) | mestre | nao
  const modo = game.settings.get(ID, "anunciar");
  if (modo === "nao") return null;
  const soMestre = modo === "mestre" || (modo === "personagens" && !actor?.hasPlayerOwner);
  return soMestre ? ChatMessage.getWhisperRecipients("GM").map(u => u.id) : [];
}

export async function anunciar(actor, cond, tipo) {
  if (!actor || !cond) return;
  const whisper = destinatarios(actor);
  if (whisper === null) return;
  const cor = cond.cor || "var(--color-warm-2, #c9593f)";
  let corpo;
  if (tipo === "inicio") {
    const efeitos = cond.efeitos.map(e => `<li>${esc(textoEfeito(e))}</li>`).join("");
    const dur = cond.duracao.tipo === "turnos" ? t("Chat.Turnos", { n: cond.duracao.turnos })
      : (cond.duracao.tipo === "texto" && cond.duracao.texto) ? esc(cond.duracao.texto) : t("Chat.AteRemover");
    corpo = `${efeitos ? `<ul class="nc-efeitos">${efeitos}</ul>` : ""}
      <div class="nc-duracao"><i class="fa-solid fa-hourglass-half"></i> ${dur}</div>
      ${cond.descricao ? `<div class="nc-descricao">${paraHTML(cond.descricao)}</div>` : ""}`;
  } else {
    corpo = `<div class="nc-fim">${tipo === "fim" ? t("Chat.Terminou") : t("Chat.Removida")}</div>`;
  }
  const content = `<div class="nean-condicoes-cartao" style="--nc-cor:${cor}">
    <header><img src="${esc(cond.img)}" alt=""><div><strong>${esc(cond.nome)}</strong><span>${esc(actor.name)}</span></div></header>
    ${corpo}</div>`;
  await ChatMessage.create({ content, speaker: ChatMessage.getSpeaker({ actor }), whisper });
}

/** Quem criou ou removeu o efeito manda a mensagem (uma só) */
export function aoCriar(doc, options, userId) {
  if (userId !== game.user.id || options?.neanSilencio) return;
  const cond = condDoDoc(doc);
  const actor = doc.actor ?? doc.parent;
  if (cond && actor instanceof Actor) anunciar(actor, cond, "inicio");
}

export function aoApagar(doc, options, userId) {
  if (userId !== game.user.id || options?.neanSilencio) return;
  const cond = condDoDoc(doc) ?? (doc.getFlag?.(ID, "condicao") ? normalizar({ nome: doc.name, img: doc.img }) : null);
  const actor = doc.actor ?? doc.parent;
  if (!cond || !(actor instanceof Actor)) return;
  if (options?.neanFim || game.settings.get(ID, "anunciarFim") === "todas") anunciar(actor, cond, options?.neanFim ? "fim" : "removida");
}
