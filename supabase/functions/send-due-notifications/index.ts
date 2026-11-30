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
    if (!publicKey || !privateKey) {
      throw new Error('As chaves VAPID não estão configuradas nos Secrets da Edge Function.')
    }

    stage = 'configurar VAPID'
    webpush.setVapidDetails('mailto:suporte@lyne.app', publicKey, privateKey)

    stage = 'conectar ao Supabase'
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Variáveis internas de conexão do Supabase não estão disponíveis.')
    }
    const admin = createClient(supabaseUrl, serviceRoleKey)

    stage = 'buscar automações vencidas'
    const now = new Date().toISOString()
    const { data: due, error } = await admin
      .from('automations')
      .select('id,user_id,name,message,scheduled_for')
      .eq('status', 'active')
      .is('notification_sent_at', null)
      .not('scheduled_for', 'is', null)
      .lte('scheduled_for', now)
      .limit(100)

    if (error) throw new Error(`Erro na tabela automations: ${error.message}`)

    let sent = 0
    const pushErrors: Array<{ statusCode: number | null; message: string }> = []
    for (const automation of due || []) {
      stage = 'buscar inscrição de notificação'
      const { data: subscriptions, error: subscriptionError } = await admin
        .from('push_subscriptions')
        .select('id,subscription')
        .eq('user_id', automation.user_id)

      if (subscriptionError) throw new Error(`Erro na tabela push_subscriptions: ${subscriptionError.message}`)
      if (!subscriptions?.length) continue

      const payload = JSON.stringify({
        title: automation.name || 'Lembrete da Lyne',
        body: (automation.message || '').replace(/^\\[\\[lyne_action:(prepare_post|send_reminder|share_link)\\]\\]\\n?/, '') || 'Está na hora da sua atividade programada.',
        tag: 'lyne-automation-' + automation.id,
        url: '/',
      })

      let delivered = false
      for (const item of subscriptions) {
        try {
          stage = 'enviar notificação push'
          await webpush.sendNotification(item.subscription, payload)
          delivered = true
        } catch (error) {
          const statusCode = (error as { statusCode?: number }).statusCode ?? null
          const message = error instanceof Error ? error.message : String(error)
          pushErrors.push({ statusCode, message })
          if (statusCode === 404 || statusCode === 410) {
            await admin.from('push_subscriptions').delete().eq('id', item.id)
          } else {
            console.error('Falha ao enviar push:', statusCode, message)
          }
        }
      }

      if (delivered) {
        stage = 'marcar notificação como enviada'
        const { error: updateError } = await admin.from('automations')
          .update({ notification_sent_at: new Date().toISOString() })
          .eq('id', automation.id)
          .is('notification_sent_at', null)
        if (updateError) throw new Error(`Erro ao atualizar automação: ${updateError.message}`)
        sent++
      }
    }

    return Response.json({ checked: due?.length || 0, sent, pushErrors }, { headers: corsHeaders })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`Falha em ${stage}:`, message)
    return Response.json(
      { error: 'Falha na função de notificações.', stage, detail: message },
      { status: 500, headers: corsHeaders },
    )
  }
})
