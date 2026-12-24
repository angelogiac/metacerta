# MetaCerta

Aplicação web para acompanhamento de metas financeiras. Cadastre uma meta em `/metas/nova` e consulte suas metas em `/dashboard`. Use o mesmo navegador e preserve os cookies para manter o acesso anônimo.

## Organização e análise

O painel lê todas as páginas da sessão e calcula o resumo antes de aplicar os critérios de **Minhas metas**. A busca ignora caixa e acentos. Os filtros são cumulativos e a lista mostra 12 cartões por vez. O padrão combina favoritas, prioridade e criação mais recente. O seletor de prazo usa o calendário de São Paulo. As janelas de 30 e 90 dias incluem hoje e o dia limite. Os intervalos de valor usam reais com vírgula decimal e aceitam limites abertos. O percentual corresponde ao mostrado no cartão.

A ordenação e os filtros ficam no armazenamento local deste navegador por usuário. **Limpar tudo** restaura os padrões. O nome pesquisado não é salvo. Sem acesso ao armazenamento, os controles continuam disponíveis na página atual. O seletor no cabeçalho define tema claro, escuro ou do sistema para o navegador inteiro.

A análise usa os aportes agrupados por data. O saldo inicial de uma janela inclui os aportes anteriores. O gráfico em degraus mostra o saldo observado, inclusive excedentes. A linha pontilhada usa uma divisão linear entre criação e prazo com o objetivo atual. Ela não representa rendimento, histórico de planos anteriores ou promessa de rentabilidade. O plano é omitido com aportes anteriores à criação ou sem período válido. Use o controle abaixo do gráfico com as setas para consultar datas. A distribuição por categoria usa o dinheiro acumulado.

As conquistas são recalculadas com os dados existentes. Uma correção ou exclusão pode bloquear novamente um marco. O navegador guarda por usuário quais avisos já mostrou, mesmo após uma reversão. Apagar o armazenamento ou acessar em outro dispositivo pode repetir avisos. O total restante soma a falta de cada meta, sem compensar com sobras de outras. As vencidas incompletas entram no restante e ficam fora do total mensal e dos próximos vencimentos.

## Conta e acesso anônimo

A rota `/conta` usa o Supabase Auth. Para habilitar todas as operações, consulte [preparação do banco e dos e-mails](docs/database.md#evolução-do-produto). Uma sessão anônima pode vincular e-mail e definir a senha após a confirmação. A conta conserva seu identificador. Se o endereço já for de outra pessoa ou de outra conta sua, não há transferência automática. Sair de uma sessão temporária sem vinculá-la pode tornar seus dados inacessíveis.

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
- `CreateGoalLink` concentra as chamadas principal e final. O cabeçalho mantém os atalhos compartilhados. Os links usam `prefetch={false}` para evitar antecipar a navegação. A captura da origem ocorre na entrada da página, independentemente do CTA.
- A demonstração fica abaixo do texto em telas pequenas e ao lado a partir de 1024px. A lista de passos, os benefícios e o `Banner` final completam a página.

Para testar, rode `npm run dev` e abra `http://localhost:3000/?utm_source=teste&utm_campaign=mc9` em uma janela privada. Confira o exemplo, use Tab para percorrer os seis links e Enter para abrir cada destino. Verifique o foco, a ausência de rolagem horizontal em 320, 390, 768, 1024 e 1440px e que a visita não cria uma conta no Supabase Auth. Para validar a versão otimizada, execute `npm run build` e depois `npm run start`.

## Segurança de analytics

Aplique a [migração de segurança](supabase/migrations/20261223000100_secure_analytics.sql) apenas após revisão. Para ativar as gravações, configure no servidor `SUPABASE_SECRET_KEY` (chave secreta do Supabase) e `ANALYTICS_HMAC_KEY` (segredo independente gerado com pelo menos 32 bytes aleatórios, codificado em hexadecimal). Não reutilize a chave publicável nem use prefixo `NEXT_PUBLIC_`. Mantenha os segredos fora do Git e de logs. Sem a configuração completa, as gravações de analytics ficam indisponíveis. O cadastro financeiro e a leitura do painel continuam usando os clientes originais.

Consulte [limites, autorização e privacidade](docs/database.md#visitas-e-conversoes) antes de publicar.

## Origem da campanha na aba

Ao montar em `/`, o componente `UtmCapture` lê a consulta da URL no navegador. A página permanece estática. A primeira entrada na landing page define a origem da aba, mesmo quando direta. Entrar diretamente no painel ou no cadastro não inicia a captura.

A chave `metacerta:first-touch:v1` no `sessionStorage` guarda um objeto `FirstTouch` com `kind` igual a `campaign` ou `direct` e um objeto `utms`. A função `readFirstTouch` de `src/lib/utm.ts` revalida o registro para leitura posterior. A origem acompanha a visita descrita na [documentação de analytics](docs/database.md#visitas-e-conversoes).

- Só são aceitos `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` e `utm_term`, em minúsculas. Basta um campo válido. Campos duplicados são descartados por inteiro, sem afetar os demais. Sem campos válidos, a origem é direta.
- O valor decodificado admite até 256 unidades UTF-16 antes da normalização. Após normalizar Unicode e espaços, aceita até 100 caracteres, começando por letra ou número. Permite acentos, espaços, ponto, sublinhado, hífen, & e +. Use %2B para um sinal de mais literal. Valores fora do limite são descartados.
- Use apenas identificadores públicos de campanha. O filtro rejeita formatos comuns de dados sensíveis, mas não consegue distinguir todo nome pessoal ou segredo de um rótulo válido. Nunca inclua dados pessoais ou credenciais em URLs.
- A origem dura pela sessão da aba na mesma origem (protocolo, domínio e porta), inclusive após recargas e navegação. Não há prazo adicional. Fechar a aba normalmente encerra a sessão. A restauração do navegador pode recuperá-la. Abas independentes são isoladas. Duplicar a aba ou abrir outra com vínculo à original pode copiar o registro inicial. Depois, as cópias evoluem separadamente.
- Sem JavaScript ou com armazenamento bloqueado, o site continua funcional sem garantia de atribuição. O cookie de segurança não substitui o armazenamento das UTMs.

Execute `node --test tests/utm.test.mjs`. Para validar com `npm run dev`, abra `http://localhost:3000/?utm_source=instagram&utm_medium=social&utm_campaign=metas2027` em uma aba independente. Confira a chave em Application → Session Storage no DevTools. Navegue até o cadastro e o painel, recarregue e volte à página inicial com outra campanha. O registro deve permanecer igual. Em outra aba independente, abra a raiz sem parâmetros para conferir a origem direta.
