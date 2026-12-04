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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      cart_items: {
        Row: {
          created_at: string
          listing_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_items: {
        Row: {
          collection_id: string
          created_at: string
          listing_id: string
          user_id: string
        }
        Insert: {
          collection_id: string
          created_at?: string
          listing_id: string
          user_id?: string
        }
        Update: {
          collection_id?: string
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "collection_items_collection_fkey"
            columns: ["collection_id", "user_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "collection_items_saved_item_fkey"
            columns: ["user_id", "listing_id"]
            isOneToOne: false
            referencedRelation: "saved_items"
            referencedColumns: ["user_id", "listing_id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          code: string
          created_at: string
          id: string
          is_active: boolean
          title: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          title: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          title?: string
        }
        Relationships: []
      }
      listing_images: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          position: number
          storage_path: string
        }
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          position?: number
          storage_path: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          position?: number
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_images_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      listing_alerts: {
        Row: {
          created_at: string
          id: string
          keyword: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          keyword: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          keyword?: string
          user_id?: string
        }
        Relationships: []
      }
      listing_tags: {
        Row: {
          created_at: string
          listing_id: string
          tag_id: string
        }
        Insert: {
          created_at?: string
          listing_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listing_tags_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listing_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          condition: string
          course_id: string | null
          created_at: string
          description: string
          id: string
          name: string
          pickup_location_id: string | null
          price_cents: number
          published_at: string | null
          shop_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          condition: string
          course_id?: string | null
          created_at?: string
          description?: string
          id?: string
          name: string
          pickup_location_id?: string | null
          price_cents?: number
          published_at?: string | null
          shop_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          condition?: string
          course_id?: string | null
          created_at?: string
          description?: string
          id?: string
          name?: string
          pickup_location_id?: string | null
          price_cents?: number
          published_at?: string | null
          shop_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_pickup_location_id_fkey"
            columns: ["pickup_location_id"]
            isOneToOne: false
            referencedRelation: "pickup_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_events: {
        Row: {
          actor_id: string | null
          amount_cents: number | null
          created_at: string
          id: string
          kind: string
          message: string
          offer_id: string
        }
        Insert: {
          actor_id?: string | null
          amount_cents?: number | null
          created_at?: string
          id?: string
          kind: string
          message?: string
          offer_id: string
        }
        Update: {
          actor_id?: string | null
          amount_cents?: number | null
          created_at?: string
          id?: string
          kind?: string
          message?: string
          offer_id?: string
        }
        Relationships: []
      }
      offers: {
        Row: {
          accepted_at: string | null
          amount_cents: number
          buyer_id: string
          buyer_paid_at: string | null
          buyer_received_at: string | null
          completed_at: string | null
          created_at: string
          expires_at: string
          extended: boolean
          id: string
          listing_id: string
          seller_delivered_at: string | null
          seller_id: string
          seller_payment_received_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          amount_cents: number
          buyer_id: string
          buyer_paid_at?: string | null
          buyer_received_at?: string | null
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          extended?: boolean
          id?: string
          listing_id: string
          seller_delivered_at?: string | null
          seller_id: string
          seller_payment_received_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          amount_cents?: number
          buyer_id?: string
          buyer_paid_at?: string | null
          buyer_received_at?: string | null
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          extended?: boolean
          id?: string
          listing_id?: string
          seller_delivered_at?: string | null
          seller_id?: string
          seller_payment_received_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      payment_handles: {
        Row: {
          handle: string
          method: string
          updated_at: string
          user_id: string
        }
        Insert: {
          handle: string
          method: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          handle?: string
          method?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pickup_locations: {
        Row: {
          address: string
          created_at: string
          id: string
          instructions: string
          is_public: boolean
          label: string
          latitude: number | null
          longitude: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          instructions?: string
          is_public?: boolean
          label: string
          latitude?: number | null
          longitude?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          instructions?: string
          is_public?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          display_name: string
          id: string
          payment_methods: string[]
          updated_at: string
          preferred_payment: string | null
          venmo_username: string | null
        }
        Insert: {
          avatar_path?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          display_name: string
          id: string
          payment_methods?: string[]
          updated_at?: string
          preferred_payment?: string | null
          venmo_username?: string | null
        }
        Update: {
          avatar_path?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          display_name?: string
          id?: string
          payment_methods?: string[]
          updated_at?: string
          preferred_payment?: string | null
          venmo_username?: string | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string
          id: string
          listing_id: string | null
          reason: string
          reported_user_id: string | null
          reporter_id: string
        }
        Insert: {
          created_at?: string
          details?: string
          id?: string
          listing_id?: string | null
          reason: string
          reported_user_id?: string | null
          reporter_id?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          listing_id?: string | null
          reason?: string
          reported_user_id?: string | null
          reporter_id?: string
        }
        Relationships: []
      }
      saved_items: {
        Row: {
          created_at: string
          listing_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_items_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          cover_image_path: string | null
          created_at: string
          description: string
          id: string
          is_published: boolean
          moving_out_date: string | null
          name: string
          pickup_location_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          cover_image_path?: string | null
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          moving_out_date?: string | null
          name: string
          pickup_location_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cover_image_path?: string | null
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean
          moving_out_date?: string | null
          name?: string
          pickup_location_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shops_pickup_location_id_fkey"
            columns: ["pickup_location_id"]
            isOneToOne: false
            referencedRelation: "pickup_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_offer: { Args: { target: string }; Returns: Database["public"]["Tables"]["offers"]["Row"] }
      cancel_offer: { Args: { target: string; note?: string }; Returns: Database["public"]["Tables"]["offers"]["Row"] }
      counter_offer: {
        Args: { target: string; price_cents: number; note?: string }
        Returns: Database["public"]["Tables"]["offers"]["Row"]
      }
      decline_offer: { Args: { target: string; note?: string }; Returns: Database["public"]["Tables"]["offers"]["Row"] }
      extend_offer: { Args: { target: string }; Returns: Database["public"]["Tables"]["offers"]["Row"] }
      listing_activity: { Args: { target_listing: string }; Returns: { offer_count: number; save_count: number }[] }
      make_offer: {
        Args: { target_listing: string; price_cents: number; note?: string }
        Returns: Database["public"]["Tables"]["offers"]["Row"]
      }
      mark_offer_step: { Args: { target: string; step: string }; Returns: Database["public"]["Tables"]["offers"]["Row"] }
      refresh_my_offers: { Args: Record<PropertyKey, never>; Returns: undefined }
      withdraw_offer: { Args: { target: string }; Returns: Database["public"]["Tables"]["offers"]["Row"] }
      register_push_token: {
        Args: { device_platform: string; push_token: string }
        Returns: undefined
      }
      unregister_push_token: {
        Args: { push_token: string }
        Returns: undefined
      }
      create_tag: {
        Args: { tag_name: string }
        Returns: {
          created_at: string
          id: string
          name: string
        }
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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

export type Shop = Tables<"shops">
