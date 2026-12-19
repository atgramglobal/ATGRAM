export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      account_reports: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          reason: string;
          reported_id: string;
          reporter_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          created_at?: string;
          id?: string;
          reason: string;
          reported_id: string;
          reporter_id: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          reason?: string;
          reported_id?: string;
          reporter_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "account_reports_reported_id_fkey";
            columns: ["reported_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      account_restrictions: {
        Row: {
          created_at: string;
          created_by: string;
          reason: string;
          until: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          reason: string;
          until?: string | null;
          user_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          reason?: string;
          until?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "account_restrictions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_audit_log: {
        Row: {
          action: string;
          actor_id: string;
          created_at: string;
          details: string | null;
          id: string;
          target: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          target?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          target?: string | null;
        };
        Relationships: [];
      };
      ai_alt_usage: {
        Row: {
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_alt_usage_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_conversations: {
        Row: {
          created_at: string;
          id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_conversations_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_gateway_state: {
        Row: {
          blocked: boolean;
          id: boolean;
          reason: string | null;
          status: number | null;
        };
        ComputedFields: never;
        Insert: {
          blocked?: boolean;
          id?: boolean;
          reason?: string | null;
          status?: number | null;
        };
        Update: {
          blocked?: boolean;
          id?: boolean;
          reason?: string | null;
          status?: number | null;
        };
        Relationships: [];
      };
      ai_messages: {
        Row: {
          content: string;
          conversation_id: string;
          created_at: string;
          id: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          conversation_id: string;
          created_at?: string;
          id?: string;
          role: string;
          user_id: string;
        };
        Update: {
          content?: string;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "ai_conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      article_purchases: {
        Row: {
          article_id: string;
          base_amount: number;
          base_currency: string;
          buyer_id: string;
          charged_amount: number | null;
          charged_currency: string | null;
          checkout_url: string | null;
          created_at: string;
          creator_amount: number | null;
          creator_id: string;
          fx_rate: number | null;
          id: string;
          paid_at: string | null;
          platform_fee: number | null;
          provider: string;
          provider_transaction_id: string | null;
          status: string;
          tx_ref: string;
        };
        ComputedFields: never;
        Insert: {
          article_id: string;
          base_amount: number;
          base_currency: string;
          buyer_id: string;
          charged_amount?: number | null;
          charged_currency?: string | null;
          checkout_url?: string | null;
          created_at?: string;
          creator_amount?: number | null;
          creator_id: string;
          fx_rate?: number | null;
          id?: string;
          paid_at?: string | null;
          platform_fee?: number | null;
          provider?: string;
          provider_transaction_id?: string | null;
          status?: string;
          tx_ref: string;
        };
        Update: {
          article_id?: string;
          base_amount?: number;
          base_currency?: string;
          buyer_id?: string;
          charged_amount?: number | null;
          charged_currency?: string | null;
          checkout_url?: string | null;
          created_at?: string;
          creator_amount?: number | null;
          creator_id?: string;
          fx_rate?: number | null;
          id?: string;
          paid_at?: string | null;
          platform_fee?: number | null;
          provider?: string;
          provider_transaction_id?: string | null;
          status?: string;
          tx_ref?: string;
        };
        Relationships: [
          {
            foreignKeyName: "article_purchases_article_id_fkey";
            columns: ["article_id"];
            isOneToOne: false;
            referencedRelation: "articles";
            referencedColumns: ["id"];
          },
        ];
      };
      articles: {
        Row: {
          author_name: string | null;
          content_type: string;
          cover_image_path: string | null;
          created_at: string;
          file_size: number;
          id: string;
          original_filename: string;
          price_amount: number | null;
          price_currency: string | null;
          storage_path: string;
          summary: string | null;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_name?: string | null;
          content_type?: string;
          cover_image_path?: string | null;
          created_at?: string;
          file_size: number;
          id?: string;
          original_filename: string;
          price_amount?: number | null;
          price_currency?: string | null;
          storage_path: string;
          summary?: string | null;
          title: string;
          user_id: string;
        };
        Update: {
          author_name?: string | null;
          content_type?: string;
          cover_image_path?: string | null;
          created_at?: string;
          file_size?: number;
          id?: string;
          original_filename?: string;
          price_amount?: number | null;
          price_currency?: string | null;
          storage_path?: string;
          summary?: string | null;
          title?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      blocks: {
        Row: {
          blocked_id: string;
          blocker_id: string;
          created_at: string;
        };
        ComputedFields: never;
        Insert: {
          blocked_id: string;
          blocker_id: string;
          created_at?: string;
        };
        Update: {
          blocked_id?: string;
          blocker_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey";
            columns: ["blocked_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey";
            columns: ["blocker_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      call_history: {
        Row: {
          answered_at: string | null;
          call_type: string;
          caller_id: string;
          created_at: string;
          duration_seconds: number;
          ended_at: string | null;
          id: string;
          receiver_id: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          answered_at?: string | null;
          call_type: string;
          caller_id: string;
          created_at?: string;
          duration_seconds?: number;
          ended_at?: string | null;
          id: string;
          receiver_id: string;
          status?: string;
        };
        Update: {
          answered_at?: string | null;
          call_type?: string;
          caller_id?: string;
          created_at?: string;
          duration_seconds?: number;
          ended_at?: string | null;
          id?: string;
          receiver_id?: string;
          status?: string;
        };
        Relationships: [];
      };
      channel_follows: {
        Row: {
          channel_id: string;
          created_at: string;
          follower_id: string;
        };
        ComputedFields: never;
        Insert: {
          channel_id: string;
          created_at?: string;
          follower_id: string;
        };
        Update: {
          channel_id?: string;
          created_at?: string;
          follower_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channel_follows_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channel_follows_follower_id_fkey";
            columns: ["follower_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      channel_post_comments: {
        Row: {
          body: string;
          channel_id: string;
          created_at: string;
          id: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          channel_id: string;
          created_at?: string;
          id?: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          body?: string;
          channel_id?: string;
          created_at?: string;
          id?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channel_post_comments_post_channel_fkey";
            columns: ["post_id", "channel_id"];
            isOneToOne: false;
            referencedRelation: "channel_posts";
            referencedColumns: ["id", "channel_id"];
          },
          {
            foreignKeyName: "channel_post_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      channel_posts: {
        Row: {
          author_id: string;
          body: string;
          channel_id: string;
          created_at: string;
          id: string;
          media_path: string | null;
          media_type: string | null;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          body?: string;
          channel_id: string;
          created_at?: string;
          id?: string;
          media_path?: string | null;
          media_type?: string | null;
        };
        Update: {
          author_id?: string;
          body?: string;
          channel_id?: string;
          created_at?: string;
          id?: string;
          media_path?: string | null;
          media_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "channel_posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "channel_posts_channel_id_fkey";
            columns: ["channel_id"];
            isOneToOne: false;
            referencedRelation: "channels";
            referencedColumns: ["id"];
          },
        ];
      };
      channels: {
        Row: {
          about: string;
          avatar_path: string | null;
          created_at: string;
          handle: string;
          id: string;
          name: string;
          owner_id: string;
        };
        ComputedFields: never;
        Insert: {
          about?: string;
          avatar_path?: string | null;
          created_at?: string;
          handle: string;
          id?: string;
          name: string;
          owner_id: string;
        };
        Update: {
          about?: string;
          avatar_path?: string | null;
          created_at?: string;
          handle?: string;
          id?: string;
          name?: string;
          owner_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "channels_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      comment_likes: {
        Row: {
          comment_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          comment_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          comment_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comment_likes_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comment_likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      comment_reports: {
        Row: {
          category: string;
          comment_id: string;
          created_at: string;
          id: string;
          post_id: string;
          reason: string;
          reporter_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          comment_id: string;
          created_at?: string;
          id?: string;
          post_id: string;
          reason: string;
          reporter_id: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Update: {
          category?: string;
          comment_id?: string;
          created_at?: string;
          id?: string;
          post_id?: string;
          reason?: string;
          reporter_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comment_reports_comment_id_fkey";
            columns: ["comment_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comment_reports_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comment_reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comment_reports_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      comments: {
        Row: {
          body: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          parent_id: string | null;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          parent_id?: string | null;
          post_id: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          parent_id?: string | null;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "comments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      communities: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          name: string;
          owner_id: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          name: string;
          owner_id: string;
          visibility?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "communities_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      community_members: {
        Row: {
          community_id: string;
          joined_at: string;
          role: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          community_id: string;
          joined_at?: string;
          role?: string;
          status?: string;
          user_id: string;
        };
        Update: {
          community_id?: string;
          joined_at?: string;
          role?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_members_community_id_fkey";
            columns: ["community_id"];
            isOneToOne: false;
            referencedRelation: "communities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      community_post_attachments: {
        Row: {
          community_id: string;
          created_at: string;
          file_name: string;
          file_size: number;
          id: string;
          mime_type: string;
          post_id: string;
          storage_path: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          community_id: string;
          created_at?: string;
          file_name: string;
          file_size: number;
          id?: string;
          mime_type: string;
          post_id: string;
          storage_path: string;
          user_id: string;
        };
        Update: {
          community_id?: string;
          created_at?: string;
          file_name?: string;
          file_size?: number;
          id?: string;
          mime_type?: string;
          post_id?: string;
          storage_path?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_post_attachments_community_id_fkey";
            columns: ["community_id"];
            isOneToOne: false;
            referencedRelation: "communities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_post_attachments_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "community_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_post_attachments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      community_post_reactions: {
        Row: {
          community_id: string;
          created_at: string;
          emoji: string;
          id: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          community_id: string;
          created_at?: string;
          emoji: string;
          id?: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          community_id?: string;
          created_at?: string;
          emoji?: string;
          id?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_post_reactions_community_id_fkey";
            columns: ["community_id"];
            isOneToOne: false;
            referencedRelation: "communities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_post_reactions_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "community_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_post_reactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      community_posts: {
        Row: {
          body: string;
          community_id: string;
          created_at: string;
          edited_at: string | null;
          id: string;
          reply_to_post_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          community_id: string;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          reply_to_post_id?: string | null;
          user_id: string;
        };
        Update: {
          body?: string;
          community_id?: string;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          reply_to_post_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_posts_community_id_fkey";
            columns: ["community_id"];
            isOneToOne: false;
            referencedRelation: "communities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_posts_reply_to_post_id_fkey";
            columns: ["reply_to_post_id"];
            isOneToOne: false;
            referencedRelation: "community_posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      direct_message_attachments: {
        Row: {
          created_at: string;
          file_name: string;
          file_size: number;
          id: string;
          message_id: string;
          mime_type: string;
          recipient_id: string;
          sender_id: string;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          file_name: string;
          file_size: number;
          id?: string;
          message_id: string;
          mime_type: string;
          recipient_id: string;
          sender_id: string;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          file_name?: string;
          file_size?: number;
          id?: string;
          message_id?: string;
          mime_type?: string;
          recipient_id?: string;
          sender_id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "direct_message_attachments_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "direct_message_attachments_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "direct_message_attachments_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      follow_requests: {
        Row: {
          created_at: string;
          requester_id: string;
          target_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          requester_id: string;
          target_id: string;
        };
        Update: {
          created_at?: string;
          requester_id?: string;
          target_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "follow_requests_requester_id_fkey";
            columns: ["requester_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "follow_requests_target_id_fkey";
            columns: ["target_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      follows: {
        Row: {
          created_at: string;
          follower_id: string;
          following_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          follower_id: string;
          following_id: string;
        };
        Update: {
          created_at?: string;
          follower_id?: string;
          following_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey";
            columns: ["follower_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "follows_following_id_fkey";
            columns: ["following_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_conversations: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          title: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_conversations_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_members: {
        Row: {
          conversation_id: string;
          joined_at: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          joined_at?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          joined_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_members_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_message_attachments: {
        Row: {
          conversation_id: string;
          created_at: string;
          file_name: string;
          file_size: number;
          id: string;
          message_id: string;
          mime_type: string;
          sender_id: string;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          created_at?: string;
          file_name: string;
          file_size: number;
          id?: string;
          message_id: string;
          mime_type: string;
          sender_id: string;
          storage_path: string;
        };
        Update: {
          conversation_id?: string;
          created_at?: string;
          file_name?: string;
          file_size?: number;
          id?: string;
          message_id?: string;
          mime_type?: string;
          sender_id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_message_attachments_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_attachments_message_conversation_fk";
            columns: ["message_id", "conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_messages";
            referencedColumns: ["id", "conversation_id"];
          },
          {
            foreignKeyName: "group_message_attachments_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "group_messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_attachments_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_message_pins: {
        Row: {
          conversation_id: string;
          created_at: string;
          message_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          created_at?: string;
          message_id: string;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          created_at?: string;
          message_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_message_pins_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_pins_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "group_messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_pins_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_message_reactions: {
        Row: {
          conversation_id: string;
          created_at: string;
          emoji: string;
          id: string;
          message_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          created_at?: string;
          emoji: string;
          id?: string;
          message_id: string;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          created_at?: string;
          emoji?: string;
          id?: string;
          message_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_message_reactions_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_reactions_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "group_messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_reactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_message_reads: {
        Row: {
          conversation_id: string;
          message_id: string;
          read_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          message_id: string;
          read_at?: string;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          message_id?: string;
          read_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_message_reads_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_reads_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "group_messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_message_reads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          id: string;
          reply_to_message_id: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          id?: string;
          reply_to_message_id?: string | null;
          sender_id: string;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          reply_to_message_id?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_messages_reply_to_message_id_fkey";
            columns: ["reply_to_message_id"];
            isOneToOne: false;
            referencedRelation: "group_messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_poll_votes: {
        Row: {
          created_at: string;
          option_index: number;
          poll_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          option_index: number;
          poll_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          option_index?: number;
          poll_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_poll_votes_poll_id_fkey";
            columns: ["poll_id"];
            isOneToOne: false;
            referencedRelation: "group_polls";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_poll_votes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      group_polls: {
        Row: {
          conversation_id: string;
          created_at: string;
          created_by: string;
          id: string;
          options: string[];
          question: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          created_at?: string;
          created_by: string;
          id?: string;
          options: string[];
          question: string;
        };
        Update: {
          conversation_id?: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          options?: string[];
          question?: string;
        };
        Relationships: [
          {
            foreignKeyName: "group_polls_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "group_polls_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      hidden_posts: {
        Row: {
          created_at: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "hidden_posts_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "hidden_posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      likes: {
        Row: {
          created_at: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "likes_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "likes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      marketplace_order_items: {
        Row: {
          created_at: string;
          currency: string;
          id: string;
          order_id: string;
          product_id: string | null;
          product_name: string;
          quantity: number;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          currency: string;
          id?: string;
          order_id: string;
          product_id?: string | null;
          product_name: string;
          quantity: number;
          unit_price: number;
        };
        Update: {
          created_at?: string;
          currency?: string;
          id?: string;
          order_id?: string;
          product_id?: string | null;
          product_name?: string;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "marketplace_order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "marketplace_orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "marketplace_order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "marketplace_products";
            referencedColumns: ["id"];
          },
        ];
      };
      marketplace_orders: {
        Row: {
          buyer_id: string;
          created_at: string;
          currency: string;
          delivery_address: string;
          delivery_phone: string;
          id: string;
          seller_id: string;
          status: string;
          subtotal: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          buyer_id: string;
          created_at?: string;
          currency: string;
          delivery_address: string;
          delivery_phone: string;
          id?: string;
          seller_id: string;
          status?: string;
          subtotal: number;
          updated_at?: string;
        };
        Update: {
          buyer_id?: string;
          created_at?: string;
          currency?: string;
          delivery_address?: string;
          delivery_phone?: string;
          id?: string;
          seller_id?: string;
          status?: string;
          subtotal?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "marketplace_orders_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "marketplace_orders_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      marketplace_products: {
        Row: {
          category: string;
          created_at: string;
          currency: string;
          description: string;
          id: string;
          image_url: string | null;
          name: string;
          price_value: number;
          seller_id: string;
          seller_name: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          currency: string;
          description?: string;
          id?: string;
          image_url?: string | null;
          name: string;
          price_value: number;
          seller_id: string;
          seller_name: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          currency?: string;
          description?: string;
          id?: string;
          image_url?: string | null;
          name?: string;
          price_value?: number;
          seller_id?: string;
          seller_name?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "marketplace_products_seller_id_fkey";
            columns: ["seller_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      marketplace_saved_products: {
        Row: {
          created_at: string;
          product_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          product_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          product_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "marketplace_saved_products_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "marketplace_products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "marketplace_saved_products_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      marketplace_sellers: {
        Row: {
          contact: string;
          country: string;
          created_at: string;
          shop_name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          contact: string;
          country: string;
          created_at?: string;
          shop_name: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          contact?: string;
          country?: string;
          created_at?: string;
          shop_name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "marketplace_sellers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      message_pins: {
        Row: {
          created_at: string;
          message_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          message_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          message_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_pins_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "message_pins_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      message_reactions: {
        Row: {
          created_at: string;
          emoji: string;
          message_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          emoji: string;
          message_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          emoji?: string;
          message_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey";
            columns: ["message_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "message_reactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          created_at: string;
          delivered_at: string | null;
          expires_at: string | null;
          id: string;
          read_at: string | null;
          recipient_id: string;
          reply_to_id: string | null;
          sender_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          delivered_at?: string | null;
          expires_at?: string | null;
          id?: string;
          read_at?: string | null;
          recipient_id: string;
          reply_to_id?: string | null;
          sender_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          delivered_at?: string | null;
          expires_at?: string | null;
          id?: string;
          read_at?: string | null;
          recipient_id?: string;
          reply_to_id?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_reply_to_id_fkey";
            columns: ["reply_to_id"];
            isOneToOne: false;
            referencedRelation: "messages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      mutes: {
        Row: {
          created_at: string;
          muted_id: string;
          muter_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          muted_id: string;
          muter_id: string;
        };
        Update: {
          created_at?: string;
          muted_id?: string;
          muter_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "mutes_muted_id_fkey";
            columns: ["muted_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "mutes_muter_id_fkey";
            columns: ["muter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      news_alert_comments: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          news_item_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          news_item_id: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          news_item_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "news_alert_comments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      news_presenter_videos: {
        Row: {
          created_at: string;
          created_by: string;
          headline: string;
          id: string;
          is_published: boolean;
          presenter: string;
          source_url: string | null;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          headline: string;
          id?: string;
          is_published?: boolean;
          presenter: string;
          source_url?: string | null;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          headline?: string;
          id?: string;
          is_published?: boolean;
          presenter?: string;
          source_url?: string | null;
          storage_path?: string;
        };
        Relationships: [];
      };
      notification_reads: {
        Row: {
          event_id: string;
          read_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          read_at?: string;
          user_id: string;
        };
        Update: {
          event_id?: string;
          read_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notification_reads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      post_media: {
        Row: {
          created_at: string;
          id: string;
          media_path: string;
          position: number;
          post_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          media_path: string;
          position?: number;
          post_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          media_path?: string;
          position?: number;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_media_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_music: {
        Row: {
          artist_name: string;
          created_at: string;
          post_id: string;
          track_title: string;
        };
        ComputedFields: never;
        Insert: {
          artist_name: string;
          created_at?: string;
          post_id: string;
          track_title: string;
        };
        Update: {
          artist_name?: string;
          created_at?: string;
          post_id?: string;
          track_title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_music_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: true;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      post_reposts: {
        Row: {
          created_at: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_reposts_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_reposts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      post_sounds: {
        Row: {
          clip_end_ms: number | null;
          clip_start_ms: number;
          created_at: string;
          post_id: string;
          sound_id: string;
        };
        ComputedFields: never;
        Insert: {
          clip_end_ms?: number | null;
          clip_start_ms?: number;
          created_at?: string;
          post_id: string;
          sound_id: string;
        };
        Update: {
          clip_end_ms?: number | null;
          clip_start_ms?: number;
          created_at?: string;
          post_id?: string;
          sound_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_sounds_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: true;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "post_sounds_sound_id_fkey";
            columns: ["sound_id"];
            isOneToOne: false;
            referencedRelation: "sounds";
            referencedColumns: ["id"];
          },
        ];
      };
      post_views: {
        Row: {
          id: string;
          post_id: string;
          viewed_at: string;
          viewer_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          post_id: string;
          viewed_at?: string;
          viewer_id: string;
        };
        Update: {
          id?: string;
          post_id?: string;
          viewed_at?: string;
          viewer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "post_views_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
        ];
      };
      posts: {
        Row: {
          alt_text: string | null;
          bg_gradient: string | null;
          caption: string | null;
          created_at: string;
          id: string;
          image_url: string;
          location: string | null;
          music_artist: string | null;
          music_link: string | null;
          music_title: string | null;
          pinned_comment_id: string | null;
          post_type: string;
          reel_effect: string;
          reel_speed: number;
          sub_profile_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          bg_gradient?: string | null;
          caption?: string | null;
          created_at?: string;
          id?: string;
          image_url: string;
          location?: string | null;
          music_artist?: string | null;
          music_link?: string | null;
          music_title?: string | null;
          pinned_comment_id?: string | null;
          post_type?: string;
          reel_effect?: string;
          reel_speed?: number;
          sub_profile_id?: string | null;
          user_id: string;
        };
        Update: {
          alt_text?: string | null;
          bg_gradient?: string | null;
          caption?: string | null;
          created_at?: string;
          id?: string;
          image_url?: string;
          location?: string | null;
          music_artist?: string | null;
          music_link?: string | null;
          music_title?: string | null;
          pinned_comment_id?: string | null;
          post_type?: string;
          reel_effect?: string;
          reel_speed?: number;
          sub_profile_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "posts_sub_profile_id_fkey";
            columns: ["sub_profile_id"];
            isOneToOne: false;
            referencedRelation: "sub_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_featured_posts: {
        Row: {
          created_at: string;
          id: string;
          position: number;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          position?: number;
          post_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          position?: number;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_featured_posts_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_featured_posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          cover_url: string | null;
          created_at: string;
          display_name: string | null;
          gender: string | null;
          id: string;
          interests: string[];
          is_private: boolean;
          is_verified: boolean;
          last_active_at: string | null;
          location: string | null;
          mention_privacy: string;
          profile_links: NonNullable<Json>;
          show_activity_status: boolean;
          social_accounts: NonNullable<Json>;
          theme_preference: string;
          username: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          cover_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          gender?: string | null;
          id: string;
          interests?: string[];
          is_private?: boolean;
          is_verified?: boolean;
          last_active_at?: string | null;
          location?: string | null;
          mention_privacy?: string;
          profile_links?: NonNullable<Json>;
          show_activity_status?: boolean;
          social_accounts?: NonNullable<Json>;
          theme_preference?: string;
          username: string;
          website?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          cover_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          gender?: string | null;
          id?: string;
          interests?: string[];
          is_private?: boolean;
          is_verified?: boolean;
          last_active_at?: string | null;
          location?: string | null;
          mention_privacy?: string;
          profile_links?: NonNullable<Json>;
          show_activity_status?: boolean;
          social_accounts?: NonNullable<Json>;
          theme_preference?: string;
          username?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      public_shares: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          kind: string;
          owner_id: string;
          target_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          kind: string;
          owner_id: string;
          target_id: string;
          title: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          kind?: string;
          owner_id?: string;
          target_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "public_shares_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reports: {
        Row: {
          category: string;
          created_at: string;
          id: string;
          post_id: string;
          reason: string;
          reporter_id: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          created_at?: string;
          id?: string;
          post_id: string;
          reason: string;
          reporter_id: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          id?: string;
          post_id?: string;
          reason?: string;
          reporter_id?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reports_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_posts: {
        Row: {
          created_at: string;
          post_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_posts_post_id_fkey";
            columns: ["post_id"];
            isOneToOne: false;
            referencedRelation: "posts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "saved_posts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      scheduled_messages: {
        Row: {
          body: string;
          conversation_id: string | null;
          created_at: string;
          id: string;
          recipient_id: string | null;
          scheduled_for: string;
          sender_id: string;
          sent_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          conversation_id?: string | null;
          created_at?: string;
          id?: string;
          recipient_id?: string | null;
          scheduled_for: string;
          sender_id: string;
          sent_at?: string | null;
          status?: string;
        };
        Update: {
          body?: string;
          conversation_id?: string | null;
          created_at?: string;
          id?: string;
          recipient_id?: string | null;
          scheduled_for?: string;
          sender_id?: string;
          sent_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "scheduled_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "group_conversations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scheduled_messages_recipient_id_fkey";
            columns: ["recipient_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scheduled_messages_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sounds: {
        Row: {
          audio_path: string;
          created_at: string;
          duration_ms: number | null;
          id: string;
          is_original: boolean;
          rights_confirmed: boolean;
          rights_territories: string[];
          sound_type: string;
          status: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          audio_path: string;
          created_at?: string;
          duration_ms?: number | null;
          id?: string;
          is_original?: boolean;
          rights_confirmed?: boolean;
          rights_territories?: string[];
          sound_type: string;
          status?: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          audio_path?: string;
          created_at?: string;
          duration_ms?: number | null;
          id?: string;
          is_original?: boolean;
          rights_confirmed?: boolean;
          rights_territories?: string[];
          sound_type?: string;
          status?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      stories: {
        Row: {
          caption: string | null;
          created_at: string;
          expires_at: string;
          id: string;
          media_path: string;
          media_type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
          media_path: string;
          media_type: string;
          user_id: string;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
          media_path?: string;
          media_type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stories_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_highlights: {
        Row: {
          created_at: string;
          id: string;
          media_path: string;
          media_type: string;
          title: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          media_path: string;
          media_type: string;
          title: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          media_path?: string;
          media_type?: string;
          title?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_highlights_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_reactions: {
        Row: {
          created_at: string;
          emoji: string;
          story_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          emoji: string;
          story_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          emoji?: string;
          story_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_reactions_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_reactions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_replies: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          sender_id: string;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          sender_id: string;
          story_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          sender_id?: string;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_replies_sender_id_fkey";
            columns: ["sender_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_replies_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_sticker_responses: {
        Row: {
          answer: string | null;
          choice_index: number | null;
          created_at: string;
          sticker_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          answer?: string | null;
          choice_index?: number | null;
          created_at?: string;
          sticker_id: string;
          user_id: string;
        };
        Update: {
          answer?: string | null;
          choice_index?: number | null;
          created_at?: string;
          sticker_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_sticker_responses_sticker_id_fkey";
            columns: ["sticker_id"];
            isOneToOne: false;
            referencedRelation: "story_stickers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_sticker_responses_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      story_stickers: {
        Row: {
          correct_option: number | null;
          created_at: string;
          id: string;
          kind: string;
          options: NonNullable<Json>;
          owner_id: string;
          prompt: string;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          correct_option?: number | null;
          created_at?: string;
          id?: string;
          kind: string;
          options?: NonNullable<Json>;
          owner_id: string;
          prompt: string;
          story_id: string;
        };
        Update: {
          correct_option?: number | null;
          created_at?: string;
          id?: string;
          kind?: string;
          options?: NonNullable<Json>;
          owner_id?: string;
          prompt?: string;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_stickers_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_stickers_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_views: {
        Row: {
          story_id: string;
          viewed_at: string;
          viewer_id: string;
        };
        ComputedFields: never;
        Insert: {
          story_id: string;
          viewed_at?: string;
          viewer_id: string;
        };
        Update: {
          story_id?: string;
          viewed_at?: string;
          viewer_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_views_viewer_id_fkey";
            columns: ["viewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      sub_profiles: {
        Row: {
          bio: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          owner_id: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          owner_id: string;
          username: string;
        };
        Update: {
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          owner_id?: string;
          username?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sub_profiles_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_follow_request: {
        Args: { _requester: string };
        Returns: undefined;
      };
      admin_stats: { Args: Record<PropertyKey, never>; Returns: Json };
      can_moderate_community: {
        Args: { _community: string; _user: string };
        Returns: boolean;
      };
      can_request_community: {
        Args: { _community: string; _status: string };
        Returns: boolean;
      };
      can_view_posts_of: { Args: { _owner: string }; Returns: boolean };
      can_view_story_sticker: {
        Args: { _story: string; _user: string };
        Returns: boolean;
      };
      get_post_view_counts: {
        Args: { p_post_ids: string[] };
        Returns: {
          post_id: string;
          view_count: number;
        }[];
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_blocked_between: { Args: { _a: string; _b: string }; Returns: boolean };
      is_channel_follower: {
        Args: { _channel: string; _user: string };
        Returns: boolean;
      };
      is_channel_owner: {
        Args: { _channel: string; _user: string };
        Returns: boolean;
      };
      is_community_member: {
        Args: { _community: string; _user: string };
        Returns: boolean;
      };
      is_community_owner: {
        Args: { _community: string; _user: string };
        Returns: boolean;
      };
      is_community_participant: {
        Args: { _community: string; _user: string };
        Returns: boolean;
      };
      is_community_public: { Args: { _community: string }; Returns: boolean };
      is_group_admin: {
        Args: { _conversation: string; _user: string };
        Returns: boolean;
      };
      is_group_member: {
        Args: { _conversation: string; _user: string };
        Returns: boolean;
      };
      is_public_channel: { Args: { _channel: string }; Returns: boolean };
      is_staff: { Args: { _user_id: string }; Returns: boolean };
      is_suspended: { Args: { _user_id: string }; Returns: boolean };
      is_user_online: { Args: { _user: string }; Returns: boolean };
      notification_activity: {
        Args: Record<PropertyKey, never>;
        Returns: {
          actor_id: string;
          created_at: string;
          event_id: string;
          is_read: boolean;
          kind: string;
          post_id: string;
          profile: Json;
        }[];
      };
      place_marketplace_order: {
        Args: {
          p_currency: string;
          p_delivery_address: string;
          p_delivery_phone: string;
          p_items: Json;
          p_seller_id: string;
        };
        Returns: string;
      };
      process_due_scheduled_messages: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      public_share_lookup: {
        Args: { share_id: string };
        Returns: {
          description: string;
          id: string;
          kind: string;
          title: string;
        }[];
      };
      purge_expired_comments: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      purge_expired_direct_messages: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      record_post_view: { Args: { p_post_id: string }; Returns: number };
      reserve_alt_text_request: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      touch_activity: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
    Enums: {
      app_role: "admin" | "moderator" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const;
