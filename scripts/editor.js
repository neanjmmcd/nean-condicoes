/* Janela do mestre: criar, editar, ordenar, importar e exportar condições */

import { ID, t, esc, novaCondicao, normalizar } from "./util.js";
import { condicoes, salvarCondicoes, aplicar, usaItens, sincronizar } from "./aplicar.js";
import { alvosDoSistema, acharAlvo, textoEfeito, sistema } from "./sistemas.js";
import { exemplosDoSistema } from "./exemplos.js";

const { ApplicationV2 } = foundry.applications.api;
const FP = () => foundry.applications.apps.FilePicker.implementation;

export class EditorCondicoes extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "nean-condicoes-editor",
    classes: [ID, "nean-condicoes-editor"],
    window: { title: "NEAN_CONDICOES.Titulo", icon: "fa-solid fa-person-burst", resizable: true },
    position: { width: 900, height: Math.min(720, window.innerHeight - 60) },
    actions: {
      nova: EditorCondicoes.#nova,
      selecionar: EditorCondicoes.#selecionar,
      subir: EditorCondicoes.#subir,
      descer: EditorCondicoes.#descer,
      duplicar: EditorCondicoes.#duplicar,
      apagar: EditorCondicoes.#apagar,
      imagem: EditorCondicoes.#imagem,
      addEfeito: EditorCondicoes.#addEfeito,
      tirarEfeito: EditorCondicoes.#tirarEfeito,
      aplicarSel: EditorCondicoes.#aplicarSel,
      removerSel: EditorCondicoes.#removerSel,
      exportar: EditorCondicoes.#exportar,
      importar: EditorCondicoes.#importar,
      exemplos: EditorCondicoes.#exemplos
    }
  };

  static abrir() {
    if (!game.user.isGM) return ui.notifications.warn(t("Aviso.SoMestre"));
    const aberta = foundry.applications.instances.get("nean-condicoes-editor");
    if (aberta) { aberta.bringToFront(); return aberta; }
    return new EditorCondicoes().render({ force: true });
  }

  lista = condicoes();
  sel = this.lista[0]?.id ?? null;

  get atual() { return this.lista.find(c => c.id === this.sel) ?? null; }

  async _renderHTML() {
    const sis = sistema().nome;
    const itens = this.lista.map((c, i) => `
      <li class="nc-item ${c.id === this.sel ? "ativo" : ""}" data-action="selecionar" data-id="${c.id}" style="--nc-cor:${c.cor || "transparent"}">
        <img src="${esc(c.img)}" alt="">
        <div class="nc-item-texto">
          <strong>${esc(c.nome)}</strong>
          <small>${esc(this.#resumo(c))}</small>
        </div>
        <span class="nc-ordem">
          <button type="button" data-action="subir" data-id="${c.id}" ${i === 0 ? "disabled" : ""} data-tooltip="${t("Editor.Subir")}"><i class="fa-solid fa-chevron-up"></i></button>
          <button type="button" data-action="descer" data-id="${c.id}" ${i === this.lista.length - 1 ? "disabled" : ""} data-tooltip="${t("Editor.Descer")}"><i class="fa-solid fa-chevron-down"></i></button>
        </span>
      </li>`).join("");

    return `
      <div class="nc-corpo">
        <aside class="nc-lateral">
          <div class="nc-barra">
            <button type="button" data-action="nova"><i class="fa-solid fa-plus"></i> ${t("Editor.Nova")}</button>
            <button type="button" data-action="importar" data-tooltip="${t("Editor.Importar")}"><i class="fa-solid fa-file-import"></i></button>
            <button type="button" data-action="exportar" data-tooltip="${t("Editor.Exportar")}" ${this.lista.length ? "" : "disabled"}><i class="fa-solid fa-file-export"></i></button>
          </div>
          <ul class="nc-lista">${itens || `<li class="nc-vazio">${t("Editor.Vazio")}
            <button type="button" data-action="exemplos"><i class="fa-solid fa-wand-magic-sparkles"></i> ${t("Editor.Exemplos")}</button></li>`}</ul>
          <p class="nc-sistema">${sis ? t("Editor.Sistema", { nome: esc(sis) }) : t("Editor.SistemaGenerico")}</p>
        </aside>
        <section class="nc-form">${this.atual ? this.#formulario(this.atual) : `<p class="nc-dica">${t("Editor.Escolha")}</p>`}</section>
      </div>`;
  }

  _replaceHTML(result, content) {
    const rolagem = content.querySelector(".nc-form")?.scrollTop ?? 0;
    content.innerHTML = result;
    const form = content.querySelector(".nc-form");
    if (form) form.scrollTop = rolagem;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    this.element.querySelector(".nc-form")?.addEventListener("change", ev => this.#aoMudar(ev));
  }

  #resumo(c) {
    const partes = c.efeitos.map(e => textoEfeito(e));
    if (c.duracao.tipo === "turnos") partes.push(t("Editor.ResumoTurnos", { n: c.duracao.turnos }));
    else if (c.duracao.tipo === "texto" && c.duracao.texto) partes.push(c.duracao.texto);
    return partes.join(" · ") || t("Editor.SemEfeito");
  }

  #formulario(c) {
    const grupos = alvosDoSistema();
    const opcoesAlvo = sel => grupos.map(g => `<optgroup label="${esc(g.grupo)}">${g.itens.map(a =>
      `<option value="${esc(a.id)}" ${a.id === sel ? "selected" : ""}>${esc(a.rotulo)}</option>`).join("")}</optgroup>`).join("");

    const efeitos = c.efeitos.map((e, i) => {
      const alvo = e.alvo === "campo" ? { vantagem: false } : acharAlvo(e.alvo);
      const existe = e.alvo === "campo" || !!alvo;
      const podeVant = !!alvo?.vantagem;
      return `<div class="nc-efeito ${existe ? "" : "nc-erro"}" data-i="${i}">
        <select name="alvo">${existe ? "" : `<option value="${esc(e.alvo)}" selected>${esc(e.alvo)} (${t("Editor.NaoExiste")})</option>`}${opcoesAlvo(e.alvo)}</select>
        ${e.alvo === "campo" ? `<input type="text" name="campo" value="${esc(e.campo)}" placeholder="system.atributos.for" spellcheck="false">` : ""}
        <select name="modo">
          <option value="bonus" ${e.modo === "bonus" ? "selected" : ""}>${t("Modo.Bonus")}</option>
          ${podeVant || e.modo !== "bonus" ? `
          <option value="vantagem" ${e.modo === "vantagem" ? "selected" : ""} ${podeVant ? "" : "disabled"}>${t("Modo.Vantagem")}</option>
          <option value="desvantagem" ${e.modo === "desvantagem" ? "selected" : ""} ${podeVant ? "" : "disabled"}>${t("Modo.Desvantagem")}</option>` : ""}
        </select>
        ${e.modo === "bonus" ? `<input type="number" name="valor" value="${e.valor}" step="1" data-tooltip="${t("Editor.ValorDica")}">${alvo?.unidade ? `<span class="nc-unidade">${esc(alvo.unidade)}</span>` : ""}` : ""}
        <button type="button" data-action="tirarEfeito" data-i="${i}" data-tooltip="${t("Editor.TirarEfeito")}"><i class="fa-solid fa-xmark"></i></button>
      </div>`;
    }).join("");

    const d = c.duracao;
    const pf2 = usaItens() ? `
      <label class="nc-linha"><span>${t("Editor.TipoPf2e")}</span>
        <select name="tipoPf2e">${["untyped", "circumstance", "status", "item"].map(v =>
          `<option value="${v}" ${c.tipoPf2e === v ? "selected" : ""}>${t(`TipoPf2e.${v}`)}</option>`).join("")}</select></label>` : "";

    return `
      <div class="nc-topo">
        <button type="button" class="nc-img" data-action="imagem" data-tooltip="${t("Editor.TrocarImagem")}" style="--nc-cor:${c.cor || "transparent"}">
          <img src="${esc(c.img)}" alt=""></button>
        <div class="nc-topo-campos">
          <label class="nc-linha"><span>${t("Editor.Nome")}</span><input type="text" name="nome" value="${esc(c.nome)}"></label>
          <label class="nc-linha"><span>${t("Editor.Imagem")}</span>
            <span class="nc-junto"><input type="text" name="img" value="${esc(c.img)}" spellcheck="false">
            <button type="button" data-action="imagem" data-tooltip="${t("Editor.TrocarImagem")}"><i class="fa-solid fa-folder-open"></i></button></span></label>
          <label class="nc-linha"><span>${t("Editor.Cor")}</span>
            <span class="nc-junto"><input type="color" name="cor" value="${c.cor || "#c9593f"}" ${c.cor ? "" : "disabled"}>
            <label class="nc-check"><input type="checkbox" name="semCor" ${c.cor ? "" : "checked"}> ${t("Editor.SemCor")}</label></span></label>
        </div>
      </div>

      <fieldset>
        <legend>${t("Editor.Duracao")}</legend>
        <div class="nc-duracoes">
          <label class="nc-check"><input type="radio" name="duracao" value="livre" ${d.tipo === "livre" ? "checked" : ""}> ${t("Duracao.Livre")}</label>
          <label class="nc-check"><input type="radio" name="duracao" value="turnos" ${d.tipo === "turnos" ? "checked" : ""}> ${t("Duracao.Turnos")}
            <input type="number" name="turnos" value="${d.turnos}" min="1" step="1" ${d.tipo === "turnos" ? "" : "disabled"}></label>
          <label class="nc-check"><input type="radio" name="duracao" value="texto" ${d.tipo === "texto" ? "checked" : ""}> ${t("Duracao.Texto")}
            <input type="text" name="textoDuracao" value="${esc(d.texto)}" placeholder="15m, 1h, 1 dia" maxlength="40" ${d.tipo === "texto" ? "" : "disabled"}></label>
        </div>
        <p class="nc-dica">${t(`Duracao.Dica.${d.tipo}`)}</p>
      </fieldset>

      <fieldset>
        <legend>${t("Editor.Efeitos")}</legend>
        ${efeitos || `<p class="nc-dica">${t("Editor.SemEfeitoDica")}</p>`}
        <button type="button" class="nc-add" data-action="addEfeito"><i class="fa-solid fa-plus"></i> ${t("Editor.AddEfeito")}</button>
        ${pf2}
        <p class="nc-dica">${t(sistema().nome ? "Editor.EfeitosDica" : "Editor.EfeitosDicaGenerico")}</p>
      </fieldset>

      <fieldset>
        <legend>${t("Editor.Descricao")}</legend>
        <textarea name="descricao" rows="5" placeholder="${t("Editor.DescricaoDica")}">${esc(c.descricao)}</textarea>
      </fieldset>

      <footer class="nc-rodape">
        <button type="button" data-action="aplicarSel"><i class="fa-solid fa-circle-plus"></i> ${t("Editor.AplicarSel")}</button>
        <button type="button" data-action="removerSel"><i class="fa-solid fa-circle-minus"></i> ${t("Editor.RemoverSel")}</button>
        <span class="nc-espaco"></span>
        <button type="button" data-action="duplicar"><i class="fa-solid fa-copy"></i> ${t("Editor.Duplicar")}</button>
        <button type="button" data-action="apagar" class="nc-perigo"><i class="fa-solid fa-trash"></i> ${t("Editor.Apagar")}</button>
      </footer>`;
  }

  /* ---------------- Mudanças nos campos ---------------- */

  async #aoMudar(ev) {
    const c = this.atual;
    if (!c) return;
    const el = ev.target;
    const linha = el.closest(".nc-efeito");
    let redesenhar = false;

    if (linha) {
      const e = c.efeitos[Number(linha.dataset.i)];
      if (!e) return;
      if (el.name === "alvo") {
        e.alvo = el.value;
        const a = acharAlvo(e.alvo);
        if (e.modo !== "bonus" && !a?.vantagem) e.modo = "bonus";
        redesenhar = true;
      } else if (el.name === "modo") { e.modo = el.value; redesenhar = true; }
      else if (el.name === "valor") e.valor = Math.trunc(Number(el.value) || 0);
      else if (el.name === "campo") e.campo = el.value.trim();
    } else {
      switch (el.name) {
        case "nome": c.nome = el.value.trim() || t("Editor.NovaNome"); break;
        case "img": c.img = el.value.trim() || "icons/svg/aura.svg"; redesenhar = true; break;
        case "cor": c.cor = el.value; redesenhar = true; break;
        case "semCor": c.cor = el.checked ? "" : "#c9593f"; redesenhar = true; break;
        case "duracao": c.duracao.tipo = el.value; redesenhar = true; break;
        case "turnos": c.duracao.turnos = Math.max(1, Math.floor(Number(el.value) || 1)); break;
        case "textoDuracao": c.duracao.texto = el.value.trim(); break;
        case "descricao": c.descricao = el.value; break;
        case "tipoPf2e": c.tipoPf2e = el.value; break;
        default: return;
      }
    }
    await this.#salvar();
    if (redesenhar) return this.render();
    // Só atualiza o resumo da lista (não tira o foco de quem está digitando)
    const item = this.element.querySelector(`.nc-item[data-id="${c.id}"]`);
    if (item) {
      item.querySelector("strong").textContent = c.nome;
      item.querySelector("small").textContent = this.#resumo(c);
    }
  }

  async #salvar() {
    this.lista = this.lista.map(normalizar);
    await salvarCondicoes(this.lista);
    this.#sincronizar(this.sel);
  }

  /** Atualiza nos tokens a condição editada (espera parar de mexer) */
  #sincronizar = foundry.utils.debounce(id => sincronizar(this.lista.find(c => c.id === id)), 800);

  /* ---------------- Ações ---------------- */

  static async #nova() {
    const c = novaCondicao();
    this.lista.push(c);
    this.sel = c.id;
    await this.#salvar();
    await this.render();
    const nome = this.element.querySelector('input[name="nome"]');
    nome?.focus(); nome?.select();
  }

  static #selecionar(ev, el) {
    if (ev.target.closest(".nc-ordem")) return;
    this.sel = el.dataset.id;
    this.render();
  }

  static async #mover(id, passo) {
    const i = this.lista.findIndex(c => c.id === id);
    const j = i + passo;
    if (i < 0 || j < 0 || j >= this.lista.length) return;
    [this.lista[i], this.lista[j]] = [this.lista[j], this.lista[i]];
    await this.#salvar();
    this.render();
  }
  static #subir(ev, el) { return EditorCondicoes.#mover.call(this, el.dataset.id, -1); }
  static #descer(ev, el) { return EditorCondicoes.#mover.call(this, el.dataset.id, 1); }

  static async #duplicar() {
    const c = this.atual;
    if (!c) return;
    const copia = normalizar({ ...foundry.utils.deepClone(c), id: novaCondicao().id, nome: `${c.nome} (2)` });
    this.lista.splice(this.lista.indexOf(c) + 1, 0, copia);
    this.sel = copia.id;
    await this.#salvar();
    this.render();
  }

  static async #apagar() {
    const c = this.atual;
    if (!c) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: t("Editor.Apagar") },
      content: `<p>${t("Editor.ApagarPergunta", { nome: esc(c.nome) })}</p>`
    });
    if (!ok) return;
    const i = this.lista.indexOf(c);
    this.lista.splice(i, 1);
    this.sel = this.lista[Math.min(i, this.lista.length - 1)]?.id ?? null;
    await this.#salvar();
    this.render();
  }

  static #imagem() {
    const c = this.atual;
    if (!c) return;
    const id = c.id;
    new (FP())({
      type: "image", current: c.img,
      callback: async caminho => {
        const alvo = this.lista.find(x => x.id === id);
        if (!alvo) return;
        alvo.img = caminho;
        await this.#salvar();
        this.render();
      }
    }).render({ force: true });
  }

  static async #addEfeito() {
    const c = this.atual;
    if (!c) return;
    const primeiro = alvosDoSistema().find(g => g.itens.length)?.itens[0]?.id ?? "campo";
    c.efeitos.push({ alvo: primeiro, campo: "", modo: "bonus", valor: 2 });
    await this.#salvar();
    this.render();
  }

  static async #tirarEfeito(ev, el) {
    const c = this.atual;
    if (!c) return;
    c.efeitos.splice(Number(el.dataset.i), 1);
    await this.#salvar();
    this.render();
  }

  static async #aplicarSel() { return EditorCondicoes.#nosSelecionados.call(this, true); }
  static async #removerSel() { return EditorCondicoes.#nosSelecionados.call(this, false); }
  static async #nosSelecionados(ligar) {
    const c = this.atual;
    if (!c) return;
    const atores = [...new Set(canvas.tokens?.controlled.map(tk => tk.actor).filter(Boolean) ?? [])];
    if (!atores.length) return ui.notifications.warn(t("Aviso.SemTokens"));
    for (const a of atores) await aplicar(a, c, ligar);
  }

  static #exportar() {
    const dados = { modulo: ID, versao: game.modules.get(ID)?.version, sistema: game.system.id, condicoes: this.lista };
    foundry.utils.saveDataToFile(JSON.stringify(dados, null, 2), "text/json", "condicoes-de-nean.json");
  }

  static async #importar() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.addEventListener("change", async () => {
      const arq = input.files?.[0];
      if (!arq) return;
      let novas;
      try {
        const dados = JSON.parse(await arq.text());
        novas = (Array.isArray(dados) ? dados : dados?.condicoes ?? []).map(normalizar);
      } catch (err) {
        return ui.notifications.error(t("Aviso.ArquivoInvalido"));
      }
      if (!novas.length) return ui.notifications.warn(t("Aviso.ArquivoVazio"));
      await this.#juntar(novas, t("Editor.ImportarPergunta", { n: novas.length }));
    });
    input.click();
  }

  static async #exemplos() {
    const novas = exemplosDoSistema().map(normalizar);
    await this.#juntar(novas, null);
  }

  /** Junta (mesma id é trocada) ou substitui tudo */
  async #juntar(novas, pergunta) {
    let substituir = false;
    if (pergunta && this.lista.length) {
      const r = await foundry.applications.api.DialogV2.wait({
        window: { title: t("Editor.Importar") },
        content: `<p>${pergunta}</p>`,
        buttons: [
          { action: "juntar", label: t("Editor.Juntar"), icon: "fa-solid fa-code-merge", default: true },
          { action: "substituir", label: t("Editor.Substituir"), icon: "fa-solid fa-arrows-rotate" }
        ],
        rejectClose: false
      });
      if (!r) return;
      substituir = r === "substituir";
    }
    if (substituir) this.lista = novas;
    else for (const n of novas) {
      const i = this.lista.findIndex(c => c.id === n.id);
      if (i >= 0) this.lista[i] = n; else this.lista.push(n);
    }
    this.sel = novas[0]?.id ?? this.sel;
    await this.#salvar();
    ui.notifications.info(t("Aviso.Importadas", { n: novas.length }));
    this.render();
  }
}

