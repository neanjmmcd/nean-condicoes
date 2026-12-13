/* Exemplos prontos (botão "Carregar exemplos" com a lista vazia). O mestre muda à vontade depois. */

import { t } from "./util.js";

const ex = (id, img, duracao, efeitos, extra = {}) => ({
  id: `ex-${id}`, nome: t(`Exemplo.${id}.nome`), descricao: t(`Exemplo.${id}.descricao`),
  img, duracao, efeitos, sistema: game.system.id, ...extra
});
const turnos = n => ({ tipo: "turnos", turnos: n, texto: "" });
const texto = s => ({ tipo: "texto", turnos: 1, texto: s });
const livre = { tipo: "livre", turnos: 1, texto: "" };
const b = (alvo, valor) => ({ alvo, modo: "bonus", valor });
const v = alvo => ({ alvo, modo: "vantagem", valor: 0 });
const d = alvo => ({ alvo, modo: "desvantagem", valor: 0 });

const POR_SISTEMA = {
  dnd5e: () => [
    ex("abencoado", "icons/svg/angel.svg", turnos(10), [b("ataque", 2), b("todas-resistencias", 2)], { cor: "#e0b84a" }),
    ex("inspirado", "icons/svg/upgrade.svg", texto("1h"), [v("todas-pericias")], { cor: "#4aa3e0" }),
    ex("abalado", "icons/svg/terror.svg", turnos(3), [d("todos-testes"), d("iniciativa")], { cor: "#8a5cc2" }),
    ex("ferido", "icons/svg/blood.svg", livre, [b("ca", -1), b("deslocamento", -10)], { cor: "#c0392b" }),
    ex("atento", "icons/svg/eye.svg", texto("10m"), [v("pericia.prc"), b("iniciativa", 2)])
  ],
  pf2e: () => [
    ex("abencoado", "icons/svg/angel.svg", turnos(10), [b("ataque", 1), b("todas-resistencias", 1)], { cor: "#e0b84a", tipoPf2e: "status" }),
    ex("inspirado", "icons/svg/upgrade.svg", texto("1h"), [b("todas-pericias", 1)], { cor: "#4aa3e0", tipoPf2e: "circumstance" }),
    ex("abalado", "icons/svg/terror.svg", turnos(3), [d("percepcao"), d("iniciativa")], { cor: "#8a5cc2" }),
    ex("ferido", "icons/svg/blood.svg", livre, [b("ca", -1), b("deslocamento", -5)], { cor: "#c0392b", tipoPf2e: "status" }),
    ex("atento", "icons/svg/eye.svg", texto("10m"), [v("percepcao")])
  ],
  "a-nova-ordem": () => [
    ex("adrenalina", "icons/svg/lightning.svg", turnos(3), [b("pericia.briga", 10), b("pericia.atletismo", 10), b("deslocamento", 2)], { cor: "#e08a3c" }),
    ex("abalado", "icons/svg/terror.svg", turnos(3), [b("penalidade.penmentais", 10), b("penalidade.pensociais", 10)], { cor: "#8a5cc2" }),
    ex("ferido", "icons/svg/blood.svg", livre, [b("penalidade.penfisica", 10), b("deslocamento", -2)], { cor: "#c0392b" }),
    ex("protegido", "icons/svg/shield.svg", texto("1h"), [b("rd", 2)], { cor: "#4aa3e0" }),
    ex("atento", "icons/svg/eye.svg", texto("10m"), [b("pericia.analise", 10), b("pericia.leituraSocial", 10)])
  ]
};

/** Exemplos do sistema atual; nos outros sistemas, só descrição e duração */
export function exemplosDoSistema() {
  const f = POR_SISTEMA[game.system.id];
  if (f) return f();
  return [
    ex("abencoado", "icons/svg/angel.svg", turnos(10), [], { cor: "#e0b84a" }),
    ex("abalado", "icons/svg/terror.svg", turnos(3), [], { cor: "#8a5cc2" }),
    ex("ferido", "icons/svg/blood.svg", livre, [], { cor: "#c0392b" })
  ];
}
