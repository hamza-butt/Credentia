
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "credentials": {
                  Row: {
                    "created_at": string,"fingerprint": string,"holder_email": string,"holder_name": string,"id": string,"issued_at": string,"organisation_id": string,"page_count": number,"pdf_auth_tag": string,"pdf_iv": string,"pdf_path": string,"signature": string,"status": string,"title": string,"type": string,"wrapped_file_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"fingerprint": string,"holder_email": string,"holder_name": string,"id": string,"issued_at": string,"organisation_id": string,"page_count": number,"pdf_auth_tag": string,"pdf_iv": string,"pdf_path": string,"signature": string,"status"?: string,"title": string,"type": string,"wrapped_file_key": string
                  }
                  Update: {
                    "created_at"?: string,"fingerprint"?: string,"holder_email"?: string,"holder_name"?: string,"id"?: string,"issued_at"?: string,"organisation_id"?: string,"page_count"?: number,"pdf_auth_tag"?: string,"pdf_iv"?: string,"pdf_path"?: string,"signature"?: string,"status"?: string,"title"?: string,"type"?: string,"wrapped_file_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "credentials_organisation_id_fkey"
      columns: ["organisation_id"]
isOneToOne: false
      referencedRelation: "organisations"
      referencedColumns: ["id"]
    }
                  ]
                },"demo_outbox": {
                  Row: {
                    "body": string,"created_at": string,"id": string,"link": string | null,"subject": string,"to_email": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: string,"link"?: string | null,"subject": string,"to_email": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: string,"link"?: string | null,"subject"?: string,"to_email"?: string
                  }
                  Relationships: [
                    
                  ]
                },"ledger": {
                  Row: {
                    "created_at": string,"fingerprint": string,"hash": string,"organisation_did": string,"prev_hash": string,"seq": number,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at": string,"fingerprint": string,"hash": string,"organisation_did": string,"prev_hash": string,"seq"?: number,"status": string
                  }
                  Update: {
                    "created_at"?: string,"fingerprint"?: string,"hash"?: string,"organisation_did"?: string,"prev_hash"?: string,"seq"?: number,"status"?: string
                  }
                  Relationships: [
                    
                  ]
                },"organisations": {
                  Row: {
                    "contact_email": string,"created_at": string,"did": string | null,"domain": string,"id": string,"name": string,"owner_user_id": string,"private_jwk_encrypted": string | null,"public_jwk": Json | null,"rejection_reason": string | null,"status": string,"type": string,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email": string,"created_at"?: string,"did"?: string | null,"domain": string,"id"?: string,"name": string,"owner_user_id": string,"private_jwk_encrypted"?: string | null,"public_jwk"?: Json | null,"rejection_reason"?: string | null,"status"?: string,"type": string,"verified_at"?: string | null
                  }
                  Update: {
                    "contact_email"?: string,"created_at"?: string,"did"?: string | null,"domain"?: string,"id"?: string,"name"?: string,"owner_user_id"?: string,"private_jwk_encrypted"?: string | null,"public_jwk"?: Json | null,"rejection_reason"?: string | null,"status"?: string,"type"?: string,"verified_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"share_items": {
                  Row: {
                    "credential_id": string,"share_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "credential_id": string,"share_id": string
                  }
                  Update: {
                    "credential_id"?: string,"share_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "share_items_credential_id_fkey"
      columns: ["credential_id"]
isOneToOne: false
      referencedRelation: "credentials"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "share_items_share_id_fkey"
      columns: ["share_id"]
isOneToOne: false
      referencedRelation: "shares"
      referencedColumns: ["id"]
    }
                  ]
                },"shares": {
                  Row: {
                    "created_at": string,"expires_at": string,"id": string,"last_opened_at": string | null,"open_count": number,"owner_user_id": string,"recipient": string,"revoked": boolean,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at": string,"id": string,"last_opened_at"?: string | null,"open_count"?: number,"owner_user_id": string,"recipient": string,"revoked"?: boolean,"token_hash": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"id"?: string,"last_opened_at"?: string | null,"open_count"?: number,"owner_user_id"?: string,"recipient"?: string,"revoked"?: boolean,"token_hash"?: string
                  }
                  Relationships: [
                    
                  ]
                },"trust_admins": {
                  Row: {
                    "user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "user_id": string
                  }
                  Update: {
                    "user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "account_exists":
{ Args: { "p_email": string }; Returns: boolean
                           },
"reset_demo_data":
{ Args: Record<PropertyKey, never>; Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
