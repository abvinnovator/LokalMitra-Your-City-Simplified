import { useState, useEffect } from 'react';
import Header from "../components/layouts/Header";
import Footer from '../components/layouts/Footer';
import Categories from '../components/home/Categories';
import Highlights from '../components/home/Highlights';
import type { UserLocation, LocationSuggestion, Category } from "../components/types/interfaces"
import {  LucideNewspaper, Utensils } from 'lucide-react';

// Location storage utilities
const LOCATION_STORAGE_KEY = 'lokalMitra_userLocation';

const saveLocationToStorage = (location: UserLocation) => {
  try {
    const locationData = {
      latitude: location.latitude,
      longitude: location.longitude,
      city: location.city,
      timestamp: Date.now()
    };
    localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(locationData));
  } catch (error) {
    console.warn('Error saving location to storage:', error);
  }
};

const getLocationFromStorage = (): UserLocation | null => {
  try {
    const stored = localStorage.getItem(LOCATION_STORAGE_KEY);
    if (!stored) return null;
    
    const data = JSON.parse(stored);
    // Check if stored location is less than 24 hours old
    if (Date.now() - data.timestamp > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(LOCATION_STORAGE_KEY);
      return null;
    }
    
    return {
      latitude: data.latitude,
      longitude: data.longitude,
      city: data.city,
      error: null,
      loading: false
    };
  } catch (error) {
    console.warn('Error reading location from storage:', error);
    localStorage.removeItem(LOCATION_STORAGE_KEY);
    return null;
  }
};

