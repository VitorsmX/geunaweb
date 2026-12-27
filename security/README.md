# Criptografia editorial e proteção de requisições do GEU

## Criptografia no Strapi

O CMS usa JWE com AES-256-GCM autenticado para os corpos de artigos, páginas, projetos, álbuns e livros, além das notas de palestras. A camada atua na leitura e gravação do Strapi, inclusive em rascunhos. Os editores continuam usando os mesmos campos e o site recebe o conteúdo publicado pelo fluxo existente. Títulos, metadados de busca, mídias públicas e o acervo de referência no Git permanecem legíveis. A busca direta no banco pelo texto dos campos cifrados fica indisponível. A busca pública por livro usa título e autoria.

O conjunto de chaves é separado dos segredos administrativos do Strapi. Informe `CONTENT_ENCRYPTION_KEYS` como um objeto JSON que associa identificadores a chaves aleatórias de 32 bytes em base64url. Em `CONTENT_ENCRYPTION_ACTIVE_KEY`, informe o identificador usado em novas gravações. Por exemplo, use `editorial-1` como identificador e gere o valor em um terminal privado com `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"`. Guarde as chaves no gerenciador de segredos e preserve as chaves necessárias para restaurar os backups. [Documentação do JWE no pacote jose](https://github.com/panva/jose/blob/main/docs/README.md).

### Ativar em uma instância existente

1. Faça um backup protegido do PostgreSQL e da biblioteca de mídia antes da migração. Guarde o backup em local separado das chaves. A configuração padrão do banco em produção exige TLS com verificação de certificado. Defina a CA em `DATABASE_CA` quando necessário. As opções de TLS da URL são removidas para preservar essa configuração. [Documentação de TLS do node-postgres](https://node-postgres.com/features/ssl).
2. Atualize todas as instâncias do CMS com o mesmo conjunto e a mesma chave ativa antes de migrar os registros. No desenvolvimento local, `npm run setup:local` também acrescenta a chave a um `cms/.env` anterior, preservando as credenciais existentes. Execute o setup local apenas em um ambiente de desenvolvimento.
3. Em `cms/`, use `npm run security:encrypt-content -- --check` para contar os registros que precisam de migração. Rode `npm run security:encrypt-content` para cifrá-los, depois repita a checagem. Se a migração registrar uma edição concorrente, execute-a novamente. A atualização preserva IDs, status, datas e mídias.
4. Com a checagem em zero, habilite `CONTENT_ENCRYPTION_STRICT=true` para recusar a leitura de texto não cifrado nos campos protegidos. Backups, snapshots e logs de transação anteriores à migração podem conter texto legível. Proteja essas cópias conforme a política de retenção do banco.

Para rotacionar uma chave, adicione a segunda chave em todas as instâncias, mantendo a anterior. Depois altere o identificador ativo e repita a migração. A leitura antiga continua disponível enquanto a chave correspondente existir. Retire chaves antigas do ambiente ativo só após concluir a migração e verifique quais backups e ambientes ainda precisam delas.

## Controles de tráfego

O middleware do CMS usa `rate-limiter-flexible` para combinar limites globais, por origem, por categoria de rota e por conta na autenticação. Ele compartilha contadores no PostgreSQL de produção e usa memória no SQLite local. O plugin da [Strapi Marketplace](https://community.strapi.io/marketplace/strapi-plugin-rate-limit) usa Redis para contadores compartilhados e aplica o middleware global à API de conteúdo. O middleware do GEU usa o banco existente e cobre também as rotas administrativas e a autenticação, sem incluir Redis ou uma licença. [Adaptador de PostgreSQL da biblioteca](https://github.com/animir/node-rate-limiter-flexible/wiki/PostgreSQL).

| Fluxo | Por origem | Total por minuto |
| --- | --- | --- |
| Autenticação | 10/min e 32 a cada 15 min | 180 |
| Leitura da API com cabeçalho `Authorization` | 240/min | 1.200 |
| Acesso à API sem cabeçalho `Authorization` | 20/min | 240 |
| Uploads | 18/min | 180 |
| Escrita administrativa | 55/min | 240 |

Tentativas de autenticação que informam um e-mail também usam um limite de 18 por conta em 15 minutos. Os contadores guardam identificadores derivados por HMAC. Compartilhe o primeiro valor de `APP_KEYS` entre as instâncias do mesmo serviço para compartilhar esses limites. Endereços IPv6 usam o prefixo `/64`. A resposta `429` inclui `Retry-After`. Se o armazenamento falhar ou saturar, a resposta temporária é `503`. Cada processo limita a quatro os uploads em processamento.

O CMS verifica a origem nas operações de escrita contra CSRF, restringe o processamento de formulários com arquivos às rotas de upload e serve apenas documentos publicados pela API editorial. Os logs HTTP guardam o padrão da rota ou a categoria da requisição, o status e a duração. Isso mantém parâmetros como tokens de recuperação fora desses logs. O frontend público rejeita métodos de escrita e URLs de página excessivamente longas antes da renderização.

`TRUST_PROXY=true` requer `TRUSTED_PROXY_CIDRS` com as redes dos proxies que realmente se conectam ao CMS, separadas por vírgulas. O ingress deve acrescentar o endereço do par ao `X-Forwarded-For` e definir `X-Forwarded-Proto` conforme a conexão. Restrinja o acesso direto ao serviço quando houver um ingresso dedicado. Cabeçalhos de encaminhamento de conexões fora dessas redes são descartados. No frontend, configure eventual limite de tráfego no [Firewall da Vercel](https://vercel.com/docs/vercel-firewall/vercel-waf/custom-rules), filtrado por rotas de documentos e pelo IP da plataforma. Confira a [franquia do plano](https://vercel.com/docs/vercel-firewall/vercel-waf/usage-and-pricing) antes de ativar a regra.

Na Railway, use `TRUST_RAILWAY_EDGE=true` em um ambiente isolado com o Strapi e seu PostgreSQL, com acesso público ao CMS só pelo domínio HTTPS da Railway. Configure `PUBLIC_URL` com esse domínio. O limite usa `X-Real-IP`, que a borda substitui em cada requisição pública. As conexões internas podem enviar seus próprios cabeçalhos. Mantenha serviços de terceiros fora desse ambiente e o CMS sem proxy TCP público. [Contrato dos cabeçalhos da Railway](https://station.railway.com/questions/asp-net-core-trusted-ingress-boundary-an-ea6cad35).

## Conferência

Execute `npm test` dentro de `cms/` para conferir a cifragem, a rotação de chaves, a identidade de rede, a política de origem e os limites. Na raiz, execute `npm run security:scan` com o OpenGrep. Revise as dependências do CMS separadamente com `npm audit --omit=dev`.
