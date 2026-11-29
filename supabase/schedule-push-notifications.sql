-- Agendamento das notificações da Lyne (executa a cada minuto).
-- Antes de executar:
-- 1) Configure PUSH_CRON_SECRET nas Edge Function Secrets do Supabase.
-- 2) Substitua COLE_AQUI_O_MESMO_PUSH_CRON_SECRET pelo mesmo valor.
-- 3) Execute este SQL uma única vez no SQL Editor.

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;

select vault.create_secret(
  'COLE_AQUI_O_MESMO_PUSH_CRON_SECRET',
  'lyne_push_cron_secret',
  'Segredo usado pelo agendador de notificações push da Lyne'
);

select cron.schedule(
  'lyne-push-every-minute',
  '* * * * *',
  $$
    select net.http_post(
      url := 'https://hojchkgjhxlxgaiibsuz.supabase.co/functions/v1/send-due-notifications',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-push-cron-secret', (
          select decrypted_secret
          from vault.decrypted_secrets
          where name = 'lyne_push_cron_secret'
          limit 1
        )
      ),
      body := '{}'::jsonb
    );
  $$
);
