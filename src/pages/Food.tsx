// src/pages/Food.tsx
import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../components/layouts/Header';
import Footer from '../components/layouts/Footer';
import RestaurantCard from '../components/Food/RestaurentCard';
import LoadingSpinner from '../components/ui/LoadSpinner';
import { RefreshCw, MapPin, Star, Filter } from 'lucide-react';
import type { UserLocation, Restaurant } from "../components/types/interfaces"

interface FoodPageLocationState {
  userLocation: UserLocation;
}

// Location storage utilities
const LOCATION_STORAGE_KEY = 'lokalMitra_userLocation';

const getLocationFromStorage = (): UserLocation | null => {
  try {
    const stored = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    return {
      latitude: data.latitude,
      longitude: data.longitude,
      city: data.city,
      error: null,
      loading: false
    };
  } catch (error) {
    console.warn('Error reading location from storage:', error);
    return null;
  }
};

const Food = () => {
  const location = useLocation();
  const locationState = location.state as FoodPageLocationState | null;
  const hasInitialized = useRef(false);
  const lastFetchedLocation = useRef<string>('');

  // Get location from storage first, then from navigation state
  const storedLocation = getLocationFromStorage();
  const initialLocation = locationState?.userLocation || storedLocation || {
    latitude: null,
    longitude: null,
    city: null,
    error: null,
    loading: false
  };

  const [userLocation, setUserLocation] = useState<UserLocation>(initialLocation);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<string>('rating');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [hasUserRequestedData, setHasUserRequestedData] = useState<boolean>(false);

  // Get cached restaurants for any location
  const getCachedRestaurants = (): Restaurant[] => {
    try {
      // Try to find cached data for current location first
      if (userLocation.latitude && userLocation.longitude) {
        const currentCacheKey = `food-data-${userLocation.latitude}-${userLocation.longitude}`;
        const cachedData = localStorage.getItem(currentCacheKey);
        if (cachedData) {
          const parsedData = JSON.parse(cachedData);
          if (Date.now() - parsedData.timestamp < 60 * 60 * 1000) { // 1 hour cache
            return parsedData.data || [];
          }
        }
      }

      // If no current location cache, try to find any cached restaurant data
      const allKeys = Object.keys(localStorage);
      const foodCacheKeys = allKeys.filter(key => key.startsWith('food-data-'));
      
      for (const key of foodCacheKeys) {
        try {
          const cachedData = localStorage.getItem(key);
          if (cachedData) {
            const parsedData = JSON.parse(cachedData);
            // Return even old cached data as fallback
            if (parsedData.data && Array.isArray(parsedData.data) && parsedData.data.length > 0) {
              console.log('Using fallback cached data from:', key);
              return parsedData.data;
            }
          }
        } catch (e) {
          console.warn('Error parsing cached data for key:', key, e);
        }
      }
    } catch (error) {
      console.warn('Error reading cached restaurants:', error);
    }
    return [];
  };

  // Get user's current location if needed
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setUserLocation(prev => ({
        ...prev,
        error: "Geolocation is not supported by this browser.",
        loading: false
      }));
      return;
    }

    setUserLocation(prev => ({ ...prev, loading: true, error: null }));
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1&zoom=16`
          );
          const data = await response.json();
          const cityName = data.address?.city || data.address?.town || data.address?.village || 'Your Location';
          
          const newLocation = {
            latitude: lat,
            longitude: lon,
            city: cityName,
            error: null,
            loading: false
          };
          
          setUserLocation(newLocation);
          
          // Save to localStorage
          try {
            localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify({
              latitude: lat,
              longitude: lon,
              city: cityName,
              timestamp: Date.now()
            }));
          } catch (e) {
            console.warn('Error saving location to storage:', e);
          }
        } catch (geoError) {
          console.warn('Error getting city name:', geoError);
          setUserLocation({
            latitude: lat,
            longitude: lon,
            city: 'Your Location',
            error: null,
            loading: false
          });
        }
      },
      (error) => {
        setUserLocation(prev => ({
          ...prev,
          error: error.message,
          loading: false
        }));
        
        // Show cached data even if location fails
        const cachedRestaurants = getCachedRestaurants();
        if (cachedRestaurants.length > 0) {
          setRestaurants(cachedRestaurants);
          setError(`${error.message} (showing cached results)`);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000
      }
    );
  };

  // Request location permission again
  const requestLocationAgain = () => {
    getCurrentLocation();
  };

  // Fetch restaurants data - only when explicitly requested
  const fetchRestaurants = async (forceRefresh: boolean = false) => {
    // Check if we have valid coordinates
    if (!userLocation.latitude || !userLocation.longitude) {
      const cachedRestaurants = getCachedRestaurants();
      if (cachedRestaurants.length > 0) {
        setRestaurants(cachedRestaurants);
        setError('Location not available (showing cached results)');
        return;
      }
      setError('Location coordinates not available. Please ensure location access is granted.');
      setLoading(false);
      return;
    }

    const cacheKey = `food-data-${userLocation.latitude}-${userLocation.longitude}`;
    
    // Check cache first unless force refresh
    if (!forceRefresh) {
      const cachedData = localStorage.getItem(cacheKey);
      if (cachedData) {
        try {
          const parsedData = JSON.parse(cachedData);
          if (Date.now() - parsedData.timestamp < 30 * 60 * 1000) { // 30 minutes cache
            console.log('Using cached restaurant data');
            setRestaurants(parsedData.data || []);
            setLoading(false);
            return;
          }
        } catch (cacheError) {
          console.warn('Error parsing cached data:', cacheError);
          localStorage.removeItem(cacheKey);
        }
      }
    }

    setLoading(true);
    setError(null);
    
    console.log('Fetching restaurants for coordinates:', userLocation.latitude, userLocation.longitude);
    
    try {
      const apiUrl = `http://127.0.0.1:8000/restaurants?lat=${userLocation.latitude}&lon=${userLocation.longitude}`;
      console.log('API URL:', apiUrl);
      
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(30000) // 30 second timeout
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('Received data:', data);
      
      if (data.success && data.restaurants && Array.isArray(data.restaurants)) {
        // Cache the data
        try {
          localStorage.setItem(cacheKey, JSON.stringify({
            data: data.restaurants,
            timestamp: Date.now()
          }));
        } catch (cacheError) {
          console.warn('Error caching data:', cacheError);
        }
        
        setRestaurants(data.restaurants);
        console.log('Set restaurants:', data.restaurants.length);
      } else {
        console.warn('Invalid data format received:', data);
        throw new Error('Invalid data format received from server');
      }
    } catch (err) {
      console.error('Error fetching restaurants:', err);
      let errorMessage = 'Failed to fetch restaurants';
      
      if (err instanceof Error) {
        if (err.name === 'TimeoutError') {
          errorMessage = 'Request timed out. Please check your connection and try again.';
        } else if (err.message.includes('Failed to fetch')) {
          errorMessage = 'Unable to connect to server. Please check if the API server is running.';
        } else {
          errorMessage = err.message;
        }
      }
      
      // Fallback to any cached data if available
      const cachedRestaurants = getCachedRestaurants();
      if (cachedRestaurants.length > 0) {
        setRestaurants(cachedRestaurants);
        setError(`${errorMessage} (showing cached results)`);
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  // Initialize with cached data on mount
  useEffect(() => {
    if (!hasInitialized.current) {
      hasInitialized.current = true;
      
      // Load cached restaurants immediately
      const cachedRestaurants = getCachedRestaurants();
      if (cachedRestaurants.length > 0) {
        setRestaurants(cachedRestaurants);
        console.log('Loaded cached restaurants on mount:', cachedRestaurants.length);
      }
      
      // If no location and no cached data, prompt for location
      if (!userLocation.latitude && !userLocation.longitude && cachedRestaurants.length === 0) {
        getCurrentLocation();
      }
    }
  }, []);

  // Handle location changes
  useEffect(() => {
    // Don't automatically fetch on location changes
    if (userLocation.latitude && userLocation.longitude) {
      const currentLocationKey = `${userLocation.latitude}-${userLocation.longitude}`;
      
      // Only fetch if this is a new location and user has explicitly requested data
      if (currentLocationKey !== lastFetchedLocation.current && hasUserRequestedData) {
        lastFetchedLocation.current = currentLocationKey;
        fetchRestaurants();
      }
    }
  }, [userLocation.latitude, userLocation.longitude, hasUserRequestedData]);

  // Manual refresh handler
  const handleRefresh = () => {
    console.log('Manual refresh triggered');
    setHasUserRequestedData(true);
    fetchRestaurants(true);
  };

  // Load restaurants for current location
  const handleLoadRestaurants = () => {
    setHasUserRequestedData(true);
    if (userLocation.latitude && userLocation.longitude) {
      fetchRestaurants();
    } else {
      getCurrentLocation();
    }
  };

  // Sort restaurants based on selected option
  const sortedRestaurants = [...restaurants].sort((a, b) => {
    switch (sortBy) {
      case 'rating':
        return (b.rating || 0) - (a.rating || 0);
      case 'reviews':
        return (b.reviews_count || 0) - (a.reviews_count || 0);
      case 'name':
        return (a.name || '').localeCompare(b.name || '');
      default:
        return 0;
    }
  });

  // Debug information
  console.log('Current state:', {
    loading,
    error,
    restaurantsCount: restaurants.length,
    userLocation,
    locationState,
    hasUserRequestedData
  });

  if (userLocation.loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header 
          userLocation={userLocation}
          searchQuery=""
          setSearchQuery={() => {}}
          requestLocationAgain={requestLocationAgain}
          openLocationModal={() => {}}
          handleSearch={() => {}}
        />
        <div className="container mx-auto px-4 py-8">
          <div className="text-center">
            <LoadingSpinner />
            <p className="mt-4 text-gray-600">Getting your location...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header 
        userLocation={userLocation}
        searchQuery=""
        setSearchQuery={() => {}}
        requestLocationAgain={() => {}}
        openLocationModal={() => {}}
        handleSearch={() => {}}
      />

      <main className="container mx-auto px-4 py-6">
        {/* Debug Info (remove in production) */}
        {/* {import.meta.env.MODE === 'development' && (
          <div className="mb-4 p-3 bg-yellow-100 rounded text-xs">
            <strong>Debug:</strong> Lat: {userLocation.latitude}, Lon: {userLocation.longitude}, 
            Restaurants: {restaurants.length}, Loading: {loading.toString()}, Error: {error || 'None'},
            HasRequested: {hasUserRequestedData.toString()}
          </div>
        )} */}

        {/* Page Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 mb-2">Local Restaurants</h1>
              <div className="flex items-center text-gray-600">
                <MapPin size={16} className="mr-1" />
                <span>Near {userLocation.city || 'Your Location'}</span>
              </div>
            </div>
            <button
              onClick={handleRefresh}
              disabled={loading}
              className={`flex items-center px-4 py-2 rounded-lg shadow-sm border border-gray-200 transition-colors ${
                loading 
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                  : 'bg-white hover:bg-gray-50'
              }`}
            >
              <RefreshCw size={18} className={`mr-2 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>
        </div>

        {/* Load Data Prompt - Show if no data and user hasn't requested yet */}
        {restaurants.length === 0 && !loading && !hasUserRequestedData && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-6 text-center">
            <div className="text-4xl mb-4">🍽️</div>
            <h2 className="text-xl font-semibold text-blue-800 mb-2">Discover Local Restaurants</h2>
            <p className="text-blue-600 mb-4">
              {userLocation.latitude 
                ? 'Ready to find great restaurants in your area?' 
                : 'Allow location access to find restaurants near you.'
              }
            </p>
            <button
              onClick={handleLoadRestaurants}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {userLocation.latitude ? 'Find Restaurants' : 'Enable Location & Find Restaurants'}
            </button>
          </div>
        )}

        {/* Filters - Only show if we have restaurants or are loading */}
        {(restaurants.length > 0 || loading) && (
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <Filter size={18} className="mr-2" />
                Filters
              </button>
              
              <div className="text-sm text-gray-600">
                {restaurants.length} restaurant{restaurants.length !== 1 ? 's' : ''} found
              </div>
            </div>

            {showFilters && (
              <div className="mt-4 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                <h3 className="font-medium text-gray-800 mb-3">Sort by</h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: 'rating', label: 'Highest Rating' },
                    { value: 'reviews', label: 'Most Reviews' },
                    { value: 'name', label: 'Name' }
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setSortBy(option.value)}
                      className={`px-3 py-1 rounded-full text-sm transition-colors ${
                        sortBy === option.value
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <LoadingSpinner />
            <p className="mt-4 text-gray-600">Finding restaurants near you...</p>
          </div>
        )}

        {/* Error Message */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <span className="text-red-600 mr-2">⚠️</span>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
            {!userLocation.latitude && restaurants.length === 0 && (
              <button
                onClick={handleLoadRestaurants}
                className="mt-2 text-sm text-red-600 underline hover:text-red-800"
              >
                Try getting location again
              </button>
            )}
          </div>
        )}
    {/* Summary Stats */}
        {restaurants.length > 0 && !loading && (
          <div className="mt-8 bg-white rounded-lg shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Area Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{restaurants.length}</div>
                <div className="text-sm text-gray-600">Total Restaurants</div>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center">
                  <Star size={16} className="text-yellow-400 mr-1" />
                  <span className="text-2xl font-bold text-gray-800">
                    {restaurants.length > 0 
                      ? Math.max(...restaurants.map(r => r.rating || 0)).toFixed(1)
                      : '0.0'
                    }
                  </span>
                </div>
                <div className="text-sm text-gray-600">Highest Rating</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {restaurants.length > 0
                    ? Math.round(restaurants.reduce((sum, r) => sum + (r.rating || 0), 0) / restaurants.length * 10) / 10
                    : 0
                  }
                </div>
                <div className="text-sm text-gray-600">Average Rating</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {restaurants.reduce((sum, r) => sum + (r.reviews_count || 0), 0).toLocaleString()}
                </div>
                <div className="text-sm text-gray-600">Total Reviews</div>
              </div>
            </div>
          </div>
        )}
        {/* Restaurants Grid */}
        {sortedRestaurants.length > 0 && !loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedRestaurants.map((restaurant, index) => (
              <RestaurantCard 
                key={restaurant.place_id || `restaurant-${index}`} 
                restaurant={restaurant} 
              />
            ))}
          </div>
        ) : !loading && hasUserRequestedData && restaurants.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4 text-4xl">🍽️</div>
            <h3 className="text-lg font-medium text-gray-600 mb-2">
              {error ? 'Unable to load restaurants' : 'No restaurants found'}
            </h3>
            <p className="text-gray-500 mb-4">
              {error 
                ? 'Please check your connection and try again.' 
                : 'Try refreshing or check back later for new listings.'
              }
            </p>
            <button
              onClick={handleRefresh}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : null}

    
      </main>

      <Footer />
    </div>
  );
};

export default Food;