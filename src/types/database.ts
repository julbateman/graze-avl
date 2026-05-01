export type UserRole = 'truck_owner' | 'customer' | 'venue'
export type VenueCategory = 'brewery' | 'park' | 'parking_lot' | 'event_space' | 'other'
export type SessionStatus = 'scheduled' | 'live' | 'closed' | 'expired'
export type Sentiment = 'recommend' | 'not_recommend'
export type ClaimStatus = 'pending' | 'approved' | 'denied'
export type SuggestionStatus = 'pending' | 'dismissed' | 'added'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          role: UserRole
          display_name: string | null
          avatar_url: string | null
          is_admin: boolean
          email_verified: boolean
          created_at: string
        }
        Insert: {
          id: string
          role: UserRole
          display_name?: string | null
          avatar_url?: string | null
          is_admin?: boolean
          email_verified?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          role?: UserRole
          display_name?: string | null
          avatar_url?: string | null
          is_admin?: boolean
          email_verified?: boolean
          created_at?: string
        }
      }
      trucks: {
        Row: {
          id: string
          owner_id: string | null
          name: string
          description: string | null
          cuisine_type: string | null
          photo_url: string | null
          website_url: string | null
          menu_url: string | null
          menu_image_url: string | null
          is_active: boolean
          recommend_count: number
          claimed: boolean
          seeded_by: string | null
          verified: boolean
          hidden: boolean
          created_at: string
        }
        Insert: {
          id?: string
          owner_id?: string | null
          name: string
          description?: string | null
          cuisine_type?: string | null
          photo_url?: string | null
          website_url?: string | null
          menu_url?: string | null
          menu_image_url?: string | null
          is_active?: boolean
          recommend_count?: number
          claimed?: boolean
          seeded_by?: string | null
          verified?: boolean
          hidden?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string | null
          name?: string
          description?: string | null
          cuisine_type?: string | null
          photo_url?: string | null
          website_url?: string | null
          menu_url?: string | null
          menu_image_url?: string | null
          is_active?: boolean
          recommend_count?: number
          claimed?: boolean
          seeded_by?: string | null
          verified?: boolean
          hidden?: boolean
          created_at?: string
        }
      }
      venues: {
        Row: {
          id: string
          name: string
          address: string | null
          lat: number | null
          lng: number | null
          category: VenueCategory | null
          created_by: string | null
          claimed_by: string | null
          appearance_count: number
          last_active_at: string | null
          verified: boolean
          hidden: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          address?: string | null
          lat?: number | null
          lng?: number | null
          category?: VenueCategory | null
          created_by?: string | null
          claimed_by?: string | null
          appearance_count?: number
          last_active_at?: string | null
          verified?: boolean
          hidden?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          address?: string | null
          lat?: number | null
          lng?: number | null
          category?: VenueCategory | null
          created_by?: string | null
          claimed_by?: string | null
          appearance_count?: number
          last_active_at?: string | null
          verified?: boolean
          hidden?: boolean
          created_at?: string
        }
      }
      truck_schedules: {
        Row: {
          id: string
          truck_id: string
          venue_id: string | null
          day_of_week: number
          start_time: string
          end_time: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          truck_id: string
          venue_id?: string | null
          day_of_week: number
          start_time: string
          end_time: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          truck_id?: string
          venue_id?: string | null
          day_of_week?: number
          start_time?: string
          end_time?: string
          is_active?: boolean
          created_at?: string
        }
      }
      truck_sessions: {
        Row: {
          id: string
          truck_id: string
          venue_id: string | null
          schedule_id: string | null
          status: SessionStatus
          note: string | null
          starts_at: string
          ends_at: string
          went_live_at: string | null
          closed_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          truck_id: string
          venue_id?: string | null
          schedule_id?: string | null
          status: SessionStatus
          note?: string | null
          starts_at: string
          ends_at: string
          went_live_at?: string | null
          closed_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          truck_id?: string
          venue_id?: string | null
          schedule_id?: string | null
          status?: SessionStatus
          note?: string | null
          starts_at?: string
          ends_at?: string
          went_live_at?: string | null
          closed_at?: string | null
          created_at?: string
        }
      }
      follows: {
        Row: {
          id: string
          customer_id: string
          truck_id: string
          created_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          truck_id: string
          created_at?: string
        }
        Update: {
          id?: string
          customer_id?: string
          truck_id?: string
          created_at?: string
        }
      }
      recommendations: {
        Row: {
          id: string
          customer_id: string
          truck_id: string
          session_id: string | null
          sentiment: Sentiment
          created_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          truck_id: string
          session_id?: string | null
          sentiment: Sentiment
          created_at?: string
        }
        Update: {
          id?: string
          customer_id?: string
          truck_id?: string
          session_id?: string | null
          sentiment?: Sentiment
          created_at?: string
        }
      }
      flags: {
        Row: {
          id: string
          customer_id: string
          session_id: string
          created_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          session_id: string
          created_at?: string
        }
        Update: {
          id?: string
          customer_id?: string
          session_id?: string
          created_at?: string
        }
      }
      push_subscriptions: {
        Row: {
          id: string
          customer_id: string
          subscription: Json
          created_at: string
        }
        Insert: {
          id?: string
          customer_id: string
          subscription: Json
          created_at?: string
        }
        Update: {
          id?: string
          customer_id?: string
          subscription?: Json
          created_at?: string
        }
      }
      notification_preferences: {
        Row: {
          customer_id: string
          morning_digest: boolean
          morning_digest_time: string
          realtime_push: boolean
          updated_at: string
        }
        Insert: {
          customer_id: string
          morning_digest?: boolean
          morning_digest_time?: string
          realtime_push?: boolean
          updated_at?: string
        }
        Update: {
          customer_id?: string
          morning_digest?: boolean
          morning_digest_time?: string
          realtime_push?: boolean
          updated_at?: string
        }
      }
      truck_claim_requests: {
        Row: {
          id: string
          truck_id: string
          claimant_name: string
          claimant_email: string
          claimant_phone: string | null
          message: string | null
          status: ClaimStatus
          admin_note: string | null
          created_at: string
          reviewed_at: string | null
          reviewed_by: string | null
        }
        Insert: {
          id?: string
          truck_id: string
          claimant_name: string
          claimant_email: string
          claimant_phone?: string | null
          message?: string | null
          status?: ClaimStatus
          admin_note?: string | null
          created_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          id?: string
          truck_id?: string
          claimant_name?: string
          claimant_email?: string
          claimant_phone?: string | null
          message?: string | null
          status?: ClaimStatus
          admin_note?: string | null
          created_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
      }
      truck_suggestions: {
        Row: {
          id: string
          user_id: string
          truck_name: string
          social_handle: string | null
          website_url: string | null
          usual_location: string | null
          status: SuggestionStatus
          created_at: string
          reviewed_at: string | null
          reviewed_by: string | null
        }
        Insert: {
          id?: string
          user_id: string
          truck_name: string
          social_handle?: string | null
          website_url?: string | null
          usual_location?: string | null
          status?: SuggestionStatus
          created_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          truck_name?: string
          social_handle?: string | null
          website_url?: string | null
          usual_location?: string | null
          status?: SuggestionStatus
          created_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: UserRole
      venue_category: VenueCategory
      session_status: SessionStatus
      sentiment: Sentiment
      claim_status: ClaimStatus
      suggestion_status: SuggestionStatus
    }
  }
}

// Helper types for common use cases
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Truck = Database['public']['Tables']['trucks']['Row']
export type Venue = Database['public']['Tables']['venues']['Row']
export type TruckSchedule = Database['public']['Tables']['truck_schedules']['Row']
export type TruckSession = Database['public']['Tables']['truck_sessions']['Row']
export type Follow = Database['public']['Tables']['follows']['Row']
export type Recommendation = Database['public']['Tables']['recommendations']['Row']
export type Flag = Database['public']['Tables']['flags']['Row']

// Extended types with relations
export type TruckWithVenue = Truck & {
  venue?: Venue | null
}

export type TruckSessionWithDetails = TruckSession & {
  truck: Truck
  venue: Venue | null
}

export type TruckClaimRequest = Database['public']['Tables']['truck_claim_requests']['Row']
export type TruckSuggestion = Database['public']['Tables']['truck_suggestions']['Row']

// Claim request with truck details for admin dashboard
export type TruckClaimRequestWithTruck = TruckClaimRequest & {
  truck: Truck
}

// Suggestion with suggester profile for admin dashboard
export type TruckSuggestionWithProfile = TruckSuggestion & {
  profile: Profile
}
