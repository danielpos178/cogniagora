export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          first_name: string | null
          last_name: string | null
          full_name: string | null
          learning_style: string | null
          created_at: string
          updated_at: string
          xp: number | null
          streak: number | null
          highest_streak: number | null
          last_activity_date: string | null
          role: 'user' | 'teacher' | 'admin' | null
          bio: string | null
          avatar_url: string | null
        }
        Insert: {
          id: string
          first_name?: string | null
          last_name?: string | null
          full_name?: string | null
          learning_style?: string | null
          created_at?: string
          updated_at?: string
          xp?: number | null
          streak?: number | null
          highest_streak?: number | null
          last_activity_date?: string | null
          role?: 'user' | 'teacher' | 'admin' | null
          bio?: string | null
          avatar_url?: string | null
        }
        Update: {
          id?: string
          first_name?: string | null
          last_name?: string | null
          full_name?: string | null
          learning_style?: string | null
          created_at?: string
          updated_at?: string
          xp?: number | null
          streak?: number | null
          highest_streak?: number | null
          last_activity_date?: string | null
          role?: 'user' | 'teacher' | 'admin' | null
          bio?: string | null
          avatar_url?: string | null
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          id: string
          user_id: string
          lesson_id: string
          completed: boolean
          progress_percentage: number
          time_spent: number
          completed_at: string | null
          xp_awarded_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          lesson_id: string
          completed?: boolean
          progress_percentage?: number
          time_spent?: number
          completed_at?: string | null
          xp_awarded_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          lesson_id?: string
          completed?: boolean
          progress_percentage?: number
          time_spent?: number
          completed_at?: string | null
          xp_awarded_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      lessons: {

        Row: {
          id: string
          title: string
          description: string | null
          content: string | null
          content_path: string | null
          difficulty: string
          learning_style: string | null
          xp_reward: number
          estimated_duration: number
          tags: string[]
          is_published: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          content?: string | null
          content_path?: string | null
          difficulty?: string
          learning_style?: string | null
          xp_reward?: number
          estimated_duration?: number
          tags?: string[]
          is_published?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          content?: string | null
          content_path?: string | null
          difficulty?: string
          learning_style?: string | null
          xp_reward?: number
          estimated_duration?: number
          tags?: string[]
          is_published?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      groups: {
        Row: {
          id: string
          name: string
          description: string | null
          topics: string[] | null
          created_by: string
          created_at: string
          updated_at: string
          invite_code: string
          is_private: boolean
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          topics?: string[] | null
          created_by: string
          created_at?: string
          updated_at?: string
          invite_code?: string
          is_private?: boolean
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          topics?: string[] | null
          created_by?: string
          created_at?: string
          updated_at?: string
          invite_code?: string
          is_private?: boolean
        }
        Relationships: []
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: string
          joined_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          role?: string
          joined_at?: string
        }
        Update: {
          id?: string
          group_id?: string
          user_id?: string
          role?: string
          joined_at?: string
        }
      }
      group_activity: {
        Row: {
          id: string
          group_id: string
          user_id: string
          activity_type: string
          points: number
          created_at: string
          metadata: Json | null
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          activity_type: string
          points?: number
          created_at?: string
          metadata?: Json | null
        }
        Update: {
          id?: string
          group_id?: string
          user_id?: string
          activity_type?: string
          points?: number
          created_at?: string
          metadata?: Json | null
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
      [_ in never]: never
    }
  }
}
