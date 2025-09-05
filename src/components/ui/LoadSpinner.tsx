
import { Loader2 } from 'lucide-react';

const LoadingSpinner = () => {
  return (
    <div className="flex flex-col items-center justify-center py-12">
      <Loader2 size={32} className="text-blue-600 animate-spin mb-3" />
      <p className="text-gray-600">Loading City...</p>
    </div>
  );
};

export default LoadingSpinner;