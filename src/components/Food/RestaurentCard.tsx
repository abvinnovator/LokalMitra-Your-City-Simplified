
import { useState } from 'react';
import { MapPin, Phone, Globe, Clock, Star, Heart } from 'lucide-react';
import type { Restaurant } from "../types/interfaces"

interface RestaurantCardProps {
  restaurant: Restaurant;
}

const RestaurantCard = ({ restaurant }: RestaurantCardProps) => {
  const [imageError, setImageError] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  const handleImageError = () => {
    setImageError(true);
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
  };

  return (
    <div className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      {/* Image */}
      <div className="relative h-48 overflow-hidden">
        {restaurant.thumbnail && !imageError ? (
          <img
            src={restaurant.thumbnail}
            alt={restaurant.name}
            className="w-full h-full object-cover"
            onError={handleImageError}
          />
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
            <span className="text-gray-400 text-4xl">🍽️</span>
          </div>
        )}
        
        {/* Favorite Button */}
        <button
          onClick={toggleFavorite}
          className="absolute top-3 right-3 bg-white p-2 rounded-full shadow-md hover:bg-gray-50 transition-colors"
        >
          <Heart 
            size={20} 
            className={isFavorite ? "text-red-500 fill-red-500" : "text-gray-600"} 
          />
        </button>

        {/* Rating Badge */}
        <div className="absolute top-3 left-3 bg-white px-2 py-1 rounded-full shadow-md flex items-center">
          <Star size={14} className="text-yellow-400 fill-yellow-400 mr-1" />
          <span className="text-sm font-semibold">{restaurant.rating}</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Name and Type */}
        <div className="mb-3">
          <h3 className="text-lg font-semibold text-gray-800 mb-1 line-clamp-1">
            {restaurant.name}
          </h3>
          <p className="text-sm text-gray-600">{restaurant.type}</p>
        </div>

        {/* Address */}
        <div className="flex items-start mb-3">
          <MapPin size={16} className="text-gray-400 mt-0.5 mr-2 flex-shrink-0" />
          <p className="text-sm text-gray-600 line-clamp-2">{restaurant.address}</p>
        </div>

        {/* Hours */}
        {restaurant.hours && (
          <div className="flex items-center mb-3">
            <Clock size={16} className="text-gray-400 mr-2 flex-shrink-0" />
            <span className="text-sm text-gray-600">{restaurant.hours}</span>
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center">
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
              {restaurant.reviews_count.toLocaleString()} reviews
            </span>
          </div>
          {restaurant.lokal_score && (
            <div className="flex items-center">
              <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                Lokal Score: {restaurant.lokal_score}
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-2">
          {restaurant.phone && (
            <a
              href={`tel:${restaurant.phone}`}
              className="flex-1 flex items-center justify-center bg-gray-100 text-gray-700 py-2 px-3 rounded-lg text-sm hover:bg-gray-200 transition-colors"
            >
              <Phone size={16} className="mr-1" />
              Call
            </a>
          )}
          
          {restaurant.website && (
            <a
              href={restaurant.website}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center bg-blue-100 text-blue-700 py-2 px-3 rounded-lg text-sm hover:bg-blue-200 transition-colors"
            >
              <Globe size={16} className="mr-1" />
              Website
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default RestaurantCard;