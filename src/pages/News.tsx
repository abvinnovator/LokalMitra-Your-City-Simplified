import { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import Header from '../components/layouts/Header';
import Footer from '../components/layouts/Footer';
import NewsCard from '../components/news/NewsCard';
import LoadingSpinner from '../components/ui/LoadSpinner';
import { RefreshCw, MapPin, TrendingUp, Clock, AlertCircle, ChevronUp, ChevronDown } from 'lucide-react';
import type { UserLocation } from '../components/types/interfaces';
import { Capacitor } from '@capacitor/core';
import { useSwipeable } from 'react-swipeable';

interface NewsItem {
  headline: string;
  description: string;
  thumbnail: string;
  news_link: string;
  date: string;
}

interface NewsPageLocationState {
  userLocation: UserLocation;
}

const News = () => {
  const location = useLocation();
  const { userLocation } = location.state as NewsPageLocationState;
  
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [district, setDistrict] = useState<string>('');
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(window.innerWidth < 768);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // District mapping for Andhra Pradesh cities to districts
  const getDistrictFromLocation = (cityName: string): string => {
    const districtMap: { [key: string]: string } = {
      'vijayawada': 'krishna',
      'guntur': 'guntur',
      'visakhapatnam': 'visakhapatnam',
      'vizag': 'visakhapatnam',
      'tirupati': 'chittoor',
      'nellore': 'nellore',
      'kurnool': 'kurnool',
      'rajahmundry': 'east-godavari',
      'kakinada': 'east-godavari',
      'anantapur': 'anantapur',
      'eluru': 'west-godavari',
      'ongole': 'prakasam',
      'chittoor': 'chittoor',
      'kadapa': 'kadapa',
      'hindupur': 'anantapur',
      'machilipatnam': 'krishna',
      'proddatur': 'kadapa',
      'adoni': 'kurnool',
      'madanapalle': 'chittoor',
      'guntakal': 'anantapur',
      'dharmavaram': 'anantapur',
      'gudivada': 'krishna',
      'narasaraopet': 'guntur',
      'tadipatri': 'anantapur',
      'mangalagiri': 'guntur',
      'chirala': 'prakasam',
      'bapatla': 'guntur',
    };

    const city = cityName.toLowerCase();
    
    // First try exact match
    if (districtMap[city]) {
      return districtMap[city];
    }
    
    // Try partial matching
    for (const [key, value] of Object.entries(districtMap)) {
      if (city.includes(key) || key.includes(city)) {
        return value;
      }
    }
    
    // Default fallback
    return '';
  };

  // Fetch news data
  const fetchNews = async (forceRefresh: boolean = false) => {
    if (!userLocation.city) {
      setError('Location not available. Please enable location access.');
      setLoading(false);
      return;
    }

    const detectedDistrict = getDistrictFromLocation(userLocation.city);
    setDistrict(detectedDistrict);
    
    const cacheKey = `news-data-${detectedDistrict}`;
    
    // Check cache first unless force refresh
    if (!forceRefresh) {
      const cachedData = localStorage.getItem(cacheKey);
      if (cachedData) {
        try {
          const parsedData = JSON.parse(cachedData);
          if (Date.now() - parsedData.timestamp < 30 * 60 * 1000) { // 30 minutes cache
            setNews(parsedData.news);
            setLastUpdated(new Date(parsedData.timestamp).toLocaleTimeString());
            setLoading(false);
            return;
          }
        } catch (e) {
          localStorage.removeItem(cacheKey);
        }
      }
    }

    setLoading(true);
    setError(null);
    
    try {
      const API_BASE =
        import.meta.env.VITE_API_URL ||
        (Capacitor.isNativePlatform() ? "http://10.0.2.2:8000" : "http://127.0.0.1:8000");
      const response = await fetch(`${API_BASE}/api/news?district=${encodeURIComponent(detectedDistrict)}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch news: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.news && Array.isArray(data.news)) {
        const currentTime = Date.now();
        
        // Cache the data
        localStorage.setItem(cacheKey, JSON.stringify({
          news: data.news,
          timestamp: currentTime
        }));
        
        setNews(data.news);
        setLastUpdated(new Date(currentTime).toLocaleTimeString());
      } else {
        throw new Error('No news available for this location');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch news';
      setError(errorMessage);
      
      // Try to load cached data as fallback
      const cachedData = localStorage.getItem(cacheKey);
      if (cachedData) {
        try {
          const parsedData = JSON.parse(cachedData);
          setNews(parsedData.news || []);
          setLastUpdated(new Date(parsedData.timestamp).toLocaleTimeString());
          setError(`${errorMessage} (showing cached news)`);
        } catch (e) {
          setNews([]);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (userLocation?.city) {
      fetchNews();
    }
  }, [userLocation]);

  const handleRefresh = () => {
    fetchNews(true);
  };

  const getDistrictDisplayName = (districtCode: string): string => {
    return districtCode.split('-').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  // Navigation functions
  const goToNext = useCallback(() => {
    if (activeIndex < news.length - 1) {
      setActiveIndex(activeIndex + 1);
    }
  }, [activeIndex, news.length]);

  const goToPrev = useCallback(() => {
    if (activeIndex > 0) {
      setActiveIndex(activeIndex - 1);
    }
  }, [activeIndex]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        goToNext();
      } else if (e.key === 'ArrowUp') {
        goToPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToNext, goToPrev]);

  // Swipe handlers for mobile
  const swipeHandlers = useSwipeable({
    onSwipedUp: () => goToNext(),
    onSwipedDown: () => goToPrev(),
    preventScrollOnSwipe: true,
    trackMouse: true
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-blue-50 to-gray-100">
        <Header 
          userLocation={userLocation}
          searchQuery=""
          setSearchQuery={() => {}}
          requestLocationAgain={() => {}}
          openLocationModal={() => {}}
          handleSearch={() => {}}
        />
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col items-center justify-center py-20">
            <LoadingSpinner />
            <p className="mt-4 text-gray-600">Loading local news for {userLocation.city}...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-gray-100">
      <Header 
        userLocation={userLocation}
        searchQuery=""
        setSearchQuery={() => {}}
        requestLocationAgain={() => {}}
        openLocationModal={() => {}}
        handleSearch={() => {}}
      />

      <main className="relative h-screen overflow-hidden">
        {/* Stats Bar */}
        <div className="absolute top-4 left-0 right-0 z-10 px-4">
          <div className="bg-white/90 backdrop-blur-sm rounded-lg shadow-md p-3 flex items-center justify-between">
            <div className="flex items-center text-sm text-gray-700">
              <MapPin size={14} className="mr-1" />
              <span className="truncate max-w-xs">{getDistrictDisplayName(district)} District</span>
            </div>
            
            <div className="flex items-center space-x-3">
              <div className="hidden sm:flex items-center text-xs text-gray-500">
                <Clock size={12} className="mr-1" />
                <span>Updated: {lastUpdated}</span>
              </div>
              
              <button
                onClick={handleRefresh}
                disabled={loading}
                className="p-1.5 bg-blue-100 text-blue-600 rounded-full hover:bg-blue-200 transition-colors disabled:opacity-50"
                title="Refresh news"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="absolute top-20 left-0 right-0 z-10 px-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start">
              <AlertCircle size={16} className="text-red-500 mr-2 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* News Cards Container */}
        <div 
          {...swipeHandlers}
          className="h-full snap-y snap-mandatory overflow-y-auto scrollbar-hide"
        >
          {news.length > 0 ? (
            news.map((newsItem, index) => (
              <NewsCard 
                key={index}
                newsItem={newsItem}
                isActive={index === activeIndex}
                onNext={goToNext}
                onPrev={goToPrev}
                showNavigation={!isMobile}
              />
            ))
          ) : (
            <div className="h-full flex items-center justify-center bg-white">
              <div className="text-center p-6 max-w-md">
                <div className="text-gray-400 mb-4">
                  <TrendingUp size={64} className="mx-auto" />
                </div>
                <h3 className="text-xl font-medium text-gray-600 mb-2">No news available</h3>
                <p className="text-gray-500 mb-6">
                  We couldn't find any news for {getDistrictDisplayName(district)} district at the moment.
                </p>
                <button 
                  onClick={handleRefresh}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Navigation Guide */}
        {!isMobile && news.length > 0 && (
          <div className="absolute bottom-4 left-0 right-0 flex justify-center z-10">
            <div className="bg-black/70 text-white text-sm px-4 py-2 rounded-full backdrop-blur-sm flex items-center">
              <span className="mr-2">Use arrow keys or click arrows to navigate</span>
              <div className="flex space-x-1">
                <ChevronUp size={16} />
                <ChevronDown size={16} />
              </div>
            </div>
          </div>
        )}

        {/* Progress Indicator */}
        {news.length > 0 && (
          <div className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 hidden md:block">
            <div className="bg-black/50 backdrop-blur-sm rounded-full p-2">
              <div className="flex flex-col items-center space-y-2">
                {news.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setActiveIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all ${
                      index === activeIndex ? 'bg-white scale-125' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default News;