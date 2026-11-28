# Configuração e publicação da Lyne Automação

## 1. Variáveis de ambiente

Na plataforma de hospedagem, configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. O arquivo `.env.example` mostra os nomes esperados. Nunca use uma chave `service_role` ou secret em variáveis que começam com `VITE_`.

## 2. Autenticação no Supabase

No painel do Supabase, abra **Authentication → URL Configuration** e configure a Site URL com o domínio publicado e Redirect URLs com o domínio publicado e, se necessário, o endereço local de desenvolvimento.

Em **Authentication → Providers**, confirme que o provedor Email está habilitado. Se a confirmação de e-mail estiver ativa, novas usuárias precisarão confirmar o endereço antes do primeiro acesso.

## 3. Publicação na Vercel

1. Entre na Vercel e escolha **Add New → Project**.
2. Importe o repositório GitHub `alinesantos2105/Lyne-Automa-o`.
3. Mantenha o preset **Vite** e o comando de build `npm run build`.
4. Em **Environment Variables**, adicione as duas variáveis da seção 1.
5. Clique em **Deploy**.
6. Copie o domínio publicado e cadastre-o no Supabase em **Authentication → URL Configuration**.

A publicação exige que a proprietária autorize a conexão GitHub/Vercel e configure as variáveis no painel da hospedagem. O repositório, por si só, não publica o aplicativo.

## 4. Instalação no Android

Depois que a aplicação estiver publicada em HTTPS, abra o endereço no Chrome do Android, toque no menu do navegador e escolha **Instalar app** ou **Adicionar à tela inicial**, conforme a opção exibida.

## 5. Estado das funcionalidades

O login, cadastro, recuperação de senha e catálogo inicial usam Supabase. Integrações com Shopee, publicação automática em redes sociais e geração real de conteúdo por IA dependem de APIs, credenciais e serviços de backend adicionais; não são ativadas apenas por publicar o frontend.
