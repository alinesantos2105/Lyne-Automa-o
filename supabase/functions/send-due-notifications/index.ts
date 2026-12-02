import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-push-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  let stage = 'validar autorização'
  try {
    const expectedSecret = Deno.env.get('PUSH_CRON_SECRET')
    const suppliedSecret = request.headers.get('x-push-cron-secret')
    if (!expectedSecret || suppliedSecret !== expectedSecret) {
      return Response.json({ error: 'Não autorizado.' }, { status: 401, headers: corsHeaders })
    }

    stage = 'verificar chaves VAPID'
    const publicKey = Deno.env.get('VAPID_PUBLIC_KEY')
    const privateKey = Deno.env.get('VAPID_PRIVATE_KEY')
    if (!publicKey || !privateKey) throw new Error('As chaves VAPID não estão configuradas nos Secrets da Edge Function.')
    webpush.setVapidDetails('mailto:suporte@lyne.app', publicKey, privateKey)

    stage = 'conectar ao Supabase'
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) throw new Error('Variáveis internas de conexão do Supabase não estão disponíveis.')
    const admin = createClient(supabaseUrl, serviceRoleKey)

    stage = 'buscar automações vencidas'
    const now = new Date().toISOString()
    const { data: due, error } = await admin
      .from('automations')
      .select('id,user_id,name,message,scheduled_for,action_type,retry_count')
      .eq('status', 'active')
      .is('notification_sent_at', null)
      .not('scheduled_for', 'is', null)
      .lte('scheduled_for', now)
      .limit(100)
    if (error) throw new Error(`Erro na tabela automations: ${error.message}`)

    let sent = 0
    let skipped = 0
    const executionErrors: Array<{ automationId: string; message: string }> = []

    for (const automation of due || []) {
      stage = 'identificar tipo de ação'
      // O tipo confiável também é codificado no prefixo da mensagem pelo formulário.
      // Usamos esse marcador para compatibilidade com registros cujo action_type ficou no default antigo.
      const actionMarker = (automation.message || '').match(/^\\[\\[lyne_action:(prepare_post|send_reminder|share_link)\\]\\]/)
      const effectiveAction = actionMarker?.[1] || automation.action_type || 'prepare_post'

      stage = 'buscar inscrição de notificação'
      if (effectiveAction !== 'send_reminder') {
        const { data: run, error: runError } = await admin.from('automation_runs').insert({
          automation_id: automation.id,
          user_id: automation.user_id,
          scheduled_for: automation.scheduled_for,
          action_type: effectiveAction,
          status: 'needs_action',
          attempt: Number(automation.retry_count || 0) + 1,
          finished_at: new Date().toISOString(),
          result_message: 'Agendamento identificado. Esta ação ainda depende da integração oficial da plataforma e de confirmação manual.',
        }).select('id').single()
        if (runError && runError.code !== '23505') throw runError
        if (run) {
          const finishedAt = new Date().toISOString()
          await admin.from('automations').update({
            notification_sent_at: finishedAt,
            last_run_at: finishedAt,
            last_run_status: 'needs_action',
            last_run_message: 'Ação preparada; aguardando integração oficial e confirmação.',
            retry_count: Number(automation.retry_count || 0) + 1,
          }).eq('id', automation.id).is('notification_sent_at', null)
        }
        skipped++
        continue
      }

      const { data: subscriptions, error: subscriptionError } = await admin
        .from('push_subscriptions')
        .select('id,subscription')
        .eq('user_id', automation.user_id)
      if (subscriptionError) throw new Error(`Erro na tabela push_subscriptions: ${subscriptionError.message}`)
      if (!subscriptions?.length) { skipped++; continue }

      const { count } = await admin.from('automation_runs')
        .select('id', { count: 'exact', head: true })
        .eq('automation_id', automation.id)
        .eq('scheduled_for', automation.scheduled_for)
      const attempt = (count || 0) + 1
      const { data: run, error: runInsertError } = await admin.from('automation_runs').insert({
        automation_id: automation.id,
        user_id: automation.user_id,
        scheduled_for: automation.scheduled_for,
        action_type: effectiveAction,
        status: 'processing',
        attempt,
      }).select('id').single()

      if (runInsertError) {
        if (runInsertError.code === '23505') { skipped++; continue }
        throw new Error(`Não foi possível iniciar a execução: ${runInsertError.message}`)
      }

      const cleanMessage = (automation.message || '')
        .replace(/^\[\[lyne_action:(prepare_post|send_reminder|share_link)\]\]\n?/, '')
      const payload = JSON.stringify({
        title: automation.name || 'Lembrete da Lyne',
        body: cleanMessage || 'Está na hora da sua atividade programada.',
        tag: 'lyne-automation-' + automation.id,
        url: '/',
      })

      let delivered = false
      const failures: string[] = []
      for (const item of subscriptions) {
        try {
          stage = 'enviar notificação push'
          await webpush.sendNotification(item.subscription, payload)
          delivered = true
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode ?? null
          const message = error instanceof Error ? error.message : String(error)
          failures.push(message)
          if (statusCode === 404 || statusCode === 410) {
            await admin.from('push_subscriptions').delete().eq('id', item.id)
          } else {
            console.error('Falha ao enviar push:', statusCode, message)
          }
        }
      }

      const finishedAt = new Date().toISOString()
      if (delivered) {
        stage = 'finalizar execução'
        const { error: runUpdateError } = await admin.from('automation_runs').update({
          status: 'success',
          finished_at: finishedAt,
          result_message: 'Notificação enviada ao dispositivo cadastrado.',
        }).eq('id', run.id)
        if (runUpdateError) throw runUpdateError

        const { error: automationUpdateError } = await admin.from('automations').update({
          notification_sent_at: finishedAt,
          last_run_at: finishedAt,
          last_run_status: 'success',
          last_run_message: 'Notificação enviada.',
          retry_count: 0,
        }).eq('id', automation.id).is('notification_sent_at', null)
        if (automationUpdateError) throw automationUpdateError
        sent++
      } else {
        const reason = failures.slice(0, 2).join(' | ') || 'Não foi possível entregar a notificação.'
        await admin.from('automation_runs').update({
          status: 'failed',
          finished_at: finishedAt,
          error_message: reason,
        }).eq('id', run.id)
        await admin.from('automations').update({
          // Interrompe novas tentativas do cron para este agendamento.
          // Uma nova tentativa só será iniciada pelo botão "Tentar novamente".
          notification_sent_at: finishedAt,
          last_run_at: finishedAt,
          last_run_status: 'failed',
          last_run_message: reason.slice(0, 500),
          retry_count: Number(automation.retry_count || 0) + 1,
        }).eq('id', automation.id).is('notification_sent_at', null)
        executionErrors.push({ automationId: automation.id, message: reason })
      }
    }

    return Response.json({ checked: due?.length || 0, sent, skipped, errors: executionErrors }, { headers: corsHeaders })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`Falha em ${stage}:`, message)
    return Response.json({ error: 'Falha no motor de automações.', stage, detail: message }, { status: 500, headers: corsHeaders })
  }
})
