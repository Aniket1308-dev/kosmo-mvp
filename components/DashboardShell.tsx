import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Navbar, { type NavLink } from '@/components/Navbar'

type Props = {
  links: NavLink[]
  roleLabel: string
  children: React.ReactNode
}

export default async function DashboardShell({ links, roleLabel, children }: Props) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-kosmo-mist text-kosmo-navy">
      <Navbar
        links={links}
        userName={profile?.full_name ?? 'User'}
        roleLabel={roleLabel}
      />
      <main className="mx-auto max-w-7xl p-6">{children}</main>
    </div>
  )
}