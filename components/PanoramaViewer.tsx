
import React, { useState, useEffect } from 'react';
import { VisitedPlace } from '../types';
import { ArrowLeft, ExternalLink, MapPin, AlertCircle, Zap } from 'lucide-react';

interface PanoramaViewerProps {
  place: VisitedPlace;
  onBack: () => void;
}

const PanoramaViewer: React.FC<PanoramaViewerProps> = ({ place, onBack }) => {
  const [iframeError, setIframeError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  // Get API Key from environment
  const apiKey = process.env.API_KEY;

  // Basic validation: Check if key exists and doesn't look like a placeholder
  // Most valid Google Keys start with "AIza"
  const isKeyValid = apiKey && apiKey.length > 10 && !apiKey.includes("GEMINI_API_KEY");
  
  // Construct URLs
  const locationQuery = `${place.lat},${place.lng}`;
  const mapUrl = `https://www.google.com/maps/embed/v1/streetview?key=${apiKey}&location=${locationQuery}&heading=0&pitch=0&fov=90`;
  const externalMapQuery = encodeURIComponent(`${place.name}, ${place.country}`);
  const externalMapUrl = `https://www.google.com/maps/search/?api=1&query=${externalMapQuery}`;

  useEffect(() => {
      // If we know the key is invalid upfront, don't try to load iframe to avoid console errors
      if (!isKeyValid) {
          setIframeError(true);
          setIsLoading(false);
      }
  }, [isKeyValid]);

  return (
    <div className="absolute inset-0 z-50 bg-black animate-in fade-in duration-1000 flex flex-col font-sans">
      {/* Header overlay */}
      <div className="absolute top-0 left-0 right-0 z-10 p-6 bg-gradient-to-b from-black/90 via-black/50 to-transparent flex justify-between items-start pointer-events-none">
        <button 
          onClick={onBack}
          className="pointer-events-auto group flex items-center gap-2 text-white bg-white/5 hover:bg-white/10 backdrop-blur-md px-5 py-2.5 rounded-full transition-all border border-white/10 hover:border-cyan-500/50 shadow-lg hover:shadow-cyan-500/20"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="text-sm font-medium tracking-wide">EXIT VIEW</span>
        </button>
        
        <div className="bg-black/60 backdrop-blur-xl px-6 py-3 rounded-2xl border border-white/10 text-right shadow-2xl">
             <h2 className="text-white font-bold text-xl flex items-center justify-end gap-2">
                <MapPin className="text-cyan-400 fill-cyan-400/20" size={18} />
                {place.name}
             </h2>
             <div className="flex items-center justify-end gap-2 text-slate-400 text-xs font-mono mt-1 uppercase tracking-widest">
                <span>{place.country}</span>
                <span className="text-slate-600">•</span>
                <span>{place.lat?.toFixed(4)}, {place.lng?.toFixed(4)}</span>
             </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative w-full h-full bg-slate-900 overflow-hidden">
        
        {/* Loading State */}
        {isLoading && !iframeError && (
            <div className="absolute inset-0 flex items-center justify-center z-0">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500"></div>
            </div>
        )}

        {/* Iframe for Street View */}
        {!iframeError && isKeyValid ? (
            <iframe
                title="Street View"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                allowFullScreen
                src={mapUrl}
                onLoad={() => setIsLoading(false)}
                onError={() => {
                    setIframeError(true);
                    setIsLoading(false);
                }}
                className={`w-full h-full object-cover transition-opacity duration-1000 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
            ></iframe>
        ) : (
            /* Fallback UI when API Key is missing or Maps request fails */
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black">
                
                {/* Decorative Elements */}
                <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/30 rounded-full blur-[100px] animate-pulse"></div>
                    <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-[100px] animate-pulse delay-1000"></div>
                </div>

                <div className="relative z-10 max-w-lg w-full bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl transform transition-all hover:scale-[1.01]">
                    <div className="w-20 h-20 mx-auto bg-gradient-to-br from-slate-700 to-slate-800 rounded-2xl flex items-center justify-center mb-6 shadow-inner border border-white/5">
                        <AlertCircle size={40} className="text-cyan-400" />
                    </div>
                    
                    <h3 className="text-3xl font-bold text-white mb-3 tracking-tight">Signal Interrupted</h3>
                    
                    <p className="text-slate-400 mb-8 leading-relaxed">
                        {isKeyValid 
                            ? "The live feed for this location is currently unavailable in the embed view." 
                            : "Satellite uplink requires a specialized Google Maps API configuration."}
                        <br/>
                        <span className="text-slate-500 text-sm mt-2 block">
                            Redirecting to external navigation systems is recommended.
                        </span>
                    </p>

                    <a 
                        href={externalMapUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="group relative w-full flex items-center justify-center gap-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white px-8 py-4 rounded-xl font-bold transition-all shadow-lg hover:shadow-cyan-500/25 overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                        <ExternalLink size={20} />
                        <span>Launch Google Maps</span>
                        <Zap size={16} className="text-yellow-300 fill-yellow-300 ml-1" />
                    </a>
                    
                    {!isKeyValid && (
                        <div className="mt-6 pt-4 border-t border-white/5 text-[10px] text-slate-600 font-mono">
                            ERROR_CODE: KEY_RESTRICTION_OR_MISSING
                        </div>
                    )}
                </div>
            </div>
        )}
      </div>
      
      {/* Footer Status Bar */}
      <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex items-center gap-2 text-white/40 text-[10px] font-mono pointer-events-none bg-black/40 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/5">
         <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
         {iframeError ? 'EXTERNAL LINK MODE' : 'IMMERSIVE DATA STREAM'}
      </div>
    </div>
  );
};

export default PanoramaViewer;
