/* Ajustes por sistema: o que pode receber bônus, onde há vantagem/desvantagem e como isso vira efeito.
 * Cada alvo tem: id, rotulo, vantagem (se aceita vantagem/desvantagem) e unidade (opcional, só texto).
 * Qualquer sistema ainda pode usar "Campo da ficha" (caminho livre, só soma). */

import { t, ligado } from "./util.js";

const loc = v => game.i18n.localize(typeof v === "string" ? v : (v?.label ?? v?.name ?? ""));
const sinal = n => (n >= 0 ? `+${n}` : `${n}`);
const add = (key, value) => ({ key, type: "add", value });
const ordenar = itens => itens.sort((a, b) => a.rotulo.localeCompare(b.rotulo, game.i18n.lang));

/* ---------------- D&D 5e ---------------- */
const dnd5e = {
  nome: "D&D 5e",
  alvos() {
    const C = CONFIG.DND5E;
    const hab = Object.entries(C.abilities ?? {});
    const per = Object.entries(C.skills ?? {});
    return [
      { grupo: t("Grupo.Geral"), itens: [
        { id: "ataque", rotulo: t("Alvo.Ataque"), vantagem: false },
        { id: "dano", rotulo: t("Alvo.Dano"), vantagem: false },
        { id: "ca", rotulo: t("Alvo.CA"), vantagem: false },
        { id: "iniciativa", rotulo: t("Alvo.Iniciativa"), vantagem: true },
        { id: "todos-testes", rotulo: t("Alvo.TodosTestes"), vantagem: true },
        { id: "todas-resistencias", rotulo: t("Alvo.TodasResistencias"), vantagem: true },
        { id: "todas-pericias", rotulo: t("Alvo.TodasPericias"), vantagem: true },
        { id: "deslocamento", rotulo: t("Alvo.Deslocamento"), vantagem: false }
      ] },
      { grupo: t("Grupo.ValorAtributo"), itens: hab.map(([k, v]) => ({ id: `atributo.${k}`, rotulo: loc(v), vantagem: false })) },
      { grupo: t("Grupo.TesteAtributo"), itens: hab.map(([k, v]) => ({ id: `teste.${k}`, rotulo: loc(v), vantagem: true })) },
      { grupo: t("Grupo.Resistencia"), itens: hab.map(([k, v]) => ({ id: `resistencia.${k}`, rotulo: loc(v), vantagem: true })) },
      { grupo: t("Grupo.Pericias"), itens: ordenar(per.map(([k, v]) => ({ id: `pericia.${k}`, rotulo: loc(v), vantagem: true }))) }
    ];
  },
  changes({ alvo, modo, valor }) {
    const C = CONFIG.DND5E;
    const [tipo, k] = alvo.split(".");
    const m = modo === "vantagem" ? 1 : -1;
    const hab = Object.keys(C.abilities ?? {});
    const ataques = ["mwak", "rwak", "msak", "rsak"];
    if (modo === "bonus") {
      const v = sinal(valor);
      switch (tipo) {
        case "atributo": return [add(`system.abilities.${k}.value`, valor)];
        case "teste": return [add(`system.abilities.${k}.bonuses.check`, v)];
        case "resistencia": return [add(`system.abilities.${k}.bonuses.save`, v)];
        case "pericia": return [add(`system.skills.${k}.bonuses.check`, v)];
        case "todos-testes": return [add("system.bonuses.abilities.check", v)];
        case "todas-resistencias": return [add("system.bonuses.abilities.save", v)];
        case "todas-pericias": return [add("system.bonuses.abilities.skill", v)];
        case "ataque": return ataques.map(a => add(`system.bonuses.${a}.attack`, v));
        case "dano": return ataques.map(a => add(`system.bonuses.${a}.damage`, v));
        case "ca": return [add("system.attributes.ac.bonus", v)];
        case "iniciativa": return [add("system.attributes.init.bonus", v)];
        case "deslocamento": return [add("system.attributes.movement.walk", valor)];
      }
      return [];
    }
    switch (tipo) {
      case "teste": return [add(`system.abilities.${k}.check.roll.mode`, m)];
      case "resistencia": return [add(`system.abilities.${k}.save.roll.mode`, m)];
      case "pericia": return [add(`system.skills.${k}.roll.mode`, m)];
      case "todos-testes": return hab.map(h => add(`system.abilities.${h}.check.roll.mode`, m));
      case "todas-resistencias": return hab.map(h => add(`system.abilities.${h}.save.roll.mode`, m));
      case "todas-pericias": return Object.keys(C.skills ?? {}).map(s => add(`system.skills.${s}.roll.mode`, m));
      case "iniciativa": return [add("system.attributes.init.roll.mode", m)];
    }
    return [];
  }
};

