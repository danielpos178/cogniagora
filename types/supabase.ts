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
        Relationships: []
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
        Relationships: []
      }
      live_sessions: {
        Row: {
          id: string
          group_id: string
          title: string
          description: string | null
          starts_at: string
          ends_at: string | null
          status: string
          max_participants: number | null
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          group_id: string
          title: string
          description?: string | null
          starts_at: string
          ends_at?: string | null
          status?: string
          max_participants?: number | null
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          group_id?: string
          title?: string
          description?: string | null
          starts_at?: string
          ends_at?: string | null
          status?: string
          max_participants?: number | null
          created_by?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      live_session_participants: {
        Row: {
          id: string
          live_session_id: string
          user_id: string
          joined_at: string
          left_at: string | null
        }
        Insert: {
          id?: string
          live_session_id: string
          user_id: string
          joined_at?: string
          left_at?: string | null
        }
        Update: {
          id?: string
          live_session_id?: string
          user_id?: string
          joined_at?: string
          left_at?: string | null
        }
        Relationships: []
      }
      xp_events: {
        Row: {
          id: string
          user_id: string
          amount: number
          source: string
          source_id: string | null
          idempotency_key: string
          metadata: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          amount: number
          source: string
          source_id?: string | null
          idempotency_key: string
          metadata?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          amount?: number
          source?: string
          source_id?: string | null
          idempotency_key?: string
          metadata?: Json | null
          created_at?: string
        }
        Relationships: []
      }
      daily_activity: {
        Row: {
          user_id: string
          activity_date: string
          lessons_completed: number
          tasks_completed: number
          goals_completed: number
          tools_used: number
          xp_earned: number
          created_at: string
          updated_at: string
        }
        Insert: {
          user_id: string
          activity_date: string
          lessons_completed?: number
          tasks_completed?: number
          goals_completed?: number
          tools_used?: number
          xp_earned?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          user_id?: string
          activity_date?: string
          lessons_completed?: number
          tasks_completed?: number
          goals_completed?: number
          tools_used?: number
          xp_earned?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      method_usage: {
        Row: {
          id: string
          user_id: string
          method: string
          count: number
          last_used: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          method: string
          count?: number
          last_used?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          method?: string
          count?: number
          last_used?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      activity_log: {
        Row: {
          id: string
          user_id: string
          activity_type: string
          details: Json | null
          idempotency_key: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          activity_type: string
          details?: Json | null
          idempotency_key?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          activity_type?: string
          details?: Json | null
          idempotency_key?: string | null
          created_at?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          id: string
          name: string
          description: string | null
          icon: string | null
          color: string | null
          category: string
          difficulty: string
          criteria: Json | null
          xp_reward: number
          sort_order: number | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          icon?: string | null
          color?: string | null
          category: string
          difficulty: string
          criteria?: Json | null
          xp_reward?: number
          sort_order?: number | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          icon?: string | null
          color?: string | null
          category?: string
          difficulty?: string
          criteria?: Json | null
          xp_reward?: number
          sort_order?: number | null
          is_active?: boolean
          created_at?: string
        }
        Relationships: []
      }
      user_badges: {
        Row: {
          user_id: string
          badge_id: string
          earned_at: string
        }
        Insert: {
          user_id: string
          badge_id: string
          earned_at?: string
        }
        Update: {
          user_id?: string
          badge_id?: string
          earned_at?: string
        }
        Relationships: []
      }
      group_posts: {
        Row: {
          id: string
          group_id: string
          user_id: string
          content: string
          likes: number
          comments: number
          created_at: string
        }
        Insert: {
          id?: string
          group_id: string
          user_id: string
          content: string
          likes?: number
          comments?: number
          created_at?: string
        }
        Update: {
          id?: string
          group_id?: string
          user_id?: string
          content?: string
          likes?: number
          comments?: number
          created_at?: string
        }
        Relationships: []
      }
      group_post_likes: {
        Row: {
          id: string
          post_id: string
          user_id: string
          created_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          created_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          created_at?: string
        }
        Relationships: []
      }
      group_comments: {
        Row: {
          id: string
          post_id: string
          parent_id: string | null
          user_id: string
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          post_id: string
          parent_id?: string | null
          user_id: string
          content: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          parent_id?: string | null
          user_id?: string
          content?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          status: 'todo' | 'in-progress' | 'done'
          task_priority: 'low' | 'medium' | 'high'
          due_date: string | null
          completed_at: string | null
          xp_awarded_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          status?: 'todo' | 'in-progress' | 'done'
          task_priority?: 'low' | 'medium' | 'high'
          due_date?: string | null
          completed_at?: string | null
          xp_awarded_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          status?: 'todo' | 'in-progress' | 'done'
          task_priority?: 'low' | 'medium' | 'high'
          due_date?: string | null
          completed_at?: string | null
          xp_awarded_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          id: string
          user_id: string
          title: string
          description: string | null
          deadline: string | null
          completed: boolean
          xp_reward: number
          completed_at: string | null
          xp_awarded_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          description?: string | null
          deadline?: string | null
          completed?: boolean
          xp_reward?: number
          completed_at?: string | null
          xp_awarded_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          description?: string | null
          deadline?: string | null
          completed?: boolean
          xp_reward?: number
          completed_at?: string | null
          xp_awarded_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          id: string
          user_id: string
          title: string
          content: string
          mood: number | null
          study_method: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          content: string
          mood?: number | null
          study_method?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          content?: string
          mood?: number | null
          study_method?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          id: string
          user_id: string
          focus_duration: number
          short_break_duration: number
          long_break_duration: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          focus_duration?: number
          short_break_duration?: number
          long_break_duration?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          focus_duration?: number
          short_break_duration?: number
          long_break_duration?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [functionName: string]: {
        Args: Record<string, unknown>
        Returns: unknown
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}

export type Tables<
  T extends keyof Database["public"]["Tables"] = keyof Database["public"]["Tables"]
> = Database["public"]["Tables"][T];

export type Views<
  T extends keyof Database["public"]["Views"] = keyof Database["public"]["Views"]
> = Database["public"]["Views"][T];

export type Enums<
  T extends keyof Database["public"]["Enums"] = keyof Database["public"]["Enums"]
> = Database["public"]["Enums"][T];
