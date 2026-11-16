export type Shop = {
  created_at: string;
  description: string;
  id: string;
  name: string;
  user_id: string;
};

export type Database = {
  public: {
    Tables: {
      shops: {
        Row: Shop;
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          name: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
