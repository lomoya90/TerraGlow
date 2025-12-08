
export interface CountryFeature {
  type: string;
  id: string;
  properties: {
    name: string;
    id?: string;
    [key: string]: any;
  };
  geometry: {
    type: string;
    coordinates: any[];
  };
}

export interface GeoJSONData {
  type: string;
  features: CountryFeature[];
}

export interface VisitedPlace {
  id: string;
  name: string; // The display name (e.g., "Eiffel Tower")
  country?: string; // The country name for context
  date: string;
  notes?: string;
  aiBadge?: string;
  lat?: number; // Latitude
  lng?: number; // Longitude
}

export interface TravelStats {
  totalCountries: number;
  percentageWorld: number;
  continentBreakdown: Record<string, number>;
}

export enum ViewMode {
  GLOBE = 'GLOBE',
  LIST = 'LIST',
  STATS = 'STATS',
  AI_INSIGHT = 'AI_INSIGHT',
  SEARCH = 'SEARCH',
  PANORAMA = 'PANORAMA' // Added Panorama Mode
}
