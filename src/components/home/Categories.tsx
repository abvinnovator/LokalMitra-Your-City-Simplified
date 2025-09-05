import { useNavigate } from 'react-router-dom';
import type { Category } from '../types/interfaces';
import type { UserLocation } from './../types/interfaces';

interface CategoriesProps {
  categories: Category[];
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

const Categories = ({ categories, userLocation }: CategoriesProps) => {
  const navigate = useNavigate();

  const handleCategoryClick = (categoryId: string) => {
    // Use stored location if available, fallback to prop location
    const storedLocation = getLocationFromStorage();
    const locationToPass = storedLocation || userLocation;
    
    console.log(`Navigating to ${categoryId} with location:`, locationToPass);
    
    // Don't navigate if no location data is available
    if (!locationToPass.latitude && !locationToPass.longitude) {
      console.warn('No location available for navigation');
      return;
    }
    
    switch (categoryId) {
      case 'food':
        navigate('/food', { 
          state: { userLocation: locationToPass } 
        });
        break;
      case 'news':
        navigate('/news', { 
          state: { userLocation: locationToPass } 
        });
        break;
      case 'entertainment':
        navigate('/entertainment', { 
          state: { userLocation: locationToPass } 
        });
        break;
      case 'education':
        navigate('/education', { 
          state: { userLocation: locationToPass } 
        });
        break;
      default:
        console.log(`Category ${categoryId} not implemented yet`);
    }
  };

  // Check if location is available (from props or storage)
  const storedLocation = getLocationFromStorage();
  const hasLocation = (userLocation.latitude && userLocation.longitude) || 
                     (storedLocation?.latitude && storedLocation?.longitude);
  const isLoading = userLocation.loading;
  const locationName = userLocation.city || storedLocation?.city || 'Your Location';

  return (
    <div className="mb-8">
      <h3 className="text-xl font-semibold text-gray-800 mb-4">Explore Categories</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {categories.map((category) => (
          <button
            key={category.id}
            onClick={() => handleCategoryClick(category.id)}
            disabled={isLoading || !hasLocation}
            className={`${category.gradient} text-white p-6 rounded-xl shadow-sm hover:shadow-md transform hover:scale-105 transition-all duration-200 text-center group relative overflow-hidden ${
              (!hasLocation || isLoading) ? 'opacity-50 cursor-not-allowed hover:scale-100' : ''
            }`}
          >
            <div className="text-3xl mb-3 group-hover:scale-110 transition-transform duration-200">
              {category.icon}
            </div>
            <h4 className="font-medium text-lg">{category.name}</h4>
            
            {/* Status messages */}
            {isLoading && (
              <p className="text-xs opacity-75 mt-1">Getting location...</p>
            )}
            {!isLoading && !hasLocation && (
              <p className="text-xs opacity-75 mt-1">Location needed</p>
            )}
            {!isLoading && hasLocation && (
              <p className="text-xs opacity-75 mt-1">Near {locationName}</p>
            )}

            {/* Disabled overlay */}
            {(!hasLocation || isLoading) && (
              <div className="absolute inset-0 bg-black bg-opacity-20 flex items-center justify-center">
                <div className="text-white text-xs text-center px-2">
                  {isLoading ? '📍 Getting location...' : '📍 Location required'}
                </div>
              </div>
            )}
          </button>
        ))}
      </div>
      
      {/* Location status message */}
      {!hasLocation && !isLoading && (
        <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-amber-700 text-sm text-center">
            📍 Please enable location access or search for a city to explore local content
          </p>
        </div>
      )}
      
      {hasLocation && !isLoading && (
        <div className="mt-4 p-2 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-700 text-sm text-center">
            ✅ Location set: {locationName}
          </p>
        </div>
      )}
    </div>
  );
};

export default Categories;