/* ---------------- Pathfinder 2e (vira Efeito do próprio PF2e) ---------------- */
const pf2e = {
  nome: "Pathfinder 2e",
  usaItens: true,
  alvos() {
    const C = CONFIG.PF2E;
    const hab = Object.entries(C.abilities ?? {});
    const res = Object.entries(C.saves ?? {});
    const per = Object.entries(C.skills ?? {});
    return [
      { grupo: t("Grupo.Geral"), itens: [
        { id: "ataque", rotulo: t("Alvo.Ataque"), vantagem: true },
        { id: "dano", rotulo: t("Alvo.Dano"), vantagem: false },
        { id: "ca", rotulo: t("Alvo.CA"), vantagem: false },
        { id: "percepcao", rotulo: t("Alvo.Percepcao"), vantagem: true },
        { id: "iniciativa", rotulo: t("Alvo.Iniciativa"), vantagem: true },
        { id: "todas-resistencias", rotulo: t("Alvo.TodasResistencias"), vantagem: true },
        { id: "todas-pericias", rotulo: t("Alvo.TodasPericias"), vantagem: true },
        { id: "cd-magia", rotulo: t("Alvo.CDMagia"), vantagem: false },
        { id: "deslocamento", rotulo: t("Alvo.Deslocamento"), vantagem: false }
      ] },
      { grupo: t("Grupo.TesteAtributo"), itens: hab.map(([k, v]) => ({ id: `atributo.${k}`, rotulo: loc(v), vantagem: true })) },
      { grupo: t("Grupo.Resistencia"), itens: res.map(([k, v]) => ({ id: `resistencia.${k}`, rotulo: loc(v), vantagem: true })) },
      { grupo: t("Grupo.Pericias"), itens: ordenar(per.map(([k, v]) => ({ id: `pericia.${k}`, rotulo: loc(v), vantagem: true }))) }
    ];
  },
  seletor(alvo) {
    const [tipo, k] = alvo.split(".");
    switch (tipo) {
      case "atributo": return `${k}-based`;
      case "resistencia": case "pericia": return k;
      case "ataque": return "attack-roll";
      case "dano": return "damage";
      case "ca": return "ac";
      case "percepcao": return "perception";
      case "iniciativa": return "initiative";
      case "todas-resistencias": return "saving-throw";
      case "todas-pericias": return "skill-check";
      case "cd-magia": return "spell-dc";
      case "deslocamento": return "land-speed";
    }
    return null;
  },
  regras({ alvo, modo, valor }, cond) {
    const selector = this.seletor(alvo);
    if (!selector) return [];
    if (modo === "bonus") {
      if (alvo === "deslocamento") return [{ key: "FlatModifier", selector, value: valor, type: "untyped", label: cond.nome }];
      return [{ key: "FlatModifier", selector, value: valor, type: cond.tipoPf2e || "untyped", label: cond.nome }];
    }
    return [{ key: "RollTwice", selector: [selector], keep: modo === "vantagem" ? "higher" : "lower" }];
  }
};

