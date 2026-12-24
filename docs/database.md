# Banco de dados da MetaCerta

A [migração inicial](../supabase/migrations/20261222000100_database_setup.sql) é transacional. O painel e os detalhes consultam `public.goals` com a sessão da requisição e as políticas RLS.

## Modelo

```mermaid
erDiagram
    AUTH_USERS ||--o{ GOALS : possui
    GOALS ||--o{ TRANSACTIONS : recebe
    GOALS ||--o| CONVERSIONS : origina
    VISITS ||--o{ CONVERSIONS : atribui
    AUTH_USERS {
        uuid id PK
    }
    GOALS {
        uuid id PK
        uuid user_id FK
        text name
        bigint target_amount_cents
        date deadline
        text category
        timestamptz created_at
        timestamptz updated_at
    }
    TRANSACTIONS {
        uuid id PK
        uuid goal_id FK
        bigint amount_cents
        text description
        date occurred_on
        timestamptz created_at
    }
    VISITS {
        uuid id PK
        timestamptz visited_at
        text utm_source
        text utm_medium
        text utm_campaign
        text utm_content
        text utm_term
    }
    CONVERSIONS {
        uuid goal_id PK, FK
        uuid visit_id FK
        timestamptz converted_at
    }
```

A chave primária (PK) identifica uma linha. A chave estrangeira (FK) exige uma linha existente na tabela de destino. Os UUIDs são gerados pelo banco. O Supabase gerencia `auth.users`.

- **goals** contém proprietário, nome, objetivo, data limite e categoria. Nome e categoria exigem conteúdo. A data é finita e pode estar no passado para representar metas vencidas. Um gatilho renova `updated_at` ao editar a meta. Inserir um aporte não edita a meta.
- **transactions** guarda aportes com valor positivo e descrição opcional. O dono é obtido pela meta. As datas de criação e de eventos usam instantes com fuso. Índices por proprietário ou meta e data decrescente atendem às listagens recentes.
- **visits** tem horário e parâmetros opcionais de origem, mídia, campanha, conteúdo e termo. Não guarda IP, e-mail ou identificação do dispositivo.
- **conversions** liga uma visita à meta criada. A própria meta é a PK, portanto uma visita pode converter várias metas, mas uma meta só conta uma vez. O índice por visita facilita a consulta. O registro ocorre depois da confirmação da meta e trata conflito pela chave da meta. Essa unicidade não deduplica duas metas distintas.

Todas as FKs usam `ON DELETE CASCADE`. Excluir uma conta remove suas metas. Excluir uma meta remove seus aportes e sua conversão. Excluir uma visita remove suas conversões, preservando as metas. Assim, excluir metas ou visitas altera o histórico de conversões. Sair da sessão não exclui a conta.

## Data do aporte

O projeto existente já recebeu a migração inicial. Execute somente [20261222000200_transaction_date.sql](../supabase/migrations/20261222000200_transaction_date.sql) uma vez no SQL Editor do projeto correto. Em uma instalação nova, aplique primeiro a migração inicial. Cole o arquivo completo, de BEGIN a COMMIT. Confira em Table Editor se transactions possui occurred_on do tipo date, obrigatório. Em caso de falha, confira o erro e reverta uma transação ainda aberta antes de prosseguir.

A migração foi aplicada manualmente no Supabase da MetaCerta. Não a reaplique nesse projeto. `created_at` preserva o instante de cadastro. `occurred_on` é o dia informado para a economia, mesmo que anterior ao cadastro. Registros antigos recebem o dia da criação em São Paulo. Inserções sem data usam o dia atual nesse fuso. A restrição compara a data informada com a data de criação em São Paulo, de modo que o limite permaneça fixo para cada registro. A única nova permissão de authenticated é inserir a data.

A seção expansível e a Server Action usam validateContribution de src/lib/goals.ts. O valor precisa ser positivo, em centavos seguros, a descrição aceita até 200 caracteres e a data precisa existir e não ultrapassar o dia atual em São Paulo. A ação usa a sessão atual e envia o UUID da meta. A política own_transactions exige uma meta existente do proprietário. Após receber o ID da movimentação, a ação invalida os detalhes e o painel. A nova leitura recalcula os valores via calculateSavings sem limitar o acumulado ao objetivo.

