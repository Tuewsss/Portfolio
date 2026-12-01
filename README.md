# Portfólio — Mateus Monteiro Mendes

Portfólio pessoal com cara de interface de console (inspirado no PS5): minimalista, com efeitos limpos e uma sensação de *primeira experiência* — cheio de pequenas surpresas para quem explora.

## Para onde o projeto vai

A primeira versão (HTML, CSS e JavaScript puros) é a **base**. A partir dela, o projeto evolui assim:

- **React + Next.js** — o portfólio está sendo reescrito em React com Next.js e TypeScript (migração em andamento).
- **Mantém o que já funciona** — easter eggs, troféus e navegação por mouse, teclado e controle de videogame.
- **Fundos com GIFs reais** — os cenários desenhados em canvas saem. No lugar, entram GIFs gravados dos próprios sistemas que eu desenvolvi.
- **Nova página de apresentação do projeto** — a tela que abre ao escolher um projeto vai ser redesenhada para mostrar melhor cada trabalho.
- **Partes originais** — alguns ambientes e efeitos serão criados do zero; o resto parte desta base e vai sendo melhorado aos poucos.

> A partir de “Fluxo da experiência”, este README descreve o que a versão base já fazia: é o que está sendo trazido para o Next.

---

## Conceito

- **Vibe:** ligar um console pela primeira vez. Boot → escolha de perfil → home com os projetos como se fossem jogos.
- **Estilo:** minimalista. Noite quase preta, branco puro e azul de LED como cor de destaque. Cada projeto traz o seu próprio céu.
- **Tipografia:** [Outfit](https://fonts.google.com/specimen/Outfit) (títulos, finos e grandes) + [Manrope](https://fonts.google.com/specimen/Manrope) (interface e textos).
- **Referências visuais:** Sukoya (paisagem + nome gigante no rodapé, página 404), Cloud9 (nuvens), Bluebird (cartões de vidro), pôsteres do PS5 (tipografia fina, azul, símbolos △ ○ ✕ □).

## Estrutura

```
My/
├── README.md
├── next.config.ts
├── package.json
├── tsconfig.json
├── public/                  ← arquivos estáticos (GIFs, imagens, ícones)
└── src/
    ├── app/
    │   ├── layout.tsx       ← HTML base, fontes (Outfit + Manrope) e metadados
    │   ├── globals.css      ← cores, variáveis e estilos globais
    │   └── page.tsx         ← página inicial
    ├── components/          ← telas e peças da interface (Console, Boot, Logo, ...)
    ├── data/                ← conteúdo: perfil, projetos, ideias, troféus
    └── lib/                 ← utilidades: sons e dados salvos no navegador
```

## Como rodar

Precisa do [Node.js](https://nodejs.org/) instalado.

```bash
npm install      # instala as dependências (só na primeira vez)
npm run dev      # abre em http://localhost:3000
npm run build    # gera a versão de produção
npm run lint     # confere o código
```

## Fluxo da experiência

1. **Boot** — tela preta, linha de luz azul, logo e “Pressione qualquer botão”. Visitante que volta vê “Bem-vindo de volta”.
2. **Quem vai explorar?** — perfis *Visitante* (cai em Projetos), *Recrutador(a)* (cai em Perfil) e um perfil **bloqueado**.
3. **Home** — quatro abas:
   - **Projetos:** fileira de tiles no topo. O tile selecionado cresce, o cenário de fundo muda, o nome aparece gigante atrás e o detalhe fica embaixo. *Abrir* expande o tile para a tela inteira (efeito de “abrir jogo”).
   - **Ideias:** quatro cartões, um para cada símbolo do controle (△ ○ ✕ □), com as ideias que guiam o que eu construo.
   - **Perfil:** cartão de jogador (o *Nível* é a idade e o anel mostra quanto falta para o próximo aniversário), troféus da carreira e troféus da visita.
   - **Contato:** “Convidar para a party” — links e um recado que vai para a área de transferência.

## Efeitos e surpresas

| Recurso | Como funciona |
|---|---|
| Cenários em código | Paisagens desenhadas em `<canvas>` (céu, estrelas, cidade, nuvens, colinas), sem nenhuma imagem |
| Parallax | As camadas do cenário se movem com o mouse |
| Troca de cena | Transição suave (crossfade) entre os cenários |
| Troféus | Notificação no estilo console ao desbloquear; ficam salvos no navegador (`localStorage`) |
| Sons | Sintetizados na hora com a Web Audio API (navegar, confirmar, boot, troféu) |
| Controle de videogame | Gamepad API: direcional, ✕, ○, L1/R1 e botão PS |
| Legenda adaptável | O rodapé mostra teclas do teclado ou símbolos do controle, conforme o que a pessoa usa |
| Central de controle | Avatar ou tecla `C`: som, movimento reduzido, modo vista, troféus, reiniciar |
| Cursor | Anel que segue o mouse e luz que acompanha o ponteiro nos cartões |
| Grão | Textura leve de filme por cima de tudo |

### Segredos

- **Borda do mapa:** no último projeto, aperte → três vezes. Aparece a área *Fora do mapa* (homenagem à 404 da Sukoya) com a opção “Ficar e ver a vista”.
- **Código Konami:** `↑ ↑ ↓ ↓ ← → ← → B A` — chuva de estrelas cadentes, troféu e destrava o perfil secreto *Lenda*.

### Troféus da visita

| Troféu | Nível | Como ganhar |
|---|---|---|
| Primeiro passo | Bronze | Ligar o console |
| Curiosidade | Bronze | Abrir um projeto |
| Turista | Prata | Visitar todas as abas |
| Mãos no controle | Prata | Navegar pelo teclado ou controle |
| Borda do mapa | Ouro | Insistir depois do último projeto |
| Velha guarda | Ouro | Digitar o código Konami |
| Platina | Platina | Ganhar todos os outros |

## Controles

| Ação | Teclado | Controle |
|---|---|---|
| Navegar | ← → | Direcional / analógico |
| Abrir / confirmar | Enter | ✕ |
| Voltar | Esc | ○ |
| Trocar de aba | Q / E | L1 / R1 |
| Central de controle | C | PS / Options |

## Onde editar

- **Cores e variáveis:** `:root` do `src/app/globals.css`.
- **Fontes e título da página:** `src/app/layout.tsx`.
- **Conteúdo**, separado do código em `src/data/`:
  - `profile.ts` — nome, cargo, cidade, nascimento, formação e **links de contato**.
  - `projects.ts` — os projetos: nome, palavra gigante, descrição, tags, cartões, “o problema” e “o que ele faz”. Cada um aceita `repo` (link do repositório) e `media` (GIF em `public/`).
  - `ideas.ts` — os textos da aba Ideias.
  - `trophies.ts` — troféus da carreira e da visita.

## Projetos no portfólio

1. **Atendente com IA** — bot de WhatsApp com IA para delivery de bebidas (em desenvolvimento).
2. **TRANSEX RP** — bot de Discord + site com estética de papel para o servidor (em desenvolvimento).
3. **Este portfólio** — a própria experiência (no ar).
4. **Caderno aberto** — anotações de estudo em Markdown no GitHub (em andamento).

## Próximos passos

- [x] Criar o projeto em Next.js + TypeScript (fontes, cores e tela de boot)
- [x] Separar o conteúdo em `src/data/` e fazer o boot funcionar (teclado, mouse, controle, som)
- [ ] Trazer o resto da experiência para o Next (perfis, home, abas, troféus, controle, segredos)
- [ ] Gravar GIFs dos sistemas e trocar os cenários em canvas por eles
- [ ] Redesenhar a página de apresentação de cada projeto
- [ ] Preencher os links de contato
- [ ] Reescrever os textos da aba **Ideias** com a minha voz
- [ ] Confirmar os detalhes de cada projeto e adicionar o link do repositório
- [ ] Criar a minha logo (substituir o “M” no círculo do boot, do avatar e do botão central)
- [ ] Adicionar prints ou vídeos reais dos projetos
- [ ] Publicar no GitHub Pages
