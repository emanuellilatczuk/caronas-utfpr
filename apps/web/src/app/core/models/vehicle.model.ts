export interface Vehicle {
  id: string;
  user_id: string;
  brand_model: string;
  color: string;
  plate: string;
  seats: number;
  created_at: string;
}

export type CreateVehicleDto = Omit<Vehicle, 'id' | 'user_id' | 'created_at'>;
export type UpdateVehicleDto = Partial<CreateVehicleDto>;

export interface VehicleWithLock extends Vehicle {
  hasActiveRides: boolean;
}
