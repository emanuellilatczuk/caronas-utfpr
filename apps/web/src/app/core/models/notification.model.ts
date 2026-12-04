export type NotificationType =
  | 'request_received'
  | 'request_rejected'
  | 'request_expired'
  | 'booking_cancelled'
  | 'ride_cancelled';

export interface Notification {
  id: string;
  user_id: string;
  ride_id: string;
  type: NotificationType;
  message: string;
  read_at: string | null;
  created_at: string;
}
