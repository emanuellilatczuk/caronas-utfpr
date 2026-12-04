import { Injectable } from '@angular/core';
import { DriverRideRequest, PassengerRideRequest } from '../models/ride-request.model';
import { Ride } from '../models/ride.model';

const CACHE_PREFIX = 'passai_offline_cache:';

@Injectable({
  providedIn: 'root',
})
export class OfflineCacheService {
  saveMyRides(userId: string, rides: Ride[]): void {
    this.writeJson(this.buildKey(userId, 'my_rides'), rides);
  }

  getMyRides(userId: string): Ride[] | null {
    return this.readJson<Ride[]>(this.buildKey(userId, 'my_rides'));
  }

  saveRideDetail(userId: string, ride: Ride): void {
    this.writeJson(this.buildKey(userId, `ride_detail:${ride.id}`), ride);
  }

  getRideDetail(userId: string, rideId: string): Ride | null {
    return this.readJson<Ride>(this.buildKey(userId, `ride_detail:${rideId}`));
  }

  savePassengerRequests(userId: string, requests: PassengerRideRequest[]): void {
    this.writeJson(this.buildKey(userId, 'passenger_requests'), requests);
  }

  getPassengerRequests(userId: string): PassengerRideRequest[] | null {
    return this.readJson<PassengerRideRequest[]>(this.buildKey(userId, 'passenger_requests'));
  }

  saveDriverRequests(userId: string, rideId: string, requests: DriverRideRequest[]): void {
    this.writeJson(this.buildKey(userId, `driver_requests:${rideId}`), requests);
  }

  getDriverRequests(userId: string, rideId: string): DriverRideRequest[] | null {
    return this.readJson<DriverRideRequest[]>(
      this.buildKey(userId, `driver_requests:${rideId}`),
    );
  }

  clearAll(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(CACHE_PREFIX)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach((key) => localStorage.removeItem(key));
  }

  private buildKey(userId: string, scope: string): string {
    return `${CACHE_PREFIX}${userId}:${scope}`;
  }

  private writeJson(key: string, value: unknown): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignora falhas de quota/armazenamento para não interromper o fluxo online
    }
  }

  private readJson<T>(key: string): T | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }

    try {
      const raw = localStorage.getItem(key);
      if (raw === null) {
        return null;
      }
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }
}
