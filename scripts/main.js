/* Condições de Nean — condições criadas pelo mestre, no menu de condições do token, em qualquer sistema */

import { ID, PREFIXO, t, ligado } from "./util.js";
import {
  registrar, condicoes, porStatus, estaAtiva, aplicar, usaItens,
  prepararEfeito, aoMudarTurno, aoCriar, aoApagar
} from "./aplicar.js";
import { EditorCondicoes } from "./editor.js";

const { ApplicationV2 } = foundry.applications.api;

/** Botão nas configurações: abre o editor */
class AbrirEditor extends ApplicationV2 {
  render() { EditorCondicoes.abrir(); return this; }
}

Hooks.once("init", () => {
  game.settings.registerMenu(ID, "editor", {
    name: "NEAN_CONDICOES.Config.editor.nome", label: "NEAN_CONDICOES.Config.editor.botao", hint: "NEAN_CONDICOES.Config.editor.dica",
    icon: "fa-solid fa-person-burst", type: AbrirEditor, restricted: true
  });

  game.settings.register(ID, "condicoes", {
    scope: "world", config: false, type: Array, default: [],
    onChange: () => { registrar(); redesenharTokens(); }
  });

  game.settings.register(ID, "modo", {
    name: "NEAN_CONDICOES.Config.modo.nome", hint: "NEAN_CONDICOES.Config.modo.dica",
    scope: "world", config: true, type: String, default: "junto",
    choices: { junto: "NEAN_CONDICOES.Config.modo.junto", minhas: "NEAN_CONDICOES.Config.modo.minhas" },
    onChange: () => registrar()
  });

  // Chaves liga/desliga: se algo conflitar com o sistema ou outro módulo, dá para desligar só aquela parte
  const chave = (nome, onChange, extra = {}) => game.settings.register(ID, nome, {
    name: `NEAN_CONDICOES.Config.${nome}.nome`, hint: `NEAN_CONDICOES.Config.${nome}.dica`,
    scope: "world", config: true, type: Boolean, default: true, onChange, ...extra
  });
  chave("menuToken", () => registrar());
  chave("efeitosFicha", () => registrar());
  chave("contarTurnos");
  chave("nomeDuracao");
  chave("sincronizar");
  chave("botaoControles", null, { requiresReload: true });

  game.settings.register(ID, "anunciar", {
    name: "NEAN_CONDICOES.Config.anunciar.nome", hint: "NEAN_CONDICOES.Config.anunciar.dica",
    scope: "world", config: true, type: String, default: "personagens",
    choices: {
      todos: "NEAN_CONDICOES.Config.anunciar.todos",
      personagens: "NEAN_CONDICOES.Config.anunciar.personagens",
      mestre: "NEAN_CONDICOES.Config.anunciar.mestre",
      nao: "NEAN_CONDICOES.Config.anunciar.nao"
    }
  });

  game.settings.register(ID, "anunciarFim", {
    name: "NEAN_CONDICOES.Config.anunciarFim.nome", hint: "NEAN_CONDICOES.Config.anunciarFim.dica",
    scope: "world", config: true, type: String, default: "turnos",
    choices: { turnos: "NEAN_CONDICOES.Config.anunciarFim.turnos", todas: "NEAN_CONDICOES.Config.anunciarFim.todas" }
  });

  game.settings.register(ID, "contador", {
    name: "NEAN_CONDICOES.Config.contador.nome", hint: "NEAN_CONDICOES.Config.contador.dica",
    scope: "client", config: true, type: Boolean, default: true,
    onChange: () => redesenharTokens()
  });

  game.keybindings.register(ID, "editor", {
    name: "NEAN_CONDICOES.Config.editor.nome",
    editable: [],
    restricted: true,
    onDown: () => { EditorCondicoes.abrir(); return true; }
  });
});

Hooks.once("ready", () => {
  registrar();
  const mod = game.modules.get(ID);
  if (mod) mod.api = {
    editor: () => EditorCondicoes.abrir(),
    condicoes,
    /** aplicar(actor, "nome ou id", true|false|undefined) */
    aplicar: (actor, chave, ativo) => {
      const c = condicoes().find(x => x.id === chave || x.nome === chave);
      if (!c) return ui.notifications.warn(t("Aviso.NaoAchou", { nome: chave }));
      return aplicar(actor, c, ativo);
    },
    estaAtiva: (actor, chave) => {
      const c = condicoes().find(x => x.id === chave || x.nome === chave);
      return c ? estaAtiva(actor, c) : false;
    }
  };
});

/* Botão na barra de controles (tokens), só o mestre */
Hooks.on("getSceneControlButtons", controls => {
  const tok = controls.tokens;
  if (!tok || !game.user.isGM || !ligado("botaoControles")) return;
  tok.tools[ID] = {
    name: ID,
    title: "NEAN_CONDICOES.Titulo",
    icon: "fa-solid fa-person-burst",
    order: Object.keys(tok.tools).length,
    button: true,
    visible: true,
    onChange: () => EditorCondicoes.abrir()
  };
});

