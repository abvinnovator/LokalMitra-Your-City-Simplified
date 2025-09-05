
import type { ReactNode } from 'react';

export interface UserLocation {
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  error: string | null;
  loading: boolean;
}

export interface LocationSuggestion {
  display_name: string;
  lat: string;
  lon: string;
}

export interface Category {
  id: string;
  name: string;
  icon: ReactNode;
  color: string;
  gradient: string;
}

export interface Restaurant {
  name: string;
  address: string;
  rating: number;
  reviews_count: number;
  phone?: string;
  website?: string | null;
  place_id: string;
  data_id?: string;
  data_cid?: string;
  gps_coordinates: {
    latitude: number;
    longitude: number;
  };
  thumbnail?: string;
  type?: string;
  hours?: string;
  service_options?: {
    dine_in?: boolean;
    curbside_pickup?: boolean;
    no_contact_delivery?: boolean;
  };
  reviews?: RestaurantReview[];
  lokal_score?: number;
  total_reviews_text?: number;
}

export interface RestaurantReview {
  author: string;
  author_reviews_count: number;
  rating: number;
  text: string;
  date: string;
  likes: number;
  images?: string[];
  response_from_owner?: Record<string, any>;
}

export interface RestaurantApiResponse {
  success: boolean;
  latitude: number;
  longitude: number;
  radius: number;
  count: number;
  restaurants: Restaurant[];
  summary: {
    total_restaurants: number;
    total_reviews_collected: number;
    average_rating: number;
  };
}