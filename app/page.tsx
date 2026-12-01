import { BuilderHome } from '@/components/builder-home'
import { createClient } from '@/lib/supabase/server'

export const revalidate = 0

export default async function Page() {
  let isAdmin = false
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: allowed, error } = await supabase.rpc('lornet_is_admin')
      isAdmin = Boolean(allowed && !error)
    }
  } catch {
    isAdmin = false
  }

  return <BuilderHome isAdmin={isAdmin} />
}