/* Efeito criado pelo menu do token: nome com a duração e o contador */
Hooks.on("preCreateActiveEffect", effect => prepararEfeito(effect));

/* Aviso no chat */
Hooks.on("createActiveEffect", aoCriar);
Hooks.on("deleteActiveEffect", aoApagar);
Hooks.on("createItem", (item, o, u) => { if (item.getFlag(ID, "condicao")) aoCriar(item, o, u); });
Hooks.on("deleteItem", (item, o, u) => { if (item.getFlag(ID, "condicao")) aoApagar(item, o, u); });

/* Contador de turnos */
Hooks.on("combatTurnChange", aoMudarTurno);

/* ---------------- Menu de condições do token ---------------- */

Hooks.on("renderTokenHUD", (hud, html) => {
  const raiz = html instanceof HTMLElement ? html : html?.[0];
  if (!raiz) return;
  // Depois de todos os outros ganchos (o PF2e troca os botões no dele)
  queueMicrotask(() => ajustarHUD(hud, raiz));
});

function ajustarHUD(hud, raiz) {
  if (!ligado("menuToken")) return;
  const actor = hud.actor ?? hud.object?.actor;
  for (const el of raiz.querySelectorAll(`.effect-control[data-status-id^="${PREFIXO}"]`)) {
    const cond = porStatus(el.dataset.statusId);
    if (!cond) continue;

    let alvo = el;
    if (usaItens()) {
      // PF2e troca os botões e só aceita as condições dele: assumimos os nossos
      alvo = el.cloneNode(true);
      el.replaceWith(alvo);
      alvo.classList.toggle("active", estaAtiva(actor, cond));
      const clique = async ev => {
        ev.preventDefault(); ev.stopPropagation();
        await aplicar(actor, cond, ev.type === "contextmenu" ? false : undefined);
        hud.render();
      };
      alvo.addEventListener("click", clique);
      alvo.addEventListener("contextmenu", clique);
    }
    alvo.classList.add("nean-condicao");
    if (cond.cor) alvo.style.setProperty("--nc-cor", cond.cor);
    const dur = cond.duracao.tipo === "turnos" ? ` (${t("Chat.Turnos", { n: cond.duracao.turnos })})`
      : (cond.duracao.tipo === "texto" && cond.duracao.texto) ? ` (${cond.duracao.texto})` : "";
    const titulo = `${cond.nome}${dur}`;
    alvo.dataset.tooltipText = titulo;
    if (usaItens()) { alvo.ariaLabel = titulo; alvo.dataset.tooltip = titulo; }
  }
}

/* ---------------- Número de turnos sobre o ícone no token ---------------- */

function redesenharTokens() {
  if (!canvas?.ready) return;
  for (const tk of canvas.tokens.placeables) tk.renderFlags.set({ refreshEffects: true });
}

Hooks.on("refreshToken", token => {
  if (usaItens()) return;   // no PF2e o número aparece no painel de efeitos do sistema
  const fx = token.effects;
  if (!fx || !token.actor) return;
  const mostrar = game.settings.get(ID, "contador");
  const SHOW = CONST.ACTIVE_EFFECT_SHOW_ICON;
  const ativos = token.actor.appliedEffects.filter(e => (e.showIcon === SHOW.ALWAYS)
    || ((e.showIcon === SHOW.CONDITIONAL) && e.isTemporary));
  const sprites = fx.children.filter(c => c !== fx.bg);
  const confere = sprites.length === ativos.length;
  for (const sp of sprites) {
    const velho = sp.children?.find(c => c.name === "neanContador");
    const ef = confere ? ativos[sp.zIndex] : null;
    const n = ef?.getFlag(ID, "restante");
    if (!mostrar || !(n > 0) || sp === fx.overlay || !sp.texture) { velho?.destroy(); continue; }
    const escala = sp.scale.x || 1;
    const txt = velho ?? sp.addChild(new PIXI.Text("", {
      fontFamily: "Signika, sans-serif", fontWeight: "bold", fill: 0xffffff,
      stroke: 0x000000, strokeThickness: 4, fontSize: 14
    }));
    txt.name = "neanContador";
    txt.text = String(n);
    txt.resolution = 2;
    txt.anchor.set(1, 1);
    txt.scale.set((canvas.dimensions.uiScale ?? 1) * 0.75 / escala);
    txt.position.set(sp.texture.width, sp.texture.height);
  }
});

/* Atualiza o número quando o contador muda */
Hooks.on("updateActiveEffect", effect => {
  if (!effect.getFlag(ID, "condicao")) return;
  for (const tk of effect.actor?.getActiveTokens() ?? []) tk.renderFlags.set({ refreshEffects: true });
});

