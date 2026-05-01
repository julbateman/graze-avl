import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { SuggestForm } from './client'

export default async function SuggestPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Redirect to login if not authenticated
  if (!user) {
    redirect('/auth/login?redirect=/suggest')
  }

  return <SuggestForm />
}
