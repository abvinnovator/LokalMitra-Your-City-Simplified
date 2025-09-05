import { MapPinHouse, Search } from 'lucide-react';
import type { UserLocation } from "../types/interfaces"

interface HeaderProps {
  userLocation: UserLocation;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  requestLocationAgain: () => void;
  openLocationModal: () => void;
  handleSearch: (e: React.FormEvent) => void;
}

const Header = ({
  userLocation,
  searchQuery,
  setSearchQuery,
  requestLocationAgain,
  openLocationModal,
  handleSearch
}: HeaderProps) => {
  return (
    <header className="bg-white shadow-sm sticky top-0 z-10">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-lg">LM</span>
          </div>
          <h1 className="text-xl font-bold text-gray-800">LokalMitra</h1>
        </div>
        
        <form onSubmit={handleSearch} className="flex-1 mx-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2 px-4 pr-10 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
            <button type="submit" className="absolute right-3 top-2 text-gray-400">
              <Search />
            </button>
          </div>
        </form>
        
        <div className="flex items-center">
          {userLocation.loading ? (
            <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-md">
              Detecting...
            </div>
          ) : userLocation.error ? (
            <div className="text-red-500 text-xs bg-red-50 px-2 py-1 rounded-md flex items-center">
              <span className="mr-1"><MapPinHouse /></span>
              <button onClick={requestLocationAgain} className="underline">
                Allow location
              </button>
            </div>
          ) : userLocation.city ? (
            <button 
              onClick={openLocationModal}
              className="text-xs text-gray-600 bg-blue-50 px-2 py-1 rounded-md flex items-center hover:bg-blue-100 transition-colors"
            >
              <span className="mr-1"><MapPinHouse /></span>
              {userLocation.city.length > 15 
                ? `${userLocation.city.substring(0, 15)}...` 
                : userLocation.city
              }
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
};

export default Header;