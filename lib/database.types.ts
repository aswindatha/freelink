export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      clicks: {
        Row: {
          country: string | null;
          created_at: string;
          device_type: string | null;
          id: string;
          link_id: string;
          referrer: string | null;
        };
        Insert: {
          country?: string | null;
          created_at?: string;
          device_type?: string | null;
          id?: string;
          link_id: string;
          referrer?: string | null;
        };
        Update: {
          country?: string | null;
          created_at?: string;
          device_type?: string | null;
          id?: string;
          link_id?: string;
          referrer?: string | null;
        };
        Relationships: [];
      };
      links: {
        Row: {
          code: string;
          created_at: string;
          destination_url: string;
          domain_id: string | null;
          expires_at: string | null;
          id: string;
          is_active: boolean;
          org_id: string | null;
          password_hash: string | null;
          user_id: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          destination_url: string;
          domain_id?: string | null;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          org_id?: string | null;
          password_hash?: string | null;
          user_id: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          destination_url?: string;
          domain_id?: string | null;
          expires_at?: string | null;
          id?: string;
          is_active?: boolean;
          org_id?: string | null;
          password_hash?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          owner_id: string | null;
          plan: "free" | "pro" | "team";
          is_personal: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          owner_id?: string | null;
          plan?: "free" | "pro" | "team";
          is_personal?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          owner_id?: string | null;
          plan?: "free" | "pro" | "team";
          is_personal?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      organization_members: {
        Row: {
          org_id: string;
          user_id: string;
          role: "owner" | "admin" | "member";
          joined_at: string;
        };
        Insert: {
          org_id: string;
          user_id: string;
          role?: "owner" | "admin" | "member";
          joined_at?: string;
        };
        Update: {
          org_id?: string;
          user_id?: string;
          role?: "owner" | "admin" | "member";
          joined_at?: string;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          id: string;
          org_id: string;
          email: string;
          role: "owner" | "admin" | "member";
          token: string;
          status: "pending" | "accepted" | "revoked" | "expired";
          created_by: string | null;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          email: string;
          role?: "owner" | "admin" | "member";
          token?: string;
          status?: "pending" | "accepted" | "revoked" | "expired";
          created_by?: string | null;
          expires_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          email?: string;
          role?: "owner" | "admin" | "member";
          token?: string;
          status?: "pending" | "accepted" | "revoked" | "expired";
          created_by?: string | null;
          expires_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      domains: {
        Row: {
          id: string;
          org_id: string;
          hostname: string;
          status: "pending" | "verified" | "active" | "failed";
          verification_token: string | null;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          org_id: string;
          hostname: string;
          status?: "pending" | "verified" | "active" | "failed";
          verification_token?: string | null;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          org_id?: string;
          hostname?: string;
          status?: "pending" | "verified" | "active" | "failed";
          verification_token?: string | null;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      stripe_customers: {
        Row: {
          org_id: string;
          customer_id: string;
          email: string | null;
          created_at: string;
        };
        Insert: {
          org_id: string;
          customer_id: string;
          email?: string | null;
          created_at?: string;
        };
        Update: {
          org_id?: string;
          customer_id?: string;
          email?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      stripe_subscriptions: {
        Row: {
          org_id: string;
          subscription_id: string | null;
          price_id: string | null;
          status: string | null;
          current_period_end: string | null;
          plan: "free" | "pro" | "team";
          updated_at: string;
        };
        Insert: {
          org_id: string;
          subscription_id?: string | null;
          price_id?: string | null;
          status?: string | null;
          current_period_end?: string | null;
          plan?: "free" | "pro" | "team";
          updated_at?: string;
        };
        Update: {
          org_id?: string;
          subscription_id?: string | null;
          price_id?: string | null;
          status?: string | null;
          current_period_end?: string | null;
          plan?: "free" | "pro" | "team";
          updated_at?: string;
        };
        Relationships: [];
      };
      stripe_events: {
        Row: {
          id: string;
          type: string | null;
          received_at: string;
        };
        Insert: {
          id: string;
          type?: string | null;
          received_at?: string;
        };
        Update: {
          id?: string;
          type?: string | null;
          received_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      link_analytics: {
        Args: { p_link_id: string };
        Returns: Json;
      };
      link_click_counts: {
        Args: { p_org: string };
        Returns: { link_id: string; clicks: number }[];
      };
      ensure_personal_org: {
        Args: { [_ in never]: never };
        Returns: string;
      };
      create_organization: {
        Args: { p_name: string };
        Returns: string;
      };
      is_org_member: {
        Args: { p_org: string };
        Returns: boolean;
      };
      org_role: {
        Args: { p_org: string };
        Returns: string;
      };
      accept_invitation: {
        Args: { p_token: string };
        Returns: string;
      };
      org_members: {
        Args: { p_org: string };
        Returns: {
          user_id: string;
          role: string;
          joined_at: string;
          email: string;
        }[];
      };
    },
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
