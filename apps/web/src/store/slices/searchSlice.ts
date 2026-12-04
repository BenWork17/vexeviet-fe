import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type DepartureTimeSlotId = 'early-morning' | 'morning' | 'afternoon' | 'evening';

export interface SearchFilters {
  minPrice?: number;
  maxPrice?: number;
  busTypes?: string[];
  departureTimeSlots?: DepartureTimeSlotId[];
  departureTimeRange?: {
    start: string;
    end: string;
  };
  operators?: string[];
  minRating?: number;
  amenities?: string[];
}

export interface SearchState {
  filters: SearchFilters;
  sortBy: 'price' | 'duration' | 'departure' | 'rating';
  sortOrder: 'asc' | 'desc';
}

const initialState: SearchState = {
  filters: {
    minPrice: undefined,
    maxPrice: undefined,
    busTypes: [],
    departureTimeSlots: [],
    departureTimeRange: undefined,
    operators: [],
    minRating: undefined,
    amenities: [],
  },
  sortBy: 'price',
  sortOrder: 'asc',
};

export const searchSlice = createSlice({
  name: 'search',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<SearchFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setSortBy: (state, action: PayloadAction<'price' | 'duration' | 'departure' | 'rating'>) => {
      state.sortBy = action.payload;
    },
    setSortOrder: (state, action: PayloadAction<'asc' | 'desc'>) => {
      state.sortOrder = action.payload;
    },
    resetFilters: (state) => {
      state.filters = {
        minPrice: undefined,
        maxPrice: undefined,
        busTypes: [],
        departureTimeSlots: [],
        departureTimeRange: undefined,
        operators: [],
        minRating: undefined,
        amenities: [],
      };
    },
  },
});

export const { setFilters, setSortBy, setSortOrder, resetFilters } = searchSlice.actions;

export default searchSlice.reducer;
