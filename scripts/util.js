export const ID = "nean-condicoes";
export const PREFIXO = "nean-";

export function t(chave, dados) {
  const k = `NEAN_CONDICOES.${chave}`;
  return dados ? game.i18n.format(k, dados) : game.i18n.localize(k);
}

/** Chave liga/desliga das configurações (ligada se ainda não existir) */
export function ligado(chave) {
  try { return game.settings.get(ID, chave) !== false; } catch { return true; }
}

export function esc(s) {
  return foundry.utils.escapeHTML(String(s ?? ""));
}

/** Texto do mestre (com quebras de linha) para HTML; se já for HTML, mantém */
export function paraHTML(texto) {
  const s = String(texto ?? "").trim();
  if (!s) return "";
  if (/<\/?(p|br|b|i|strong|em|ul|ol|li|h\d|div|span|a)\b/i.test(s)) return s;
  return s.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
}

export const statusId = cond => `${PREFIXO}${cond.id}`;

/** Condição nova, vazia */
export function novaCondicao() {
  return {
    id: foundry.utils.randomID(10).toLowerCase(),
    nome: t("Editor.NovaNome"),
    img: "icons/svg/aura.svg",
    cor: "",
    descricao: "",
    duracao: { tipo: "livre", turnos: 3, texto: "" },
    efeitos: [],
    tipoPf2e: "untyped",
    sistema: game.system.id
  };
}

/** Limpa e completa uma condição vinda de arquivo ou de versão antiga */
export function normalizar(c) {
  const base = novaCondicao();
  const d = c?.duracao ?? {};
  return {
    id: String(c?.id || base.id).toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 32) || base.id,
    nome: String(c?.nome ?? "").trim() || base.nome,
    img: String(c?.img || base.img),
    cor: /^#[0-9a-f]{6}$/i.test(c?.cor ?? "") ? c.cor : "",
    descricao: String(c?.descricao ?? ""),
    duracao: {
      tipo: ["livre", "turnos", "texto"].includes(d.tipo) ? d.tipo : "livre",
      turnos: Math.max(1, Math.floor(Number(d.turnos) || 1)),
      texto: String(d.texto ?? "").slice(0, 40)
    },
    efeitos: (Array.isArray(c?.efeitos) ? c.efeitos : []).map(e => ({
      alvo: String(e?.alvo ?? ""),
      campo: String(e?.campo ?? ""),
      modo: ["bonus", "vantagem", "desvantagem"].includes(e?.modo) ? e.modo : "bonus",
      valor: Math.trunc(Number(e?.valor) || 0)
    })).filter(e => e.alvo),
    tipoPf2e: ["untyped", "circumstance", "status", "item"].includes(c?.tipoPf2e) ? c.tipoPf2e : "untyped",
    sistema: String(c?.sistema || game.system.id)
  };
}

/** "Nome (3)" ou "Nome (1h)" */
export function nomeComDuracao(cond, restante) {
  if (!ligado("nomeDuracao")) return cond.nome;
  if (cond.duracao.tipo === "turnos") return `${cond.nome} (${restante ?? cond.duracao.turnos})`;
  if (cond.duracao.tipo === "texto" && cond.duracao.texto) return `${cond.nome} (${cond.duracao.texto})`;
  return cond.nome;
}