## Dinheiro

R$ 10,35 corresponde a 1035 centavos. Cada campo aceita de 1 a 9.007.199.254.740.991 centavos, o máximo inteiro seguro do tipo Number. Em `src/lib/supabase/goals.ts`, o servidor consulta `goal_id` e `amount_cents` de transactions em páginas ordenadas por id, sob a mesma sessão e RLS das metas. O painel agrupa os aportes por meta em memória. Nos detalhes, a consulta filtra pelo UUID solicitado. Falhas na leitura impedem a estimativa para evitar tratar um saldo desconhecido como zero.

Cada aporte é convertido para BigInt antes da soma. A soma pode exceder o limite individual. Só o restante e a parcela, limitados pelo objetivo, voltam para Number. O servidor recalcula a [estimativa mensal](../README.md#economia-mensal) a cada leitura, sem gravar saldo ou parcela na meta.

## Identidade e autorização

Em `.env.local`, use `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` disponíveis em Connect no projeto. Ambas são públicas no navegador. Reinicie o servidor após mudanças e refaça o build para atualizar valores embutidos.

O cliente de navegador compartilha cookies com o de servidor por meio de @supabase/ssr. No servidor crie um cliente por requisição. O proxy chama getClaims para validar ou renovar tokens existentes e propaga cookies e cabeçalhos de cache. Futuras páginas personalizadas devem ser dinâmicas e não compartilhar cache entre usuários.

Ao enviar um formulário válido, o navegador aguarda `ensureVisitor()`. A função reaproveita a sessão local e compartilha chamadas simultâneas na mesma página. Sem sessão, solicita login anônimo. Abrir o painel não cria contas. A Server Action repete a validação, usa getClaims para verificar a identidade e envia apenas nome, categoria, valor em centavos e prazo. O banco define o proprietário.

Sem login, o papel anon não tem privilégios financeiros. Após login anônimo o usuário recebe um UUID e usa authenticated. O banco preenche user_id com auth.uid() do token e não concede escrita nessa coluna. RLS restringe linhas visíveis e alterações ao dono. A política de aportes verifica a propriedade da meta também na inserção. Os privilégios por coluna impedem transferir uma movimentação entre metas.

Mantenha metacerta_private fora dos esquemas expostos pela Data API. Visitas e conversões têm RLS sem políticas públicas e permissões revogadas. As operações de analytics passam por funções restritas.

Perder cookies, trocar de dispositivo ou encerrar a sessão pode impedir a recuperação dos dados sem vincular uma identidade permanente. Antes de abrir ao público, integrar CAPTCHA ou Turnstile com envio do token no login, revisar limites de requisições, monitorar abuso e definir retenção e limpeza de contas inativas considerando as cascatas.

## Validação remota da Issue #3 em 22/12/2026

A migração inicial foi aplicada manualmente pelo SQL Editor do Supabase e o login anônimo foi habilitado no painel. A validação usou a chave publicável e não reaplicou o SQL. O comando `node --env-file=.env.local tests/supabase.test.mjs --write` concluiu três testes, sem falhas nem testes ignorados.

| Cenário | Resultado observado |
| --- | --- |
| Supabase Auth | HTTP 200 e login anônimo habilitado |
| Sessões | Dois usuários anônimos distintos. Uma nova instância com os mesmos cookies recuperou a identidade A |
| Sem sessão | Leitura de goals e transactions recusada com 42501 |
| Proprietário | Inserção e consulta de uma meta de 10.000 centavos e um aporte vinculado de 500 centavos |
| Limites | Ambas as tabelas rejeitaram -1, zero e 9.007.199.254.740.992 centavos com 23514 |
| Relacionamento | Aporte sem meta existente recusado com 42501 pela RLS antes de verificar diretamente a chave estrangeira |
| Isolamento | B não leu, alterou nem excluiu os registros de A. A confirmou os dados intactos. Aporte de B na meta de A recusado com 42501 |
| Analytics | A Data API recusou o esquema de visits e conversions com PGRST106, tanto sem sessão quanto com login anônimo |
| Limpeza | Exclusão da meta de teste e contagem de zero metas e aportes visíveis para A |

A RLS também oculta aportes sem meta visível. A contagem usa a sessão do proprietário e não verifica isoladamente a cascata física. Os UUIDs para remover as duas contas em Authentication → Users foram comunicados separadamente.

## Aplicação em um novo ambiente

1. Confira o projeto de destino e revise o SQL completo. Prefira um projeto de teste vazio. Se já houver tabelas homônimas, interrompa e compare o esquema.
2. No SQL Editor, abra New query e execute cada arquivo de supabase/migrations em ordem de nome, uma vez por arquivo. Em caso de erro, confira a transação e use ROLLBACK se ainda estiver aberta. A execução manual não registra o histórico da CLI. Reconcilie o histórico antes de adotar db push.
3. Em Table Editor, confira goals e transactions, as FKs e as políticas RLS. Em Data API, mantenha apenas os esquemas necessários expostos, sem metacerta_private.
4. Em Authentication → Sign In / Providers, habilite Allow anonymous sign-ins e salve no ambiente de teste. Confira a configuração pelo teste de conexão.
5. Na raiz, com Node 24 ou superior, execute o primeiro comando para leitura. Use o segundo somente no ambiente de teste já configurado.

```sh
node --env-file=.env.local tests/supabase.test.mjs
node --env-file=.env.local tests/supabase.test.mjs --write
```

O teste com escrita cria duas identidades fictícias com cookies separados, restaura a sessão e verifica operações permitidas e proibidas. Ele tenta remover as metas do primeiro usuário ao terminar. As contas anônimas permanecem no Auth. Confira em Authentication → Users e remova apenas as contas de teste identificadas com segurança no projeto isolado. Não use credenciais administrativas nos testes. Se CAPTCHA estiver ativo, o teste automatizado de escrita precisará de integração com o desafio.

Referências oficiais do Supabase sobre [SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [login anônimo](https://supabase.com/docs/guides/auth/auth-anonymous) e [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Histórico de movimentações

Em `/metas/[id]`, a página valida o UUID e só renderiza o histórico após encontrar a meta na sessão atual. O React reutiliza o cliente autenticado durante a requisição. A política RLS de `transactions` verifica a propriedade da meta vinculada por `goal_id → goals.id`. O filtro por UUID restringe a consulta a essa meta. A chave pública não concede privilégios administrativos.

`readTransactions` busca id, descrição, valor em centavos e data da movimentação. A ordem decrescente usa primeiro `occurred_on` (dia informado, exibido sem conversão de fuso), depois `created_at` (instante do cadastro) e finalmente o UUID para desempatar. A contagem exata acompanha a mesma resposta. Cada página usa um intervalo inclusivo de dez linhas, por exemplo 10 a 19 em `?pagina=2`. Uma resposta incompleta ou com erro oferece nova tentativa. Uma página fora do intervalo oferece retorno ao início.

Após a gravação, a Server Action existente revalida os detalhes e o painel. O saldo continua considerando todos os aportes. O histórico mantém a página atual e cada novo aporte aparece na página correspondente à sua data. Inserções entre consultas podem deslocar registros entre páginas.

### Validação do histórico

Com o Supabase configurado em `.env.local`, execute na raiz:

```sh
node --env-file=.env.local --test tests/*.test.mjs
node --env-file=.env.local tests/supabase.test.mjs --write
npm run lint
npm run typecheck
npm run build
git diff --check
```

O teste com `--write` cria duas contas anônimas e limpa os registros financeiros de teste. As contas permanecem no Auth. O teste de histórico simula respostas da API para conferir paginação e falhas.

Com `npm run dev`, abra uma meta vazia. Registre dois aportes no mesmo dia, um sem descrição, e outro com data anterior. Confira o saldo, o valor restante e a economia mensal antes de recarregar. Verifique a ordem após recarregar e navegue entre páginas ao ultrapassar dez registros. Repita em largura de celular e confira que outra sessão não vê a meta.

## Progresso das metas

O painel e os detalhes usam o mesmo `GoalCard`. A função `calculateProgress` em `src/lib/savings.ts` recebe o saldo de todos os aportes e o objetivo em centavos. O histórico paginado não limita esse saldo. A revalidação existente após o aporte atualiza as duas telas sem consulta adicional para o percentual e sem armazená-lo no banco.

O percentual equivale a (acumulado ÷ objetivo) × 100. Para obter duas casas decimais, multiplicamos o saldo por 10.000, somamos metade do objetivo e dividimos pelo objetivo com aritmética inteira em `BigInt`. Isso arredonda para o centésimo de ponto percentual mais próximo. Só o resultado limitado é convertido para `number`. Objetivos não positivos ou fora dos inteiros seguros e saldos negativos geram `RangeError`.

Enquanto faltar pelo menos um centavo, o máximo exibido é 99,99%. Ao atingir o objetivo, a barra marca 100% e os valores restante e mensal ficam zerados, inclusive após o prazo. O excedente é a diferença positiva entre saldo e objetivo. Metas vencidas incompletas mantêm o progresso e o valor restante, sem projeção mensal.

A barra usa `role="progressbar"`, nome da meta, limites 0 e 100, valor numérico e percentual em português. O texto visível comunica o progresso sem depender de cor ou animação.

Execute `node --test tests/progress.test.mjs tests/savings.test.mjs` para verificar os percentuais, o arredondamento, os limites numéricos e a situação em relação ao prazo. Para reproduzir no navegador, crie uma meta de R$ 35.000 e registre aportes de R$ 20.250, R$ 14.750 e R$ 2.000. Confira 57,86%, conclusão e excedente nas duas telas.

## Visitas e conversoes

A [migração de analytics](../supabase/migrations/20261222000300_analytics.sql) requer as tabelas da migração inicial. Revise o SQL antes de aplicar. O painel público fica em `/analytics`. Até a migração estar disponível, ele pode exibir erro de consulta.

### Autorização de escrita

A [migração de segurança](../supabase/migrations/20261223000100_secure_analytics.sql) remove as duas assinaturas de escrita antigas. Apenas `service_role` executa as novas. Os auxiliares de limite são privados e a tabela de contadores possui RLS sem políticas públicas. A função agregada existente continua legível por visitantes.

O módulo `analytics-writer.ts` é exclusivo do servidor. Usa um cliente separado, sem cookies de autenticação do Supabase. A chave secreta tem poderes amplos e só deve ser configurada em ambientes confiáveis. O servidor emite um cookie de sessão aleatório HttpOnly e SameSite=Lax, com Secure e prefixo __Host- em produção. Use HTTPS em produção e localhost ao testar o build local. A aba mantém o UUID. O HMAC vincula esse UUID ao cookie sem guardar o cookie no banco. A prova gravada na primeira visita não é substituída em conflitos. Conhecer o UUID sozinho não basta para converter. Perder o cookie, trocar o segredo ou abrir simultaneamente duas primeiras abas pode impedir a atribuição. As visitas antigas sem vínculo continuam nos totais, mas não podem receber novas conversões.

A chave de limitação usa outro domínio de HMAC e muda a cada hora. Na Vercel utiliza o IP do cabeçalho da plataforma x-vercel-forwarded-for. O IP bruto não é persistido pelo código de analytics. A chave temporária é um identificador pseudônimo e merece proteção. Sem IP válido na Vercel a escrita é recusada. Fora da Vercel o limite é compartilhado por toda a instância lógica da aplicação, sem confiar em cabeçalhos enviados pelo visitante.

Os contadores de janela fixa ficam no PostgreSQL. Por minuto, são permitidas até 12 tentativas de visita e 30 de conversão por origem de rede, com teto global de 240 por operação. As tentativas idempotentes também contam. Os contadores com mais de cinco minutos são removidos em lotes nas próximas chamadas. Sem tráfego podem permanecer até a próxima operação. Compartilhar IP pode afetar usuários legítimos. Limites por janela permitem rajadas na virada do minuto. Não impedem todo tráfego automatizado nem protegem contra consumo de requisições antes do banco. O teto global pode ser atingido por tráfego distribuído.

### Atribuição

1. Na landing page, o navegador reutiliza a primeira origem da aba e guarda um UUID v4 em `metacerta:visit:v2` no sessionStorage. Após a confirmação do servidor, guarda o mesmo UUID em `metacerta:visit-confirmed:v2` para evitar reenvios ao voltar para a página. A sessão dura enquanto esse armazenamento existir. Abas duplicadas ou restauradas podem herdar o mesmo UUID. Contamos sessões da página inicial, não pessoas únicas.
2. A ação de servidor revalida as cinco UTMs. A função `record_visit` valida o UUID e os campos e usa o horário do banco. Uma recarga ou nova tentativa com o mesmo ID não altera a origem. Uma visita sem UTMs válidas é direta. Uma campanha sem fonte reconhecida entra em Outros. A visita não exige login.
3. O formulário apenas lê o UUID. Depois de confirmar a inserção da meta, a ação agenda `record_conversion` com `after`. A conta proprietária vem da inserção autenticada sob RLS. A função confere esse proprietário no banco, a existência da visita e o vínculo com o navegador. O conflito pela chave da meta preserva a primeira atribuição. Sem visita não se cria uma artificial.
4. A visita tem uma repetição após 600 ms. Recusas definitivas de conversão interrompem o envio. Em falhas transitórias, a conversão tem até três tentativas com pausas de 400 e 1.200 ms. Assim, uma visita atrasada ainda pode ser associada. Não há fila durável. Falhas prolongadas, interrupção do servidor, bloqueio de JavaScript ou armazenamento podem causar perdas. Uma meta permanece válida mesmo sem conversão.

Se as tentativas de conversão terminarem sem confirmação, o servidor registra um aviso sem identificadores. Interrupções antes de executar o callback ainda podem passar despercebidas. Ao limpar visitas de teste no banco, encerre também a aba de teste ou remova as chaves de sessão correspondentes.

### Métricas públicas

`analytics_summary` agrupa primeiro por UUID da visita, incluindo sessões sem metas. Por canal, conta visitas, visitas com ao menos uma conversão e soma as metas atribuídas. O painel soma essas contagens e divide visitas convertidas por visitas totais, com 0% quando o denominador é zero. Cinco visitas com duas convertidas e três metas dão 40%. A exclusão de metas pode reduzir a contagem histórica por causa das chaves estrangeiras existentes.

Os nomes públicos são Instagram, Google, WhatsApp, Direto e Outros. O painel não retorna UTMs livres, UUIDs nem valores financeiros. As funções usam nomes qualificados e caminho de pesquisa vazio. O esquema privado continua fora da API, com RLS e sem permissões diretas. Use apenas identificadores públicos de campanha. Os filtros não detectam toda informação pessoal possível.

Um bot ainda pode iniciar visitas próprias, informar campanhas falsas e criar metas próprias. O vínculo não identifica pessoas. As cotas de analytics não restringem diretamente a API financeira ou o Auth. Verifique o limite de logins anônimos no Supabase Auth, mantenha inicialmente 30 por IP/hora e acompanhe respostas 429. Antes de ativar CAPTCHA, integre o token do desafio ao signInAnonymously e valide o fluxo completo. Ativar a exigência apenas no Supabase impede o cadastro atual. Referências: https://supabase.com/docs/guides/auth/auth-anonymous e https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for.

### Validação

Execute `node --test tests/analytics.test.mjs tests/utm.test.mjs` para os testes isolados. O arquivo `tests/analytics-security.sql` exercita permissões, limites e agregações em uma transação revertida. Execute-o somente em PostgreSQL descartável vazio com os papéis e o esquema Auth disponíveis. Para a integração, use uma base descartável com as migrações aplicadas e não a base definitiva. Comece com o painel vazio. Abra cinco abas independentes sem vínculo entre elas, com e sem UTMs. Recarregue uma aba, crie duas metas nela e uma em outra. Confira os totais 5, 2, 3 e 40%. Verifique também a repetição de conversão, a recusa de uma meta de outra sessão autenticada e o bloqueio das tabelas privadas. Descarte o ambiente de teste ao terminar.

## Evolução do produto

A migração [20261224000100_goal_preferences.sql](../supabase/migrations/20261224000100_goal_preferences.sql) deve ser revisada e autorizada antes da execução manual no SQL Editor. A versão exige as migrações anteriores. Execute o arquivo completo uma vez. Ela inicializa metas existentes sem estrela, com prioridade média e ícone e cor da categoria. Não altera os valores financeiros ou donos. Mantém as políticas de RLS e amplia os privilégios de coluna do papel authenticated para os campos previstos.

O histórico pode ser corrigido até a data atual em São Paulo, inclusive após a criação do aporte. Uma função de gatilho recusa datas futuras. A combinação de meta e request_id impede duas inserções do mesmo envio. Registros anteriores não recebem chave artificial. O esquema atualizado é obrigatório. A aplicação não repete a inserção sem a chave se houver falha. Não repita envios se houver dúvida sobre o resultado.

Nos detalhes, a meta, o saldo e o histórico são consultados em paralelo, filtrados pelo mesmo UUID e sujeitos à RLS da mesma sessão. A página só exibe o histórico após confirmar o acesso à meta. O histórico pode falhar isoladamente sem que o saldo seja tratado como zero.

Uma exclusão de meta apaga os respectivos aportes e a conversão por cascata, preservando visitas. Consequentemente, a quantidade de metas atribuídas pode cair. Se era a única conversão da visita, também cai a quantidade de visitas convertidas. Edições e exclusões de aportes não modificam o funil. Os gráficos e as conquistas refletem o estado corrigido, sem snapshots históricos.

### Configurar códigos de e-mail

**Validação de 24/12/2026.** Cadastro, reenvio de confirmação, recuperação, troca de senha e vinculação da conta anônima foram validados com o Supabase remoto. A vinculação preservou o UUID e os registros financeiros no Chrome e no Edge. Manter o modelo mínimo de Reset password com `{{ .Token }}` que entregou o código. A causa do envio anterior do modelo padrão com link não foi confirmada.

**Limitações.** Um código inválido foi recusado. A expiração natural de um código válido após o prazo configurado ainda não foi testada. Para verificar, usar uma conta de teste, aguardar o prazo inteiro sem solicitar outro envio e confirmar que o código antigo é recusado sem criar sessão. O acesso em dois navegadores foi testado no mesmo computador. Faltam a verificação em outro dispositivo físico e a avaliação da capacidade do SMTP em volume de produção.

1. Em Authentication, mantenha o provedor Email, a confirmação de e-mail e o login anônimo habilitados. Para vincular e-mail com senha não é preciso ativar OAuth.
2. Em Authentication → Email Templates, revise **Confirm signup**, **Change email address** e **Reset password**. Inclua em cada mensagem o código do Supabase com o trecho HTML abaixo. A interface de conta aceita código digitado na tela onde o envio foi solicitado. Use texto adequado para cada finalidade. Não envie códigos ao suporte.
3. Para validar em outro dispositivo, abra uma sessão sem usuário em /conta, peça recuperação, informe o código recebido e escolha outra senha. Confira o mesmo UUID e as mesmas metas. Teste também uma conta distinta, endereço já utilizado, códigos expirados e saída. Use HTTPS fora de localhost. Respeite limites de envio e use um destinatário de teste permitido pelo provedor.
4. Em uma base descartável vazia, rode as migrações e execute [product-security.sql](../tests/product-security.sql) e [analytics-security.sql](../tests/analytics-security.sql) separadamente. Os scripts assumem um ambiente de teste e fazem rollback. Não os execute no projeto de produção.

```html
<p>Digite este código na tela do MetaCerta:</p>
<p><strong>{{ .Token }}</strong></p>
<p>Se não foi você, ignore esta mensagem.</p>
```

O cliente usa signUp apenas sem sessão. Na sessão anônima, updateUser inicia a vinculação e verifyOtp confirma email_change antes da senha. Não há rotina de migração entre identidades. A senha é tratada diretamente pela biblioteca do Supabase Auth. O nome de exibição em user_metadata não concede permissões. Referências oficiais sobre [conversão anônima](https://supabase.com/docs/guides/auth/auth-anonymous/convert), [modelos de e-mail](https://supabase.com/docs/guides/auth/auth-email-templates) e [confirmação OTP](https://supabase.com/docs/reference/javascript/auth-verifyotp).
