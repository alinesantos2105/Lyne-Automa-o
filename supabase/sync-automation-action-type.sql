-- Sincroniza o tipo real da automação com o marcador salvo na mensagem.
-- Corrige registros antigos e evita divergência entre a interface e o banco.

create or replace function public.sync_automation_action_type()
returns trigger
language plpgsql
as $$
declare
  action_match text[];
begin
  action_match := regexp_match(
    coalesce(new.message, ''),
    '^\[\[lyne_action:(prepare_post|send_reminder|share_link)\]\]'
  );

  if action_match is not null then
    new.action_type := action_match[1];
  end if;

  return new;
end;
$$;

drop trigger if exists sync_automation_action_type_trigger on public.automations;

create trigger sync_automation_action_type_trigger
before insert or update of message, action_type
on public.automations
for each row
execute function public.sync_automation_action_type();

-- Atualiza os registros que já possuem o marcador.
update public.automations
set action_type = (regexp_match(
  coalesce(message, ''),
  '^\[\[lyne_action:(prepare_post|send_reminder|share_link)\]\]'
))[1]
where message ~ '^\[\[lyne_action:(prepare_post|send_reminder|share_link)\]\]';

