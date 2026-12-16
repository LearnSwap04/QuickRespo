import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Category } from '../models/category.model';
import {
  GeocodedLocation,
  NearbyPlacesResponse,
  Place,
  SearchHistoryItem,
} from '../models/place.model';
import { ApiResponse } from '../models/user.model';

@Injectable({ providedIn: 'root' })
export class PlacesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/places`;

  getCategories(): Observable<Category[]> {
    return this.http
      .get<ApiResponse<{ categories: Category[] }>>(`${this.apiUrl}/categories`)
      .pipe(map((res) => res.data.categories));
  }

  searchNearby(
    lat: number,
    lng: number,
    category: string,
    radiusMeters: number
  ): Observable<NearbyPlacesResponse> {
    const params = new HttpParams()
      .set('lat', lat)
      .set('lng', lng)
      .set('category', category)
      .set('radius', radiusMeters);

    return this.http
      .get<ApiResponse<NearbyPlacesResponse>>(`${this.apiUrl}/nearby`, { params })
      .pipe(map((res) => res.data));
  }

  getPlaceDetails(id: string): Observable<Place> {
    return this.http
      .get<ApiResponse<{ place: Place }>>(`${this.apiUrl}/${encodeURIComponent(id)}`)
      .pipe(map((res) => res.data.place));
  }

  geocode(query: string): Observable<GeocodedLocation[]> {
    const params = new HttpParams().set('q', query);
    return this.http
      .get<ApiResponse<{ locations: GeocodedLocation[] }>>(`${this.apiUrl}/geocode`, {
        params,
      })
      .pipe(map((res) => res.data.locations));
  }

  getSearchHistory(): Observable<SearchHistoryItem[]> {
    return this.http
      .get<ApiResponse<{ history: SearchHistoryItem[] }>>(
        `${environment.apiUrl}/user/history`
      )
      .pipe(map((res) => res.data.history));
  }
}
