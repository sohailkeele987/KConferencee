import { createClient } from 'npm:@supabase/supabase-js@2'

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  const authHeader = request.headers.get('Authorization')
  if (!authHeader) {
    return new Response('Missing Authorization header', { status: 401 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { global: { headers: { Authorization: authHeader } } },
  )

  const { registrationId } = await request.json()
  if (!registrationId) {
    return new Response('registrationId is required', { status: 400 })
  }

  const { error } = await supabase
    .from('registrations')
    .update({ status: 'checked_in', checked_in_at: new Date().toISOString() })
    .eq('id', registrationId)

  if (error) {
    return new Response(error.message, { status: 400 })
  }

  await supabase.from('audit_logs').insert({
    entity_name: 'registrations',
    entity_id: registrationId,
    action: 'CHECK_IN',
    reason: 'attendance_edge_function',
    payload: { source: 'process-attendance' },
  })

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
