import { Ride } from './ride.model';
import { Gender } from './user.model';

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

export interface RideRequestPin {
  request_id: string;
  passenger_id: string;
  pin_code: string;
  created_at: string;
}

export interface RideRequestPassenger {
  id: string;
  name: string;
  gender: Gender;
  avatar_url?: string;
}

export interface PassengerRideRequest extends RideRequest {
  ride?: Ride;
  pin?: RideRequestPin | RideRequestPin[] | null;
}

export interface DriverRideRequest extends RideRequest {
  passenger?: RideRequestPassenger;
  ride?: Ride;
}
