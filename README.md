# Grupo Espírita União

Site institucional do GEU em Capanema, Pará. A raiz do repositório contém o frontend Next.js para a Vercel. O projeto Strapi 5 em `cms/` oferece um painel editorial separado.

## Rodar o site

Use Node.js 24.

```sh
npm ci
npm run dev
```

Abra `http://localhost:3000`. Sem variáveis do CMS, o site usa os conteúdos publicados de `content/acervo.json`. O acervo contém páginas, leituras, livros, projetos e álbuns. O importador também conserva o rascunho que já existia no Git.

## Painel editorial

```sh
cd cms
npm ci
npm run setup:local
npm run import:archive
npm run dev
```

Abra `http://127.0.0.1:1337/admin` e registre o primeiro administrador. O ambiente local usa SQLite. O importador pode ser repetido com o CMS parado e preserva registros que já existem no banco.

No painel, crie um token **Custom** em **Settings → API Tokens** e conceda somente a ação `find` às sete APIs editoriais (artigos, páginas, livros, projetos, álbuns, palestras e identidade). Selecione uma validade e armazene o valor como segredo no servidor do frontend.

Na raiz do repositório, copie `.env.example` para `.env.local` e preencha:

```dotenv
STRAPI_URL=http://127.0.0.1:1337
STRAPI_API_TOKEN=
```

Reinicie o frontend. Com o Strapi configurado, o site lê os registros publicados dele. As edições podem demorar até alguns minutos para aparecer por causa do cache de leitura. Em **Identidade e página inicial**, a equipe pode editar título, texto, foto, legenda, paleta e canais de contato. Os conteúdos têm rascunho e publicação separada, mídia e campos de SEO.

## Mostrar palestras do Canva

1. No Canva, abra um design autorizado para divulgação pública e vá a **Compartilhar → Ver tudo → Incorporar**.
2. Copie a URL HTTPS de visualização do design. Se o Canva oferecer código HTML, copie só o valor de `src` do iframe.
3. No Strapi, crie uma **Palestra**. Preencha título, slug, descrição, URL do Canva e formato. É possível incluir capa, data, palestrante e material de apoio.
4. Publique no painel e abra `/palestras/<slug>`. O público pode carregar os slides, usar tela cheia quando o navegador oferecer esse recurso ou abrir o design no Canva.

Veja a [ajuda oficial sobre incorporação](https://www.canva.com/pt_br/help/embed-designs/). Ao usar a opção **Incorporar**, o Canva torna o design público. Use a legenda e o material de apoio para que o tema também possa ser acompanhado por quem não optar por abrir o iframe.

## Arquitetura

| Diretório | Responsabilidade |
| --- | --- |
| `src/domain` | Tipos e regras do conteúdo editorial, navegação e origem dos links e mídias. |
| `src/application` | Consultas e casos de uso do site por meio da porta `EditorialRepository`. |
| `src/adapters/content` | Leitura do acervo local ou da API REST do Strapi, mapeada para o domínio. |
| `src/config` | Composição do adaptador e configuração do processo. |
| `src/app`, `src/components` | Adaptador web, rotas públicas, visual e componentes de interação. |
| `cms` | Conteúdo editorial, autenticação, papéis, banco de dados e biblioteca de mídia do Strapi. |

O domínio e os casos de uso independem de Next.js e Strapi. O endereço de publicação permanece definido no frontend. As URLs anteriores dos conteúdos seguem acessíveis pelos mesmos slugs.

## Produção e migração

1. Mantenha o projeto web da Vercel vinculado à raiz com Node.js 24. Prepare o Strapi como serviço separado com HTTPS, PostgreSQL e armazenamento persistente para `cms/public/uploads`. Confira as [instruções de implantação do Strapi](https://docs.strapi.io/cms/deployment).
2. Configure `cms/.env.example` como referência para as variáveis do serviço e guarde os valores no gerenciador de segredos. Use `DATABASE_CLIENT=postgres`, `DATABASE_URL` e `PUBLIC_URL` com a origem HTTPS do CMS. Para certificados de banco emitidos por uma CA privada, informe a CA em `DATABASE_CA`. Se o serviço estiver atrás de um proxy, configure `TRUST_PROXY` e `TRUSTED_PROXY_CIDRS` conforme o guia de segurança. Preserve o banco, as chaves e os arquivos de mídia entre versões.
3. Com o serviço em preparação, configure as chaves editoriais seguindo o [guia de segurança](security/README.md). Rode `npm ci`, `npm run import:archive` e `npm run build` em `cms/` no checkout completo, de modo que `content/` esteja disponível ao importador. Em uma instalação anterior, execute a migração de criptografia descrita no guia. Suba o serviço com `npm run start`, registre o primeiro administrador e dê a cada pessoa uma conta e o papel editorial de que precisa.
4. Adicione `STRAPI_URL` e `STRAPI_API_TOKEN` às variáveis do projeto web, primeiro no ambiente Preview da Vercel. Valide a publicação e despublicação de uma palestra, a galeria, os links de doação e o acesso administrativo antes da promoção para produção.
5. Importe pela Biblioteca de Mídia os arquivos publicados que ainda estejam só no Cloudinary e acrescente ao álbum os links autorizados do YouTube. O acervo inclui 16 fotos públicas recuperadas. A listagem pública de vídeos do legado respondeu com erro e o restante depende de uma exportação pelos responsáveis pelas contas antigas. Mantenha os arquivos que ainda são referenciados enquanto conclui a migração. Depois da virada, retire da Vercel as variáveis do Outstatic, Supabase, Cloudinary e confirmação de evento. Revogue credenciais antigas conforme os outros usos de cada conta.

## Verificações

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run security:scan
npm audit --omit=dev
cd cms
npm test
npm audit --omit=dev
```

A varredura usa o OpenGrep instalado localmente. O frontend aplica CSP com nonce por resposta, restringe as origens de mídia, exibe Markdown sem HTML ativo e conserva o token do CMS no servidor. As operações administrativas passam pelo Strapi. Os links de empréstimo, doação e compra continuam disponíveis, e o WhatsApp só é aberto quando a pessoa escolhe o link.

O CMS tem sua própria auditoria de dependências. O Axios foi atualizado por override compatível. A versão adotada do Strapi ainda traz alertas transitivos, entre eles React Router, Zod e DomUtils. Antes de expor o painel em produção, revise a auditoria do CMS e restrinja o acesso às rotas administrativas no provedor de hospedagem. A Vercel precisa de acesso à API de leitura e o público, apenas aos arquivos publicados.

Veja [Criptografia editorial e proteção de requisições](security/README.md) para configurar as chaves, migrar os registros existentes e operar os limites de tráfego.