const Home = () => {
  const [userLocation, setUserLocation] = useState<UserLocation>(() => {
    // Initialize with stored location if available
    const storedLocation = getLocationFromStorage();
    if (storedLocation) {
      return storedLocation;
    }
    
    return {
      latitude: null,
      longitude: null,
      city: null,
      error: null,
      loading: false // Don't auto-load on first visit
    };
  });
  
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showLocationModal, setShowLocationModal] = useState<boolean>(false);
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [isSearchingLocations, setIsSearchingLocations] = useState<boolean>(false);
  const [hasRequestedLocation, setHasRequestedLocation] = useState<boolean>(false);

  // Categories data with gradients
  const categories: Category[] = [
    { 
      id: 'food', 
      name: 'Food', 
      icon: <Utensils />, 
      color: 'bg-orange-500',
      gradient: 'bg-gradient-to-r from-orange-400 to-orange-600'
    },
    { 
      id: 'news', 
      name: 'News', 
      icon: <LucideNewspaper />, 
      color: 'bg-blue-500',
      gradient: 'bg-gradient-to-r from-blue-400 to-blue-600'
    },
    // { 
    //   id: 'entertainment', 
    //   name: 'Entertainment', 
    //   icon: <Clapperboard />, 
    //   color: 'bg-purple-500',
    //   gradient: 'bg-gradient-to-r from-purple-400 to-purple-600'
    // },
    // { 
    //   id: 'education', 
    //   name: 'Education', 
    //   icon: <University />, 
    //   color: 'bg-green-500',
    //   gradient: 'bg-gradient-to-r from-green-400 to-green-600'
    // },
  ];

  // Get nearby locations based on coordinates
  const getNearbyLocations = async (lat: number, lon: number): Promise<LocationSuggestion[]> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&addressdetails=1&zoom=16`
      );
      const data = await response.json();
      
      // Extract the address components
      const address = data.address;
      
      // Create location suggestions based on available address components
      const suggestions: LocationSuggestion[] = [];
      
      // Add different combinations of locality and city
      if (address.village && address.city) {
        suggestions.push({
          display_name: `${address.village}, ${address.city}`,
          lat: lat.toString(),
          lon: lon.toString()
        });
      }
      
      if (address.suburb && address.city) {
        suggestions.push({
          display_name: `${address.suburb}, ${address.city}`,
          lat: lat.toString(),
          lon: lon.toString()
        });
      }
      
      if (address.town) {
        suggestions.push({
          display_name: address.town,
          lat: lat.toString(),
          lon: lon.toString()
        });
      }
      
      if (address.city) {
        suggestions.push({
          display_name: address.city,
          lat: lat.toString(),
          lon: lon.toString()
        });
      }
      
      if (address.county) {
        suggestions.push({
          display_name: address.county,
          lat: lat.toString(),
          lon: lon.toString()
        });
      }
      
      if (address.state) {
        suggestions.push({
          display_name: address.state,
          lat: lat.toString(),
          lon: lon.toString()
        });
      }
      
      // Add the full display name as a fallback
      if (data.display_name) {
        // Shorten the display name to the first two parts
        const parts = data.display_name.split(',');
        if (parts.length > 2) {
          suggestions.push({
            display_name: `${parts[0]}, ${parts[1]}`,
            lat: lat.toString(),
            lon: lon.toString()
          });
        } else {
          suggestions.push({
            display_name: data.display_name,
            lat: lat.toString(),
            lon: lon.toString()
          });
        }
      }
      
      // Remove duplicates
      const uniqueSuggestions = suggestions.filter((suggestion, index, self) =>
        index === self.findIndex((s) => s.display_name === suggestion.display_name)
      );
      
      return uniqueSuggestions;
    } catch (error) {
      console.error("Error getting nearby locations:", error);
      return [];
    }
  };

  // Search for locations based on query
  const searchLocations = async (query: string): Promise<LocationSuggestion[]> => {
    if (!query || query.length < 2) return [];
    
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1&limit=5`
      );
      const data = await response.json();
      
      return data.map((item: any) => ({
        display_name: item.display_name,
        lat: item.lat,
        lon: item.lon
      }));
    } catch (error) {
      console.error("Error searching locations:", error);
      return [];
    }
  };

  // Get user's current location - only when explicitly requested
  const requestCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setUserLocation(prev => ({
        ...prev,
        error: "Geolocation is not supported by this browser.",
        loading: false
      }));
      return;
    }

    setUserLocation(prev => ({ ...prev, loading: true, error: null }));
    setHasRequestedLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        console.log('Got user location:', { lat, lon });
        
        // Get nearby locations for the user to choose from
        const nearbyLocations = await getNearbyLocations(lat, lon);
        setLocationSuggestions(nearbyLocations);
        
        // Set the first suggestion as default
        const newLocation: UserLocation = {
          latitude: lat,
          longitude: lon,
          city: nearbyLocations.length > 0 ? nearbyLocations[0].display_name : "Your Location",
          error: null,
          loading: false
        };

        setUserLocation(newLocation);
        saveLocationToStorage(newLocation);
      },
      (error) => {
        console.error('Geolocation error:', error);
        setUserLocation(prev => ({
          ...prev,
          error: error.message,
          loading: false
        }));
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000
      }
    );
  };

  // Only request location on first visit if not stored
  useEffect(() => {
    const storedLocation = getLocationFromStorage();
    if (!storedLocation && !hasRequestedLocation) {
      // Only request location on first visit
      requestCurrentLocation();
    }
  }, []); // Empty dependency array - runs only once

  // Handle search for cities
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Searching for:", searchQuery);
  };

  // Request location permission again
  const requestLocationAgain = () => {
    requestCurrentLocation();
  };

  // Handle location search input
  const handleLocationSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    
    if (query.length > 2) {
      setIsSearchingLocations(true);
      const results = await searchLocations(query);
      setLocationSuggestions(results);
      setIsSearchingLocations(false);
    }
  };

  // Select a location from suggestions
  const selectLocation = (location: LocationSuggestion) => {
    console.log('Selected location:', location);
    const newLocation: UserLocation = {
      latitude: parseFloat(location.lat),
      longitude: parseFloat(location.lon),
      city: location.display_name,
      error: null,
      loading: false
    };
    
    setUserLocation(newLocation);
    saveLocationToStorage(newLocation);
    setShowLocationModal(false);
  };

  // Open location modal
  const openLocationModal = async () => {
    setShowLocationModal(true);
    setSearchQuery('');
    
    // If user has location, get nearby suggestions
    if (userLocation.latitude && userLocation.longitude) {
      const nearbyLocations = await getNearbyLocations(userLocation.latitude, userLocation.longitude);
      setLocationSuggestions(nearbyLocations);
    }
  };

  console.log('Home component userLocation:', userLocation);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-gray-100">
      <Header 
        userLocation={userLocation}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        requestLocationAgain={requestLocationAgain}
        openLocationModal={openLocationModal}
        handleSearch={handleSearch}
      />

      {/* Location Selection Modal */}
      {showLocationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-20">
          <div className="bg-white rounded-xl w-full max-w-md max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-xl font-bold text-gray-800">Select Location</h2>
              <p className="text-gray-600 text-sm">Choose your precise location</p>
              
              <div className="relative mt-3">
                <input
                  type="text"
                  placeholder="Search for locations..."
                  value={searchQuery}
                  onChange={handleLocationSearch}
                  className="w-full py-2 px-4 pr-10 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                <span className="absolute right-3 top-2 text-gray-400">
                  🔍
                </span>
              </div>
            </div>
            
            <div className="max-h-60 overflow-y-auto">
              {isSearchingLocations ? (
                <div className="p-4 text-center text-gray-500">
                  Searching...
                </div>
              ) : locationSuggestions.length > 0 ? (
                <ul>
                  {locationSuggestions.map((location, index) => (
                    <li key={index}>
                      <button
                        onClick={() => selectLocation(location)}
                        className="w-full text-left p-4 border-b hover:bg-gray-50 transition-colors"
                      >
                        <div className="font-medium">{location.display_name}</div>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-4 text-center text-gray-500">
                  {searchQuery.length > 2 ? 'No locations found. Try a different search.' : 'Start typing to search for locations...'}
                </div>
              )}
            </div>
            
            <div className="p-4 border-t">
              <button
                onClick={() => setShowLocationModal(false)}
                className="w-full py-2 bg-gray-100 text-gray-800 rounded-md hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {/* Location prompt for first-time users */}
        {!userLocation.latitude && !userLocation.loading && !userLocation.error && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-xl p-6 text-center">
            <div className="text-4xl mb-4">📍</div>
            <h2 className="text-xl font-semibold text-blue-800 mb-2">Welcome to LokalMitra!</h2>
            <p className="text-blue-600 mb-4">
              To provide personalized recommendations, we need access to your location.
            </p>
            <button
              onClick={requestCurrentLocation}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Enable Location Access
            </button>
            <p className="text-xs text-blue-500 mt-2">
              or <button onClick={openLocationModal} className="underline">search for a city manually</button>
            </p>
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Your City, Simplified</h2>
          <p className="text-gray-600">Discover personalized recommendations for your local area</p>
        </div>

        {/* Pass userLocation to Categories */}
        <Categories categories={categories} userLocation={userLocation} />
        <Highlights userLocation={userLocation} openLocationModal={openLocationModal} />

        <div className="bg-white rounded-xl shadow-sm p-5 mb-8">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">How LokalMitra Works</h3>
          <div className="space-y-4">
            <div className="flex items-start">
              <div className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center mr-3 flex-shrink-0">1</div>
              <p className="text-gray-600">We detect your location to provide personalized local content</p>
            </div>
            <div className="flex items-start">
              <div className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center mr-3 flex-shrink-0">2</div>
              <p className="text-gray-600">Explore food, news, entertainment, and education options</p>
            </div>
            <div className="flex items-start">
              <div className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center mr-3 flex-shrink-0">3</div>
              <p className="text-gray-600">Search for any other city to discover local gems there too</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Home;