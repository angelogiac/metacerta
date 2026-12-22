# MetaCerta

Aplicação web para acompanhamento de metas financeiras. Cadastre uma meta em `/metas/nova` e consulte suas metas em `/dashboard`. Use o mesmo navegador e preserve os cookies para manter o acesso anônimo. O progresso começa em zero. Aportes e cálculos ainda estão indisponíveis.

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
