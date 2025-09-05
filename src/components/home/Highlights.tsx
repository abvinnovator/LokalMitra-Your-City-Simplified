import type { UserLocation } from '../types/interfaces';

interface HighlightsProps {
  userLocation: UserLocation;
  openLocationModal: () => void;
}

const Highlights = ({ userLocation, openLocationModal }: HighlightsProps) => {
  return (
    <div className="mb-8">
      <h3 className="text-xl font-semibold text-gray-800 mb-4">Local Highlights</h3>
      <div className="bg-white rounded-xl shadow-sm p-4">
        {userLocation.city ? (
          <div>
            <p className="text-gray-800 font-medium mb-2">Welcome to {userLocation.city}!</p>
            <p className="text-gray-600 text-sm">
              Discover the best food, news, entertainment, and education options in your area.
            </p>
            <button 
              onClick={openLocationModal}
              className="mt-3 text-blue-600 text-sm underline"
            >
              Change location
            </button>
          </div>
        ) : (
          <p className="text-gray-600 text-center py-4">
            Enable location access to see personalized recommendations for your area
          </p>
        )}
      </div>
    </div>
  );
};

export default Highlights;