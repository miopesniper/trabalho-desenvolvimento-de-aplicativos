export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  created_at: string | null;
};

export type Category = {
  id: number;
  name: string;
};

export type Location = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  address: string | null;
};

export type LocationInput = {
  name: string;
  latitude: number;
  longitude: number;
  address?: string | null;
};

export type EventWithDetails = {
  id: number;
  name: string;
  description: string | null;
  event_date: string; // 'YYYY-MM-DD'
  event_time: string; // 'HH:MM:SS'
  price: number;
  image_url: string | null;
  image_path: string | null;
  created_by: string | null;
  category_id: number;
  category_name: string;
  location_id: number;
  location_name: string;
  latitude: number;
  longitude: number;
  address: string | null;
};

export type EventInput = {
  name: string;
  description?: string | null;
  event_date: string; // 'YYYY-MM-DD'
  event_time: string; // 'HH:MM'
  price: number;
  category_id: number;
  location_id: number;
  image_path?: string | null; // vindo de api.uploadImage()
};
