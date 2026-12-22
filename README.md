# MetaCerta

Aplicação web para acompanhamento de metas financeiras. Nesta etapa, a página inicial é provisória e serve para verificar a configuração do projeto.

## Execução local

Use o Node.js 24 LTS com npm. Confira a instalação com `node -v` e `npm -v`.

Na pasta que contém o arquivo `package.json`, execute os comandos abaixo.

```sh
npm ci
npm run dev
```

O primeiro comando instala as versões registradas no `package-lock.json`. O segundo inicia o servidor de desenvolvimento.

Abra [localhost:3000](http://localhost:3000) ou o endereço indicado pelo terminal. A página deve mostrar “MetaCerta” e “Aplicação em desenvolvimento.”. Para encerrar o servidor, pressione Ctrl+C.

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
