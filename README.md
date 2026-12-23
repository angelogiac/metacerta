# MetaCerta

Aplicação web para acompanhamento de metas financeiras. Cadastre uma meta em `/metas/nova` e consulte suas metas em `/dashboard`. Use o mesmo navegador e preserve os cookies para manter o acesso anônimo.

## Registrar aporte

Antes de testar a gravação, aplique a [migração da data do aporte](docs/database.md#data-do-aporte). Abra uma meta, selecione **Registrar aporte**, informe quanto economizou, confira a data e confirme. A descrição é opcional. O registro não transfere dinheiro. Metas vencidas ou atingidas continuam aceitando aportes.

Após a confirmação, confira o acumulado, o restante e a estimativa mensal nos detalhes e no painel. Se a conexão cair durante o envio, verifique o saldo antes de reenviar. O sistema não repete a gravação automaticamente.

## Economia mensal

O painel e os detalhes compartilham o cálculo de `src/lib/savings.ts`. É uma estimativa de planejamento sem juros ou rendimentos.

- O restante é o objetivo menos a soma dos aportes, com mínimo de zero. Sem aportes, o saldo começa em zero.
- Contamos os meses de calendário do próximo mês até o vencimento, inclusive. De dezembro a fevereiro são duas oportunidades, janeiro e fevereiro. A referência é a data de São Paulo, com relógio substituível nos testes.
- No mês atual há uma oportunidade imediata. Se vence hoje, todo o restante é necessário hoje. Após o prazo, a meta incompleta mostra a falta e o aviso de expiração, sem estimativa mensal.
- Ao atingir ou superar o objetivo, a meta é concluída mesmo após o prazo. Restante e economia mensal passam a zero.
- Dividimos os centavos restantes pelas oportunidades e arredondamos para cima. R$ 100,00 em três meses requerem R$ 33,34 mensais. O arredondamento pode deixar a última parcela menor.

Para executar os testes locais sem gravar dados, rode `node --test tests/goals.test.mjs tests/savings.test.mjs tests/contributions.test.mjs`. Consulte [a integração com o banco](docs/database.md) para os testes com sessão e gravação.

## Execução local

Use o Node.js 24 LTS com npm. Confira a instalação com `node -v` e `npm -v`.

Na pasta que contém o arquivo `package.json`, execute os comandos abaixo.

```sh
npm ci
npm run dev
```

O primeiro comando instala as versões registradas no `package-lock.json`. O segundo inicia o servidor de desenvolvimento.

Abra [localhost:3000](http://localhost:3000) ou o endereço indicado pelo terminal. Acesse o painel em `/dashboard`. Para encerrar o servidor, pressione Ctrl+C.

## Acesso pela rede local em desenvolvimento

Prefira `http://localhost:3000` no computador. Para testar pelo endereço de rede, defina `METACERTA_DEV_HOST` no `.env.local` com o IP exibido em Network por `npm run dev`, sem protocolo nem porta. Reinicie o servidor e atualize essa variável se o IP mudar. Use apenas em rede confiável. O Next.js usa esse host para autorizar recursos de desenvolvimento como o HMR.

Mantenha o mesmo endereço durante o teste. O navegador separa os cookies de localhost e do IP, portanto cada um pode ter uma sessão anônima diferente.

## Supabase

Em uma instalação nova, copie `.env.example` para `.env.local` e preencha a URL e a chave publicável antes de iniciar o Next.js. Preserve o arquivo local se já existir. Nunca coloque uma chave administrativa nessas variáveis.

A [migração inicial](supabase/migrations/20261222000100_database_setup.sql) já foi aplicada manualmente pelo SQL Editor no projeto Supabase da MetaCerta. Não a reaplique nesse ambiente. Consulte o [modelo, as políticas e os resultados de integração](docs/database.md). O build não aplica migrações.

No PowerShell, se a execução de `npm.ps1` estiver bloqueada, use `npm.cmd` no lugar de `npm`.

## Estrutura

O App Router do Next.js usa os arquivos em `src/app` para definir as rotas e o layout.

- `page.tsx` renderiza a página inicial em `/`.
- `layout.tsx` define o idioma, o título e a estrutura HTML compartilhada.
- `globals.css` importa o Tailwind CSS para toda a aplicação.

## Verificações

| Comando | Função |
| --- | --- |
| `npm run lint` | Analisa o código com ESLint. |
| `npm run typecheck` | Gera os tipos das rotas e verifica o TypeScript sem emitir JavaScript. |
| `npm run build` | Compila a aplicação para produção. |
| `npm start` | Executa localmente a versão gerada pelo build. |
| `node --test tests/goals.test.mjs` | Verifica a validação do cadastro sem acessar o Supabase. |
| `node --env-file=.env.local tests/supabase.test.mjs` | Verifica o Auth e os bloqueios da Data API sem criar usuários. |

## Página inicial

A rota `/` apresenta o planejamento financeiro e leva diretamente ao cadastro em `/metas/nova`. Quem já tem metas pode acessar `/dashboard`. O Next.js gera a página estaticamente a partir de `src/app/page.tsx`, com título, descrição e Open Graph em português, sem depender de domínio de produção. O layout fornece o idioma pt-BR, a fonte Geist e o cabeçalho.

- `ExampleGoal` ilustra uma viagem com SVG local e a barra `ProgressBar`. Dos R$ 12.000 do objetivo, R$ 7.200 representam 60%. Faltam oito parcelas de R$ 600. O exemplo não lê nem grava dados.
- `CreateGoalLink` concentra as chamadas principal e final. O cabeçalho mantém os atalhos compartilhados. Os links usam `prefetch={false}` para evitar antecipar a navegação. Esses componentes são os pontos de integração futuros para campanhas. A página aceita UTMs sem capturá-las, persistir ou atribuir conversões.
- A demonstração fica abaixo do texto em telas pequenas e ao lado a partir de 1024px. A lista de passos, os benefícios e o `Banner` final completam a página.

Para testar, rode `npm run dev` e abra `http://localhost:3000/?utm_source=teste&utm_campaign=mc9` em uma janela privada. Confira o exemplo, use Tab para percorrer os seis links e Enter para abrir cada destino. Verifique o foco, a ausência de rolagem horizontal em 320, 390, 768, 1024 e 1440px e a ausência de cookies de sessão antes da navegação. Para validar a versão otimizada, execute `npm run build` e depois `npm run start`.
