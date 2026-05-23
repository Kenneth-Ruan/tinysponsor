export interface Publisher {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
}

export interface Sponsor {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
}

export interface Site {
  id: string;
  publisher_id: string;
  name: string;
  domain: string;
  created_at: string;
}

export interface AdSlot {
  id: string;
  site_id: string;
  name: string;
  width: number;
  height: number;
  price_per_day: number;
  min_days: number;
  max_days: number;
  is_active: boolean;
  created_at: string;
  site?: Site;
}

export type BookingStatus =
  | 'pending_payment'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'live'
  | 'expired';

export interface Booking {
  id: string;
  slot_id: string;
  sponsor_id: string | null;
  sponsor_email: string;
  sponsor_name: string | null;
  dest_url: string;
  image_url: string;
  start_date: string;
  end_date: string;
  total_days: number;
  total_amount: number;
  status: BookingStatus;
  stripe_session_id: string | null;
  stripe_refund_id: string | null;
  publisher_note: string | null;
  created_at: string;
  ad_slot?: AdSlot;
}
