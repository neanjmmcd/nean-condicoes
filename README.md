# Condições de Nean

Módulo para **Foundry VTT v14**. O mestre cria as próprias condições (nome, imagem, cor, descrição, bônus ou
penalidade, vantagem ou desvantagem e duração) e elas aparecem no **menu de condições do token** (botão direito no
token), junto com as do sistema ou no lugar delas. Funciona em qualquer sistema, com ajustes prontos para
**D&D 5e**, **Pathfinder 2e** e **A Nova Ordem**.

> Em desenvolvimento (v0.1.1).

## Instalação

Em *Configuração → Módulos → Instalar Módulo*, cole no campo **URL do Manifesto**:

```
https://raw.githubusercontent.com/neanjmmcd/nean-condicoes/main/module.json
```

Ative o módulo no mundo em *Gerenciar Módulos*.

## Abrir as condições (só o mestre)

- Botão **Condições de Nean** nos controles da cena (grupo dos tokens);
- *Configurações → Configurar Módulos → Condições de Nean → Abrir as condições*;
- um atalho de teclado, se você definir um em *Configurar Controles*.

Com a lista vazia, **Carregar exemplos** cria algumas condições prontas para o seu sistema, para ver como funciona.

## Criar uma condição

Clique em **Nova** e preencha. Tudo é salvo na hora.

| Campo | O que faz |
|---|---|
| Nome | Aparece no menu do token, na ficha e no chat |
| Imagem | Clique na imagem ou na pasta para escolher; é o ícone no token |
| Cor | Uma faixa colorida no menu do token, na lista e no chat. *sem cor* tira |
| Duração | Veja abaixo |
| Efeitos na ficha | Bônus, penalidade, vantagem ou desvantagem (veja abaixo) |
| Descrição | O texto que você quiser: o que faz, como termina... Aparece no chat e na ficha |

Embaixo: **Aplicar nos selecionados** e **Remover dos selecionados** (tokens selecionados na cena), **Duplicar** e
**Apagar**. As setas na lista mudam a ordem no menu do token.

Ao editar uma condição que já está em algum token, ela é atualizada lá também.

### Duração

| Tipo | Como funciona |
|---|---|
| Até desativar | Fica até alguém tirar |
| Turnos | Em combate, desconta 1 no **começo de cada turno da criatura**. Chegou a zero, sai sozinha. Fora de combate o número fica parado. O número aparece sobre o ícone no token e no nome: *Abalado (3)* |
| Tempo (texto) | Só um lembrete que você escreve (15m, 1h, 1 dia); aparece no nome: *Inspirado (1h)*. Não conta sozinho |

### Efeitos na ficha

Cada linha é um efeito: escolha **o quê**, o **modo** e o **valor**. Valor positivo é bônus, negativo é penalidade.

| Sistema | O que dá para escolher | Vantagem / desvantagem |
|---|---|---|
| D&D 5e | Ataques, dano, CA, iniciativa, deslocamento, valor e teste de cada atributo, resistências, cada perícia, todos os testes, todas as resistências, todas as perícias | Testes de atributo, resistências, perícias e iniciativa |
| Pathfinder 2e | Ataques, dano, CA, percepção, iniciativa, CD de magia, deslocamento, testes por atributo, cada resistência, cada perícia, todas as resistências, todas as perícias. Escolha também o **tipo do bônus** (sem tipo, circunstância, estado, item) | Vira *rolar duas vezes* (fica com o maior ou o menor) em tudo que é rolagem |
| A Nova Ordem | Valor dos atributos, cada perícia (%), penalidades dos grupos (%), RD e deslocamento | Ainda não (o sistema não tem essa regra) |
| Outros sistemas | **Campo da ficha**: escreva o caminho do valor (ex.: `system.abilities.str.value`) para somar | Não |

**Campo da ficha** existe em todos os sistemas, para o que não estiver na lista.

No **Pathfinder 2e**, a condição vira um **Efeito** do próprio sistema (aparece no painel de efeitos, com o número de
turnos), porque o PF2e só aceita as condições dele no menu do token. Clique liga e desliga; botão direito tira.

## No token

Botão direito no token → menu de condições. As suas vêm primeiro, com a faixa de cor embaixo. Clique para ligar ou
desligar.

## Configurações

*Configurar Módulos → Condições de Nean*:

| Configuração | Padrão | O que faz |
|---|---|---|
| Abrir as condições (botão) | — | Abre a janela do mestre |
| Menu de condições do token | As minhas e as do sistema | Ou **Só as minhas** (a de Morto continua, para o combate) |
| Avisar no chat | Personagens para todos, NPCs só para o mestre | Mensagem quando a condição entra, com efeitos, duração e descrição. Também: para todos, só para o mestre, não avisar |
| Avisar quando sai | Só quando os turnos acabam | Ou **Sempre** (também quando alguém desativa) |
| Número de turnos no token | Ligado | Número sobre o ícone da condição (cada jogador escolhe) |

Chaves liga/desliga, todas ligadas por padrão. Se algo conflitar com o sistema ou com outro módulo, desligue só a
parte que deu problema:

| Chave | Desligada |
|---|---|
| Condições no menu do token | As suas saem do menu do token; ainda dá para aplicar pela janela e por macro |
| Efeitos na ficha | As condições não mudam a ficha (só ícone, nome, descrição e duração), nas aplicadas depois |
| Contar turnos no combate | O número de turnos não desce e a condição não sai sozinha |
| Duração no nome | O nome fica sem o "(3)" ou "(1h)" |
| Atualizar ao editar | Editar uma condição não muda as que já estão aplicadas |
| Botão nos controles dos tokens | Tira o botão (recarrega o Foundry) |

## Importar e exportar

Na janela, os botões ao lado de **Nova**:

- **Exportar** salva todas as condições num arquivo `condicoes-de-nean.json`;
- **Importar** lê um arquivo desses e pergunta se junta com as atuais (as iguais são trocadas) ou substitui todas.

Serve para levar as condições para outro mundo ou mandar para outro mestre. Num sistema diferente, os efeitos que
não existem lá ficam marcados em vermelho e não fazem nada até você trocar.

## Para macros

```js
const nc = game.modules.get("nean-condicoes").api;
nc.editor();                                  // abre a janela
nc.condicoes();                               // lista
await nc.aplicar(actor, "Abalado", true);     // liga (pelo nome ou id); false desliga; sem o terceiro, alterna
nc.estaAtiva(actor, "Abalado");               // true ou false
```

## Licença

Uso livre, venda proibida. Veja [LICENSE](LICENSE).
