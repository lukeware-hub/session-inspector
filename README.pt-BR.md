# mod-session-inspector

[English](README.md) | Português

Um mod do Claude Code (um plugin de ganchos) que acompanha a sessão atual e mostra o que acontece nela: contexto,
custo, ferramentas, subagentes, arquivos, linhas alteradas, CPU e memória.

Ele coloca a sua própria interface dentro do Claude: uma **faixa com moldura logo acima do prompt**, sempre visível,
e um **painel do inspetor** que abre com `/inspector`. Desenha com os elementos de interface do próprio Claude Code,
no terminal e no app desktop, sem página web e sem servidor.

## Sumário

- [Como funciona](#como-funciona)
- [Requisitos](#requisitos)
- [Instalação](#instalação)
- [Como usar](#como-usar)
- [O que ele mostra](#o-que-ele-mostra)
- [Atualizar e desinstalar](#atualizar-e-desinstalar)
- [Nome antigo: session-inspector](#nome-antigo-session-inspector)
- [Limites](#limites)
- [Privacidade e segurança](#privacidade-e-segurança)
- [Desenvolver e testar](#desenvolver-e-testar)
- [Licença](#licença)

## Como funciona

1. **Observa.** O mod escuta os eventos da sessão (início e fim da sessão, turnos, chamadas de ferramenta,
   subagentes, medições) e guarda nomes, contagens, horários e números de tokens na memória da sessão.
2. **Atualiza a cada minuto.** A cada minuto ele lê todos os números de novo (contexto, custo, limites, subagentes,
   ponto de compactação, Wi-Fi, CPU e memória, git) e a faixa desenha esse retrato, então todos os campos mudam
   juntos. A última linha da faixa faz a contagem até a próxima atualização (`refresh 60s` ... `refresh 1s`).
3. **Desenha.** A faixa fica acima do prompt. O painel abre sob demanda com `/inspector`.

Só aparecem dados reais da sessão. Um valor que o Claude Code ainda não informou aparece como `—`, nunca é chutado.

## Requisitos

- Claude Code 2.1.327 ou mais novo (a versão da interface de mods com que esta versão foi feita e testada).

Uma instalação serve o terminal do Claude Code e o app desktop do Claude: os dois usam a mesma pasta de plugins.

## Instalação

**Opção A: dentro do Claude Code** (digite na caixa de mensagem):

```
/plugin marketplace add lukeware-hub/mod-session-inspector
/plugin install mod-session-inspector@mod-session-inspector
```

**Opção B: pelo terminal** (no Windows: PowerShell ou Git Bash):

```
claude plugin marketplace add lukeware-hub/mod-session-inspector
claude plugin install mod-session-inspector@mod-session-inspector
```

**Opção C: peça ao Claude.** Diga: "instala o plugin mod-session-inspector do marketplace
lukeware-hub/mod-session-inspector". O Claude roda os comandos da opção B.

No app desktop do Claude também dá para clicar em **+** ao lado da caixa do prompt, depois **Plugins**, **Add
marketplace**, digitar `lukeware-hub/mod-session-inspector` e clicar em **Add plugin**.

Depois **abra uma sessão nova** (reinicie o Claude Code e o app desktop) para o mod carregar. Para conferir, rode
`claude plugin list`: deve aparecer `mod-session-inspector@mod-session-inspector`, ativo. A faixa aparece acima do
prompt e `/inspector` abre o painel.

Para testar sem instalar, numa cópia local deste repositório: `claude --plugin-dir .`

## Como usar

| você faz | você vê |
|----------|---------|
| Olha acima do prompt | a faixa com moldura e as linhas Context, Session, System e Limits |
| `/inspector` | o painel do inspetor, na seção mostrada por último |
| `/inspector context` | a seção Context: uma barra da janela em uso, o nível dela e as últimas leituras |
| `/inspector tools` | a seção Tools: cada ferramenta usada na sessão, com execuções e erros |
| `/inspector <seção>` | uma seção: `overview`, `context`, `sessions`, `activity`, `tools`, `agents`, `files` ou `system` |
| `ctrl+x ctrl+a` | recolhe ou expande a faixa |

Onde o painel é desenhado depende do Claude Code: na tela principal do terminal ele abre na linha, logo acima do
prompt; no layout em tela cheia ele fica ao lado da conversa. No painel você troca de seção pelos botões ou pelas
teclas 1 a 8.

O mod não tem configurações.

## O que ele mostra

**A faixa.** Um painel com moldura acima do prompt. No terminal é uma tabela só, com as células dividindo as
linhas:

```
╭────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
│ Session Inspector                                                            claude-opus-5-5   effort high   ● running │
│          ╭────────────────────────┬────────────────────────────┬─────────────────┬───────────────────────────────────╮ │
│ Context  │ used ████░░░░░░  45%   │ tokens 454k / 1M           │ level Normal    │ forecast ≈32 turns to compaction  │ │
│          ├────────────────────────┼────────────────────────────┼─────────────────┼───────────────────────────────────┤ │
│ Session  │ time 1h 14m            │ subagents 2 running of 5   │ cost $19.35     │ lines +37 −2                      │ │
│          ├────────────────────────┼────────────────────────────┼─────────────────┼───────────────────────────────────┤ │
│ System   │ CPU █░░░░░░░░░   5%    │ RAM 713 MB                 │ speed 99 tok/s  │ wifi ↓ 171 Kbps ↑ 75 Kbps         │ │
│          ├────────────────────────┼────────────────────────────┼─────────────────┼───────────────────────────────────┤ │
│ Limits   │ 5h ██░░░░░░░░  16%     │ 7d ░░░░░░░░░░   3%         │ turns 8         │ tools 82                          │ │
│          ╰────────────────────────┴────────────────────────────┴─────────────────┴───────────────────────────────────╯ │
│ account dev@example.com · claude.ai                                                                       refresh 7s │
╰────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```

No app desktop do Claude os mesmos números são cartões com borda, em quatro colunas alinhadas em todas as linhas.
Todo número tem rótulo, toda porcentagem usa a mesma escala de dez células, o cabeçalho mostra o esforço do último
pedido e a linha Session conta os subagentes trabalhando agora. Quando a faixa estreita, saem primeiro os números
opcionais (forecast, lines, speed, wifi), depois colunas inteiras, da direita para a esquerda. Um terminal sem espaço
para a tabela mostra cada linha numa só linha, e com menos de cinco linhas de espaço a moldura some.

**O painel.** Oito seções:

- **Overview**: estado, modelo, uso e janela de contexto, tokens usados, turnos, chamadas de ferramenta, subagentes,
  custo, linhas alteradas, velocidade, CPU e memória, duração, última atividade e quantidade de eventos.
- **Context**: tokens no contexto, tamanho da janela, tokens livres, nível, onde roda a compactação automática,
  crescimento por turno e turnos restantes, compactações, o que enche a janela (prompt do sistema, ferramentas,
  memória, mensagens), o que carrega a cada turno (arquivos de memória, servidores MCP, skills, agentes), os maiores
  resultados de ferramenta e as últimas 12 leituras.
- **Session**: id da sessão, estado, hora de início e de fim, duração, turnos, chamadas de ferramenta, modelo, totais
  de tokens, custo e limites de uso.
- **Activity**: os últimos 50 eventos (início e fim da sessão, turnos, chamadas de ferramenta, falhas, negações,
  subagentes, alertas, compactações).
- **Tools**: cada ferramenta que rodou de verdade, com execuções, falhas, permissões negadas, fatia do total de
  chamadas, tempo médio, tamanho dos resultados e último uso; as ferramentas mais lentas; chamadas MCP agrupadas por
  servidor.
- **Agents**: cada subagente que a sessão iniciou, com tipo, estado, tarefa, turnos, chamadas de ferramenta, duração,
  modelo e ferramentas usadas.
- **Files**: linhas adicionadas e removidas desde o começo da sessão, e os arquivos que as ferramentas leram ou
  editaram.
- **System**: CPU e memória da árvore de processos do Claude Code, velocidade do modelo em tokens por segundo e o
  download e upload do Wi-Fi do computador.

**Outras peças:**

- **Linha da conta.** A última linha da faixa mostra o e-mail da conta do Claude Code e como ela entra (`claude.ai`,
  `console`, ...), vindo do próprio Claude Code; `—` até ser conhecido. Ela some quando a faixa não tem espaço.
- **Tráfego do Wi-Fi.** A linha System mostra quantos Kbps (quilobits por segundo, 1 Kbps = 1000 bits/s) o Wi-Fi
  recebe e envia; mostra `off` quando nenhum adaptador Wi-Fi está ligado.
- **Cores da lista de agentes.** Cada linha da lista de agentes abaixo do prompt ganha uma marca de cor própria,
  cheia enquanto o agente trabalha e vazia quando ele para.
- **Alertas de contexto.** Uma notificação quando o uso do contexto entra em High (85% ou mais) ou Critical (95% ou
  mais). Níveis: Normal 0-69%, Attention 70-84%, High 85-94%, Critical 95-100%.
- **Previsão de contexto.** Quantos turnos faltam para a compactação automática (ou janela cheia) no ritmo dos
  últimos turnos, em âmbar a partir de três turnos e em vermelho no último.
- **Detector de laço.** Uma notificação, e uma linha vermelha na faixa, quando a mesma chamada se repete quatro vezes
  em três minutos ou três chamadas falham seguidas.

## Atualizar e desinstalar

Atualizar (depois reinicie o Claude Code e o app desktop):

```
claude plugin marketplace update mod-session-inspector
claude plugin update mod-session-inspector@mod-session-inspector
```

Desinstalar:

```
claude plugin uninstall mod-session-inspector@mod-session-inspector
claude plugin marketplace remove mod-session-inspector
```

Ele sai do terminal e do app desktop. As [notas de release](https://github.com/lukeware-hub/mod-session-inspector/releases)
dizem o que mudou em cada versão.

## Nome antigo: session-inspector

Até a versão 0.4.16 este plugin se chamava `session-inspector`. Se você instalou com esse nome, tire a instalação
antiga e instale de novo com os comandos acima:

```
claude plugin uninstall session-inspector@session-inspector
claude plugin marketplace remove session-inspector
```

O mod é o mesmo; só o nome do plugin mudou. O comando continua `/inspector`.

## Limites

- CPU e Wi-Fi são taxas entre duas leituras, então aparecem a partir da segunda atualização.
- A faixa atualiza uma vez por minuto; entre duas atualizações só a contagem se mexe.
- Feito e testado com o Claude Code 2.1.327 ou mais novo.

## Privacidade e segurança

O mod só observa. Ele nunca muda um prompt, uma resposta, uma chamada de ferramenta ou uma permissão, nunca bloqueia
uma ferramenta e nunca aprova nada.

- Guarda só nomes, ids, contagens, horários, números de tokens, os caminhos dos arquivos que as ferramentas leram ou
  editaram e o e-mail da conta que o Claude Code já tem, na memória da sessão: nunca outros argumentos de
  ferramenta, conteúdo de arquivos, prompts ou respostas do modelo. Nada é escrito em disco.
- Roda três tipos de comando local, só de leitura: `git rev-parse` e `git diff --numstat` (linhas alteradas), a lista
  de processos do sistema (`ps`, ou PowerShell no Windows; CPU e memória) e os contadores de bytes do adaptador
  Wi-Fi.
- O único pedido de rede lê o uso dos limites da conta, como o `/usage` faz, uma vez por minuto. Só é feito com
  login de assinatura.

Veja [SECURITY.md](SECURITY.md).

## Desenvolver e testar

```
npm install
npm run check
```

`npm run check` roda `npm run typecheck` (`tsc -p .`), `npm run validate` (`claude plugin validate .`) e `npm test`
(`claude plugin test .`). A checagem de tipos precisa das declarações que o Claude Code escreve em
`.claude-plugin/types/` cada vez que carrega o mod, então abra uma sessão com `claude --plugin-dir .` antes. Rode
`claude --plugin-dir .` para testar a sua cópia: salvar um arquivo recarrega o mod. O TypeScript pede Node.js 22 ou
mais novo.

Mais: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/PRD.md](docs/PRD.md), [docs/ROADMAP.md](docs/ROADMAP.md) e [CONTRIBUTING.md](CONTRIBUTING.md).

## Licença

[MIT](LICENSE)
