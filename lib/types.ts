export type Locale = "ps" | "en";
export type ListingType = "rent" | "sale";
export type PropertyType = "house" | "apartment" | "villa" | "shop" | "office" | "land" | "warehouse" | "commercial" | "farm" | "guesthouse" | "other";
export type PropertyStatus = "draft" | "pending" | "active" | "rejected" | "suspended" | "sold" | "rented" | "expired" | "archived";
export type Role = "user" | "owner" | "agent" | "admin" | "super_admin";

export interface Property {
  id: string;
  slug?: string;
  owner_id?: string | null;
  listing_type: ListingType;
  property_type: PropertyType;
  title_ps: string;
  title_en: string;
  description_ps: string;
  description_en: string;
  price: number;
  currency: "AFN" | "USD";
  rent_period?: "month" | "year" | "day" | null;
  bedrooms: number;
  bathrooms: number;
  kitchens: number;
  living_rooms: number;
  floors: number;
  area_m2: number;
  land_area_m2?: number;
  year_built?: number;
  furnished: boolean;
  facilities: string[];
  images: string[];
  video_url?: string;
  tour_url?: string;
  floor_plan_url?: string;
  latitude?: number | null;
  longitude?: number | null;
  is_featured?: boolean;
  featured_until?: string | null;
  expires_at?: string | null;
  province_en: string;
  province_ps: string;
  district_en: string;
  district_ps: string;
  area: string;
  address?: string;
  contact_name: string;
  contact_phone: string;
  contact_whatsapp: string;
  status: PropertyStatus;
  verified: boolean;
  featured: boolean;
  views: number;
  favorites_count?: number;
  is_sample?: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  role: Role;
  verified?: boolean;
  created_at?: string;
  avatar_url?: string;
  company_name?: string;
  bio?: string;
  agency_name?: string;
  license_no?: string;
  service_areas?: string[];
  suspended?: boolean;
}

export const FACILITIES = ["electricity","water","gas","internet","heating","ac","parking","security","elevator","generator","solar","garden","balcony","furniture","kitchen","storage"] as const;
export const PROPERTY_TYPES: PropertyType[] = ["house","apartment","villa","shop","office","land","warehouse","commercial","farm","guesthouse","other"];

export interface Conversation { id: string; property_id?: string | null; buyer_id: string; owner_id: string; property_title?: string; last_message?: string; last_at?: string; created_at: string }
export interface ChatMessage { id: string; conversation_id: string; sender_id: string; body: string; read_at?: string | null; created_at: string }
export interface AppNotification { id: string; user_id: string; type: string; title_ps: string; title_en: string; body_ps?: string; body_en?: string; link?: string; is_read: boolean; created_at: string }
export interface Review { id: string; reviewer_id: string; target_id: string; property_id?: string | null; rating: number; comment_ps?: string; comment_en?: string; reviewer_name?: string; created_at: string }
export interface SavedSearch { id: string; user_id?: string; name: string; criteria: Record<string, string>; created_at: string }
export interface BlogPost { id: string; slug: string; title_ps: string; title_en: string; excerpt_ps?: string; excerpt_en?: string; body_ps: string; body_en: string; cover_url?: string; published: boolean; created_at: string }
export interface PriceHistory { id: string; property_id: string; old_price: number; new_price: number; currency: string; created_at: string }