/* ---------------- A Nova Ordem ---------------- */
const aNovaOrdem = {
  nome: "A Nova Ordem",
  alvos() {
    const C = CONFIG.AONOVAORDEM ?? {};
    const cap = s => s.charAt(0) + s.slice(1).toLowerCase();
    return [
      { grupo: t("Grupo.Geral"), itens: [
        { id: "rd", rotulo: "RD", vantagem: false },
        { id: "deslocamento", rotulo: t("Alvo.Deslocamento"), vantagem: false, unidade: "m" }
      ] },
      { grupo: t("Grupo.ValorAtributo"), itens: Object.entries(C.atributos ?? {}).map(([k, v]) => ({ id: `atributo.${k}`, rotulo: cap(v.label ?? k), vantagem: false })) },
      { grupo: t("Grupo.PericiasPct"), itens: ordenar(Object.entries(C.pericias ?? {}).map(([k, v]) => ({ id: `pericia.${k}`, rotulo: v.label ?? k, vantagem: false, unidade: "%" }))) },
      { grupo: t("Grupo.Penalidades"), itens: Object.entries(C.penalidades ?? {}).map(([k, v]) => ({ id: `penalidade.${k}`, rotulo: v.label ?? k, vantagem: false, unidade: "%" })) }
    ];
  },
  changes({ alvo, modo, valor }) {
    if (modo !== "bonus") return [];
    const [tipo, k] = alvo.split(".");
    switch (tipo) {
      case "atributo": return [add(`system.atributos.${k}`, valor)];
      case "pericia": return [add(`system.pericias.${k}.bonus`, valor)];
      case "penalidade": return [add(`system.penalidades.${k}`, valor)];
      case "rd": return [add("system.ajustes.rd", valor)];
      case "deslocamento": return [add("system.ajustes.deslocamento", valor)];
    }
    return [];
  }
};

/* ---------------- Qualquer outro sistema ---------------- */
const generico = { nome: null, alvos: () => [], changes: () => [] };

const SISTEMAS = { dnd5e, pf2e, "a-nova-ordem": aNovaOrdem };

export function sistema() {
  return SISTEMAS[game.system.id] ?? generico;
}

/** Lista de alvos do sistema atual + "Campo da ficha" (todos os sistemas) */
export function alvosDoSistema() {
  const grupos = sistema().alvos();
  grupos.push({ grupo: t("Grupo.Outros"), itens: [{ id: "campo", rotulo: t("Alvo.Campo"), vantagem: false }] });
  return grupos;
}

export function acharAlvo(id) {
  for (const g of alvosDoSistema()) {
    const a = g.itens.find(i => i.id === id);
    if (a) return a;
  }
  return null;
}

/** Mudanças de ActiveEffect (sistemas que usam os efeitos do Foundry) */
export function changesDa(cond) {
  if (!ligado("efeitosFicha")) return [];
  const s = sistema();
  const out = [];
  for (const e of cond.efeitos ?? []) {
    const valor = Number(e.valor) || 0;
    if (e.alvo === "campo") {
      if (e.campo && e.modo === "bonus") out.push(add(e.campo.trim(), valor));
      continue;
    }
    const a = acharAlvo(e.alvo);
    if (!a || (e.modo !== "bonus" && !a.vantagem)) continue;
    out.push(...(s.changes?.({ ...e, valor }) ?? []));
  }
  return out;
}

/** Regras do PF2e */
export function regrasDa(cond) {
  if (!ligado("efeitosFicha")) return [];
  const out = [];
  for (const e of cond.efeitos ?? []) {
    const valor = Number(e.valor) || 0;
    if (e.alvo === "campo") {
      if (e.campo && e.modo === "bonus") out.push({ key: "ActiveEffectLike", mode: "add", path: e.campo.trim(), value: valor });
      continue;
    }
    const a = acharAlvo(e.alvo);
    if (!a || (e.modo !== "bonus" && !a.vantagem)) continue;
    out.push(...pf2e.regras({ ...e, valor }, cond));
  }
  return out;
}

/** Texto curto de um efeito, para a lista e para o chat ("+2 Atletismo", "Vantagem em Furtividade") */
export function textoEfeito(e) {
  const a = e.alvo === "campo" ? { rotulo: e.campo || "?" } : acharAlvo(e.alvo);
  const nome = a?.rotulo ?? `${e.alvo} (${t("Editor.NaoExiste")})`;
  if (e.modo === "vantagem") return t("Efeito.Vantagem", { alvo: nome });
  if (e.modo === "desvantagem") return t("Efeito.Desvantagem", { alvo: nome });
  return `${sinal(Number(e.valor) || 0)}${a?.unidade ?? ""} ${nome}`;
}
