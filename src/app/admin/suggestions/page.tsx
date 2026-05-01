import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { SuggestionsClient } from './client'
import type { TruckSuggestion, Profile } from '@/types/database'

type SuggestionWithProfile = TruckSuggestion & {
  profile: Profile
}

export default async function AdminSuggestionsPage() {
  const supabase = await createClient()

  // Check if user is admin
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect('/auth/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single<{ is_admin: boolean }>()

  if (!profile?.is_admin) {
    redirect('/')
  }

  // Use admin client to bypass RLS
  const adminSupabase = createAdminClient()

  // Get pending suggestions
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: suggestionsData } = await (adminSupabase as any)
    .from('truck_suggestions')
    .select('*')
    .eq('status', 'pending')
    .order('created_at', { ascending: true }) as { data: TruckSuggestion[] | null }

  // Get profiles for suggesters
  const suggestions: SuggestionWithProfile[] = []
  if (suggestionsData && suggestionsData.length > 0) {
    const userIds = suggestionsData.map(s => s.user_id)
    const { data: profilesData } = await adminSupabase
      .from('profiles')
      .select('*')
      .in('id', userIds)

    const profiles = profilesData as Profile[] | null
    const profileMap = new Map(profiles?.map(p => [p.id, p]) ?? [])

    for (const suggestion of suggestionsData) {
      suggestions.push({
        ...suggestion,
        profile: profileMap.get(suggestion.user_id) as Profile,
      } as SuggestionWithProfile)
    }
  }

  return (
    <SuggestionsClient
      initialSuggestions={suggestions}
    />
  )
}
