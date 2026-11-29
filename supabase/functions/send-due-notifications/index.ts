import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const expectedSecret = Deno.env.get('PUSH_CRON_SECRET')
  const suppliedSecret = request.headers.get('x-push-cron-secret')
  if (!expectedSecret || suppliedSecret !== expectedSecret) {
    return Response.json({ error: 'Não autorizado.' }, { status: 401, headers: corsHeaders })
  }

  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY')!
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY')!
  webpush.setVapidDetails('mailto:suporte@lyne.app', publicKey, privateKey)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const now = new Date().toISOString()
  const { data: due, error } = await admin
    .from('automations')
    .select('id,user_id,name,message,scheduled_for')
    .eq('status', 'active')
    .is('notification_sent_at', null)
    .not('scheduled_for', 'is', null)
    .lte('scheduled_for', now)
    .limit(100)

  if (error) return Response.json({ error: 'Falha ao buscar lembretes.' }, { status: 500, headers: corsHeaders })

  let sent = 0
  for (const automation of due || []) {
    const { data: subscriptions } = await admin
      .from('push_subscriptions')
      .select('id,subscription')
      .eq('user_id', automation.user_id)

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
        await webpush.sendNotification(item.subscription, payload)
        delivered = true
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode
        if (statusCode === 404 || statusCode === 410) {
          await admin.from('push_subscriptions').delete().eq('id', item.id)
        } else {
          console.error('Falha ao enviar push:', statusCode || error)
        }
      }
    }

    if (delivered) {
      await admin.from('automations')
        .update({ notification_sent_at: new Date().toISOString() })
        .eq('id', automation.id)
        .is('notification_sent_at', null)
      sent++
    }
  }

  return Response.json({ checked: due?.length || 0, sent }, { headers: corsHeaders })
})
