export type RideRequestStatus = 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'expired';

export interface RideRequest {
  id: string;
  ride_id: string;
  passenger_id: string;
  status: RideRequestStatus;
  meeting_point_requested?: string;
  pin_code?: string;
  expires_at?: string;
  created_at: string;
  validated_at?: string | null;
}
