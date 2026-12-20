/**
 * Called by the Vercel cron jobs in vercel.json so Supabase's free plan
 * doesn't pause the project. Supabase looks for database activity, so this
 * reads from real tables. Row Level Security means it gets no rows back.
 */
const TABLES = ['expenses', 'weekly_budgets']

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')

  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    console.error('keep-alive: Supabase env vars are missing')
    return res.status(500).json({ ok: false })
  }

  try {
    await Promise.all(
      TABLES.map(async (table) => {
        const response = await fetch(`${url}/rest/v1/${table}?select=id&limit=1`, {
          headers: { apikey: key },
          signal: AbortSignal.timeout(8000),
        })
        if (!response.ok) throw new Error(`${table} returned ${response.status}`)
      })
    )
    return res.status(200).json({ ok: true })
  } catch (error) {
    console.error('keep-alive failed:', error.message, error.cause?.code ?? '')
    return res.status(500).json({ ok: false })
  }
}
