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
}

export const FACILITIES = ["electricity","water","gas","internet","heating","ac","parking","security","elevator","generator","solar","garden","balcony","furniture","kitchen","storage"] as const;
export const PROPERTY_TYPES: PropertyType[] = ["house","apartment","villa","shop","office","land","warehouse","commercial","farm","guesthouse","other"];
