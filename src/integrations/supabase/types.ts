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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          agent_id: string
          created_at: string
          details: Json
          id: string
          input_summary: string
          output_summary: string
          policy_result: string
          severity: string
        }
        Insert: {
          action: string
          agent_id: string
          created_at?: string
          details?: Json
          id?: string
          input_summary?: string
          output_summary?: string
          policy_result?: string
          severity?: string
        }
        Update: {
          action?: string
          agent_id?: string
          created_at?: string
          details?: Json
          id?: string
          input_summary?: string
          output_summary?: string
          policy_result?: string
          severity?: string
        }
        Relationships: []
      }
      holdings: {
        Row: {
          avg_cost: number
          created_at: string
          current_price: number
          id: string
          portfolio_id: string
          quantity: number
          ticker: string
          updated_at: string
        }
        Insert: {
          avg_cost?: number
          created_at?: string
          current_price?: number
          id?: string
          portfolio_id: string
          quantity?: number
          ticker: string
          updated_at?: string
        }
        Update: {
          avg_cost?: number
          created_at?: string
          current_price?: number
          id?: string
          portfolio_id?: string
          quantity?: number
          ticker?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "holdings_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
      }
      policies: {
        Row: {
          config: Json
          created_at: string
          description: string
          enabled: boolean
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          config?: Json
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: Json
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      policy_violations: {
        Row: {
          created_at: string
          details: string
          id: string
          policy_id: string
          portfolio_id: string
          recommendation_id: string | null
          severity: string
          violation_type: string
        }
        Insert: {
          created_at?: string
          details: string
          id?: string
          policy_id: string
          portfolio_id: string
          recommendation_id?: string | null
          severity: string
          violation_type: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          policy_id?: string
          portfolio_id?: string
          recommendation_id?: string | null
          severity?: string
          violation_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_violations_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_violations_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_violations_recommendation_id_fkey"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "trade_recommendations"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolios: {
        Row: {
          cash: number
          created_at: string
          id: string
          name: string
          total_value: number
          updated_at: string
          user_id: string
        }
        Insert: {
          cash?: number
          created_at?: string
          id?: string
          name: string
          total_value?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          cash?: number
          created_at?: string
          id?: string
          name?: string
          total_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      risk_validations: {
        Row: {
          approved: boolean
          confidence_adjustment: number
          created_at: string
          id: string
          recommendation_id: string
          sanitized_order: Json | null
          validation_details: Json
          violations: string[]
        }
        Insert: {
          approved: boolean
          confidence_adjustment?: number
          created_at?: string
          id?: string
          recommendation_id: string
          sanitized_order?: Json | null
          validation_details?: Json
          violations?: string[]
        }
        Update: {
          approved?: boolean
          confidence_adjustment?: number
          created_at?: string
          id?: string
          recommendation_id?: string
          sanitized_order?: Json | null
          validation_details?: Json
          violations?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "risk_validations_recommendation_id_fkey"
            columns: ["recommendation_id"]
            isOneToOne: false
            referencedRelation: "trade_recommendations"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_executions: {
        Row: {
          executed_at: string
          execution_price: number
          id: string
          quantity: number
          risk_validation_id: string
          side: string
          status: string
          ticker: string
          transaction_id: string
        }
        Insert: {
          executed_at?: string
          execution_price: number
          id?: string
          quantity: number
          risk_validation_id: string
          side: string
          status: string
          ticker: string
          transaction_id: string
        }
        Update: {
          executed_at?: string
          execution_price?: number
          id?: string
          quantity?: number
          risk_validation_id?: string
          side?: string
          status?: string
          ticker?: string
          transaction_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_executions_risk_validation_id_fkey"
            columns: ["risk_validation_id"]
            isOneToOne: false
            referencedRelation: "risk_validations"
            referencedColumns: ["id"]
          },
        ]
      }
      trade_recommendations: {
        Row: {
          action: string
          confidence: number
          created_at: string
          id: string
          market_data: Json
          portfolio_id: string
          reasoning: string
          risk_estimate: string
          ticker: string
        }
        Insert: {
          action: string
          confidence: number
          created_at?: string
          id?: string
          market_data?: Json
          portfolio_id: string
          reasoning: string
          risk_estimate: string
          ticker: string
        }
        Update: {
          action?: string
          confidence?: number
          created_at?: string
          id?: string
          market_data?: Json
          portfolio_id?: string
          reasoning?: string
          risk_estimate?: string
          ticker?: string
        }
        Relationships: [
          {
            foreignKeyName: "trade_recommendations_portfolio_id_fkey"
            columns: ["portfolio_id"]
            isOneToOne: false
            referencedRelation: "portfolios"
            referencedColumns: ["id"]
          },
        ]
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
