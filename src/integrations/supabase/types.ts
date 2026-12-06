export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.12 (cd3cf9e)"
  }
  public: {
    Tables: {
      club_admins: {
        Row: {
          club_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          club_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          club_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      club_memberships: {
        Row: {
          club_id: string
          id: string
          joined_at: string | null
          user_id: string
        }
        Insert: {
          club_id: string
          id?: string
          joined_at?: string | null
          user_id: string
        }
        Update: {
          club_id?: string
          id?: string
          joined_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_memberships_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_memberships_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      hour_club_approvals: {
        Row: {
          admin_signature: string | null
          club_id: string
          created_at: string
          hours_id: string
          id: string
          review_comment: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_signature?: string | null
          club_id: string
          created_at?: string
          hours_id: string
          id?: string
          review_comment?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_signature?: string | null
          club_id?: string
          created_at?: string
          hours_id?: string
          id?: string
          review_comment?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      clubs: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          name: string
          password: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          password: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          password?: string
        }
        Relationships: [
          {
            foreignKeyName: "clubs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      hours: {
        Row: {
          admin_signature: string | null
          approved_by: string | null
          custom_title: string | null
          date: string
          description: string | null
          hours: number
          id: string
          is_school_hours: boolean
          opportunity_id: string | null
          proof_url: string | null
          review_comment: string | null
          status: string | null
          submitted_at: string | null
          user_id: string | null
        }
        Insert: {
          admin_signature?: string | null
          approved_by?: string | null
          custom_title?: string | null
          date: string
          description?: string | null
          hours: number
          id?: string
          is_school_hours?: boolean
          opportunity_id?: string | null
          proof_url?: string | null
          review_comment?: string | null
          status?: string | null
          submitted_at?: string | null
          user_id?: string | null
        }
        Update: {
          admin_signature?: string | null
          approved_by?: string | null
          custom_title?: string | null
          date?: string
          description?: string | null
          hours?: number
          id?: string
          is_school_hours?: boolean
          opportunity_id?: string | null
          proof_url?: string | null
          review_comment?: string | null
          status?: string | null
          submitted_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hours_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hours_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          category: string | null
          created_at: string | null
          created_by: string | null
          description: string
          end_date: string | null
          id: string
          image_url: string | null
          location: string | null
          people_needed: number | null
          signup_link: string | null
          start_date: string | null
          tags: string[] | null
          title: string
          volunteer_type: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description: string
          end_date?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          people_needed?: number | null
          signup_link?: string | null
          start_date?: string | null
          tags?: string[] | null
          title: string
          volunteer_type?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          created_by?: string | null
          description?: string
          end_date?: string | null
          id?: string
          image_url?: string | null
          location?: string | null
          people_needed?: number | null
          signup_link?: string | null
          start_date?: string | null
          tags?: string[] | null
          title?: string
          volunteer_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      previous_hours: {
        Row: {
          admin_signature: string | null
          approved_at: string | null
          approved_by: string | null
          custom_title: string | null
          date: string
          description: string | null
          hours: number
          id: string
          is_school_hours: boolean
          opportunity_id: string | null
          original_hours_id: string
          processed_at: string | null
          proof_url: string | null
          review_comment: string | null
          status: string
          submitted_at: string | null
          user_id: string
        }
        Insert: {
          admin_signature?: string | null
          approved_at?: string | null
          approved_by?: string | null
          custom_title?: string | null
          date: string
          description?: string | null
          hours: number
          id?: string
          is_school_hours?: boolean
          opportunity_id?: string | null
          original_hours_id: string
          processed_at?: string | null
          proof_url?: string | null
          review_comment?: string | null
          status: string
          submitted_at?: string | null
          user_id: string
        }
        Update: {
          admin_signature?: string | null
          approved_at?: string | null
          approved_by?: string | null
          custom_title?: string | null
          date?: string
          description?: string | null
          hours?: number
          id?: string
          is_school_hours?: boolean
          opportunity_id?: string | null
          original_hours_id?: string
          processed_at?: string | null
          proof_url?: string | null
          review_comment?: string | null
          status?: string
          submitted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "previous_hours_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "previous_hours_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          created_at: string | null
          email: string
          full_name: string
          grade: number
          id: string
          is_admin: boolean | null
        }
        Insert: {
          created_at?: string | null
          email: string
          full_name: string
          grade: number
          id: string
          is_admin?: boolean | null
        }
        Update: {
          created_at?: string | null
          email?: string
          full_name?: string
          grade?: number
          id?: string
          is_admin?: boolean | null
        }
        Relationships: []
      }
    }
    Views: {
      clubs_public: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string | null
          name: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string | null
          name?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_edit_pending_hours: { Args: { _hours_id: string }; Returns: boolean }
      get_club_pending_hours: {
        Args: { p_club_id: string }
        Returns: {
          approval_id: string
          club_id: string
          custom_title: string | null
          description: string | null
          hours: number
          hours_id: string
          is_school_hours: boolean
          proof_url: string | null
          service_date: string
          student_email: string
          student_name: string
          submitted_at: string | null
          user_id: string
        }[]
      }
      get_club_review_history: {
        Args: { p_club_id: string }
        Returns: {
          admin_signature: string | null
          approval_id: string
          custom_title: string | null
          hours: number | null
          hours_id: string
          proof_url: string | null
          review_comment: string | null
          reviewed_at: string | null
          service_date: string | null
          status: string
          student_email: string
          student_name: string
          user_id: string
        }[]
      }
      get_club_hours_history: {
        Args: { p_club_id: string }
        Returns: {
          admin_signature: string | null
          approval_id: string
          club_id: string
          custom_title: string | null
          description: string | null
          hours: number | null
          hours_id: string
          is_school_hours: boolean
          proof_url: string | null
          review_comment: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          service_date: string | null
          status: string
          student_email: string
          student_grade: number | null
          student_name: string
          user_id: string
        }[]
      }
      get_club_pending_hours_export: {
        Args: { p_club_id: string }
        Returns: {
          approval_id: string
          club_id: string
          custom_title: string | null
          description: string | null
          hours: number
          hours_id: string
          is_school_hours: boolean
          proof_url: string | null
          service_date: string
          student_email: string
          student_grade: number | null
          student_name: string
          submitted_at: string | null
          user_id: string
        }[]
      }
      get_club_students: {
        Args: { p_club_id: string }
        Returns: {
          email: string
          full_name: string
          grade: number | null
          student_id: string
        }[]
      }
      is_any_club_admin: { Args: never; Returns: boolean }
      is_club_admin: { Args: { _club_id: string }; Returns: boolean }
      is_current_user_admin: { Args: never; Returns: boolean }
      join_club: {
        Args: { p_club_id: string; p_password: string }
        Returns: boolean
      }
      review_club_hours: {
        Args: {
          p_action: string
          p_club_id: string
          p_comment?: string
          p_hours_id: string
          p_signature: string
        }
        Returns: string
      }
      route_pending_hours_to_clubs: {
        Args: { p_club_ids: string[]; p_hours_id: string }
        Returns: boolean
      }
      submit_hours_to_clubs: {
        Args: {
          p_club_ids: string[]
          p_custom_title: string | null
          p_date: string
          p_description: string | null
          p_hours: number
          p_is_school_hours: boolean
          p_proof_url: string
        }
        Returns: string
      }
      submit_hours_for_student_to_club: {
        Args: {
          p_club_id: string
          p_custom_title: string | null
          p_date: string
          p_description: string | null
          p_hours: number
          p_is_school_hours: boolean
          p_student_id: string
        }
        Returns: string
      }
      withdraw_pending_hours: { Args: { p_hours_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
