# MetaCerta

**Grandes objetivos começam com um plano.**

Aplicação web de planejamento financeiro pessoal, desenvolvida para o desafio técnico Full Stack Júnior da Simpla Invest. O MetaCerta transforma objetivos financeiros em metas com prazo, acompanha o dinheiro já guardado e simula como distribuir a economia mensal entre diferentes objetivos.

**[Acesse a aplicação publicada](https://metacerta-pied.vercel.app/)** · [Documentação do banco](docs/database.md) · [Regras do planejador](docs/planejador.md)

## Funcionalidades

- **Conta:** cadastro, confirmação de e-mail por código, login, redefinição de senha e perfil.
- **Metas:** criação, edição e exclusão, categorias, prioridades, favoritos, ícones e cores.
- **Aportes:** registro, edição e exclusão de movimentações, histórico paginado e atualização automática dos saldos.
- **Painel:** indicadores de economia, valor restante, progresso e economia mensal necessária; busca, filtros combinados e ordenação.
- **Planejador inteligente:** simulação de aportes mensais e previsão de conclusão, comparada com o prazo de cada meta.
- **Experiência:** landing page responsiva, temas claro e escuro, preferência do sistema, estados de carregamento, erro e vazio.
- **Marketing e analytics:** captura de UTMs, visitas, conversões e taxa de conversão agregada por canal, em `/analytics`.

O sistema registra economias informadas pelo usuário. Não movimenta dinheiro, conecta contas bancárias nem promete rendimentos.

## Diferencial: Planejador Inteligente

O usuário informa quanto consegue guardar por mês, seleciona as metas e escolhe como deseja distribuir o orçamento. Os resultados são atualizados ao interagir com os controles.

| Estratégia | Como funciona |
| --- | --- |
| Equilibrada | Divide igualmente entre as metas selecionadas e pendentes. |
| Prioridades primeiro | Distribui proporcionalmente aos pesos 3, 2 e 1 para prioridade alta, média e baixa. |
| Prazos primeiro | Favorece as metas com menor prazo restante; o peso é inversamente proporcional aos meses restantes, com mínimo de um mês no denominador. |

Por exemplo, com R$ 15.000 disponíveis e uma meta de cada prioridade, a distribuição inicial será R$ 7.500, R$ 5.000 e R$ 2.500, desde que cada meta tenha saldo suficiente. Quando uma meta é concluída, a sobra é redistribuída, inclusive no mesmo mês. As parcelas dos meses seguintes podem mudar.

A simulação utiliza centavos inteiros, compara o mês estimado com o prazo original e não grava aportes reais. É um algoritmo determinístico, não uma integração com um modelo de IA. Veja [as regras e casos-limite do planejador](docs/planejador.md).

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript |
| Estilização | Tailwind CSS, CSS Modules, Geist, Lucide React |
| Backend | Next.js Server Components e Server Actions |
| Banco | Supabase / PostgreSQL |
| Autenticação | Supabase Auth, cookies de sessão com `@supabase/ssr` |
| Testes e qualidade | Node.js Test Runner, ESLint, TypeScript |
| Versionamento e publicação | Git, GitHub, Vercel |

## Arquitetura

```mermaid
flowchart TD
    U[Usuário] --> L[Landing page e interface React]
    L --> A[Next.js: rotas e Server Actions]
    A --> AU[Supabase Auth]
    A --> DB[(PostgreSQL com RLS)]
    DB --> A
    A --> P[Planejador: simulação no navegador]
    L --> M[Captura de UTMs]
    M --> W[Escrita de analytics no servidor]
    W --> DB
    DB --> R[Painel de métricas agregadas]
```

### Rotas principais

| Rota | Finalidade |
| --- | --- |
| `/` | Apresentação pública |
| `/conta` | Cadastro, login, perfil e recuperação de acesso |
| `/dashboard` | Painel de metas |
| `/metas/nova` | Cadastro de uma meta |
| `/metas/[id]` | Detalhes e histórico de aportes |
| `/planejador` | Simulação do orçamento mensal |
| `/analytics` | Métricas públicas agregadas de visitas e conversões |

As rotas financeiras exigem uma conta permanente confirmada. O visitante não precisa de uma conta para conhecer o produto.

### Estrutura do repositório

```text
src/
  app/          Rotas, páginas e ações de servidor
  components/   Componentes reutilizáveis e formulários
  lib/          Regras financeiras, planejador, analytics e integração Supabase
  proxy.ts      Gestão de sessão na fronteira da aplicação
supabase/
  migrations/   Seis migrações SQL versionadas
tests/          Testes de regras, integração e segurança
docs/           Documentação técnica complementar
```

## Regras de negócio e decisões técnicas

- **Dinheiro em centavos:** objetivos e aportes usam valores inteiros; somas e cálculos intermediários utilizam `BigInt`, evitando imprecisões monetárias de ponto flutuante.
- **Economia mensal:** valor restante dividido pelas oportunidades mensais até o prazo, com arredondamento para cima. A meta concluída tem restante zero; uma meta vencida e incompleta não exibe estimativa mensal convencional.
- **Dados persistentes:** o saldo é derivado dos aportes reais; previsões e progresso não são tratados como movimentações.
- **Segurança:** a sessão autenticada e as políticas de segurança por linha (RLS) restringem o acesso de cada usuário às próprias metas e aportes. Chaves administrativas ficam no servidor, separadas das públicas.
- **Analytics:** UTMs são capturadas na entrada da landing page; a conversão associa uma visita à criação de meta. Os indicadores contam sessões, não pessoas únicas. O painel público apresenta apenas métricas agregadas.
- **Desempenho:** landing page estática, consultas financeiras sem recarregamentos redundantes, estados de carregamento e tratamento de falhas. A simulação ocorre no navegador, sem consultas remotas a cada interação.

Para detalhes sobre relacionamentos, permissões, migrações e métricas, consulte [Banco de dados](docs/database.md).

## Como executar localmente

Pré-requisitos: Node.js 24 LTS, npm e um projeto Supabase.

```sh
git clone https://github.com/angelogiac/metacerta.git
cd metacerta
npm ci
```

1. Copie o arquivo `.env.example` para `.env.local` e configure as variáveis abaixo.
2. Em um projeto Supabase **novo**, revise e aplique as seis migrações de `supabase/migrations` em ordem. Não reaplique arquivos já executados. O build não altera o banco.
3. Habilite autenticação por e-mail com confirmação, mantenha novos cadastros anônimos desativados e configure os templates com códigos OTP e um SMTP apropriado. Consulte [a preparação do banco e dos e-mails](docs/database.md).
4. Inicie a aplicação:

```sh
npm run dev
```

Abra [localhost:3000](http://localhost:3000).

### Variáveis de ambiente

| Nome | Finalidade |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL pública do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública para autenticação e consultas autorizadas |
| `SUPABASE_SECRET_KEY` | Segredo exclusivo do servidor para escrita de analytics |
| `ANALYTICS_HMAC_KEY` | Segredo independente para vincular e limitar operações de analytics |
| `METACERTA_DEV_HOST` | Opcional: hostname confiável para desenvolvimento local |

Use `.env.example` como referência. Nunca versione `.env.local` ou exponha as chaves secretas no navegador. Sem as duas variáveis de servidor, a escrita de analytics fica desativada. Para produção, configure as quatro primeiras no ambiente da Vercel e utilize HTTPS.

## Qualidade e validação

```sh
npm run lint
npm run typecheck
npm run build
node --env-file=.env.local --test tests/*.test.mjs
```

Resultados relatados para a versão funcional homologada no [PR #27](https://github.com/angelogiac/metacerta/pull/27): **90 testes aprovados**, incluindo 18 do planejador, nenhuma falha e um teste de integração de escrita remota mantido desativado. Lint, typecheck e build de produção aprovados. Os testes SQL de segurança foram executados em banco isolado.

O deploy de produção foi concluído e o autor validou manualmente cadastro, login, contas por e-mail, criação e edição, além do acesso pelo computador e celular. Esses testes não equivalem a uma auditoria de segurança completa.

Os testes que gravam dados devem ser executados exclusivamente em um ambiente descartável, com contas próprias de teste e autorização explícita. Veja [Banco de dados](docs/database.md).

## Limites e próximos passos

Esta entrega é uma aplicação demonstrativa. Para utilização em escala, recomenda-se revisar a capacidade de envio do SMTP, proteção contra abuso, acessibilidade, monitoramento e rotinas de operação. As projeções não consideram juros ou inflação, e não representam garantia de conclusão.

## Demonstração sugerida

1. Acesse a landing page e crie ou entre em uma conta.
2. Cadastre uma meta com objetivo e prazo.
3. Registre um aporte e confira o progresso.
4. Cadastre uma segunda meta e abra o Planejador Inteligente.
5. Ajuste o orçamento mensal e alterne entre as três estratégias.
6. Consulte `/analytics` para conhecer o diferencial de marketing e conversão.

## Autor

Angelo Giacomini — estudante de Engenharia de Software, projeto desenvolvido com apoio de ferramentas de IA para o desafio técnico da Simpla Invest.
