import { useState, useEffect, useRef } from 'react';
import { Calendar, Bookmark, ChevronLeft, ChevronRight } from 'lucide-react';

interface NewsItem {
  headline: string;
  description: string;
  thumbnail: string;
  news_link: string;
  date: string;
}

interface NewsCardProps {
  newsItem: NewsItem;
  isActive: boolean;
  onNext: () => void;
  onPrev: () => void;
  showNavigation: boolean;
}

const NewsCard = ({ newsItem, isActive, onNext, onPrev, showNavigation }: NewsCardProps) => {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const toggleBookmark = () => {
    setIsBookmarked(!isBookmarked);
    
    // Store bookmarks in localStorage
    const bookmarks = JSON.parse(localStorage.getItem('news-bookmarks') || '[]');
    if (!isBookmarked) {
      bookmarks.push({
        ...newsItem,
        bookmarkedAt: Date.now()
      });
    } else {
      const filtered = bookmarks.filter((item: any) => item.news_link !== newsItem.news_link);
      localStorage.setItem('news-bookmarks', JSON.stringify(filtered));
      return;
    }
    localStorage.setItem('news-bookmarks', JSON.stringify(bookmarks));
  };



  // Format date to be more readable
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
      });
    } catch {
      return dateString;
    }
  };

  // Check if bookmark exists on component mount
  useEffect(() => {
    const bookmarks = JSON.parse(localStorage.getItem('news-bookmarks') || '[]');
    const isCurrentBookmarked = bookmarks.some((item: any) => item.news_link === newsItem.news_link);
    setIsBookmarked(isCurrentBookmarked);
  }, [newsItem.news_link]);

  // Auto-scroll to top when card becomes active
  useEffect(() => {
    if (isActive && cardRef.current) {
      cardRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isActive]);

  return (
    <div 
      ref={cardRef}
      className={`w-full h-screen snap-start flex flex-col bg-white transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-70'}`}
    >
      {/* Thumbnail Image */}
      {newsItem.thumbnail && !imageError && (
        <div className="relative h-2/5 overflow-hidden">
          <img 
            src={newsItem.thumbnail} 
            alt={newsItem.headline}
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          
          {/* Quick Action Overlay */}
          <div className="absolute top-4 right-4">
            <button
              onClick={toggleBookmark}
              className={`p-2 rounded-full backdrop-blur-sm transition-all duration-200 ${
                isBookmarked 
                  ? 'bg-yellow-500 text-white shadow-lg' 
                  : 'bg-white/80 text-gray-700 hover:bg-white'
              }`}
            >
              <Bookmark 
                size={18} 
                className={isBookmarked ? "fill-current" : ""} 
              />
            </button>
          </div>

          {/* Navigation Arrows for Desktop */}
          {showNavigation && (
            <>
              <button 
                onClick={onPrev}
                className="absolute left-4 top-1/2 transform -translate-y-1/2 p-2 rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/50 transition-colors"
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={onNext}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 p-2 rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/50 transition-colors"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>
      )}

      <div className="flex-1 p-5 overflow-y-auto">
        {/* News Content */}
        <div className="mb-4">
          <h3 
            className="text-xl font-bold text-gray-800 mb-3 leading-tight cursor-pointer"
            
          >
            {newsItem.headline}
          </h3>
          
          <div className="text-gray-600 leading-relaxed">
            <p className={isExpanded ? "" : "line-clamp-5"}>
              {newsItem.description}
            </p>
            {newsItem.description.length > 200 && (
              <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-blue-600 font-medium mt-2"
              >
                {isExpanded ? 'Read less' : 'Read more'}
              </button>
            )}
          </div>
        </div>

        {/* Metadata */}
        <div className="flex items-center justify-between text-sm text-gray-500 mb-4 pt-2 border-t border-gray-100">
          <div className="flex items-center">
            <Calendar size={14} className="mr-1" />
            <span>{formatDate(newsItem.date)}</span>
          </div>
          
          {/* <button 
            onClick={openFullArticle}
            className="flex items-center text-blue-600 font-medium"
          >
            <Eye size={14} className="mr-1" />
            Read full article
          </button> */}
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-3 mt-6 pt-4 border-t border-gray-100">
          <button
            onClick={toggleBookmark}
            className={`flex items-center justify-center flex-1 py-3 rounded-lg transition-colors ${
              isBookmarked 
                ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200' 
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Bookmark 
              size={18} 
              className={isBookmarked ? "fill-current mr-2" : "mr-2"} 
            />
            {isBookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>
          
      
        </div>
      </div>

      {/* Mobile Navigation Hint */}
      {!showNavigation && (
        <div className="p-3 text-center text-xs text-gray-500 bg-gray-50">
          Swipe up for next news • Tap to read full article
        </div>
      )}
    </div>
  );
};

export default NewsCard;