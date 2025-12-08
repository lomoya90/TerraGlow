
import React, { useState, useEffect } from 'react';
import Globe from './components/Globe';
import ControlPanel from './components/ControlPanel';
import PanoramaViewer from './components/PanoramaViewer';
import { VisitedPlace, ViewMode, CountryFeature } from './types';
import { generateCountryBadge } from './services/geminiService';
import { Menu, X, Plus } from 'lucide-react';

const App: React.FC = () => {
  const [visitedPlaces, setVisitedPlaces] = useState<VisitedPlace[]>(() => {
    const saved = localStorage.getItem('terraGlow_visited');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [panelOpen, setPanelOpen] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.SEARCH); 
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [modalCountry, setModalCountry] = useState<CountryFeature | null>(null);
  const [loadingBadge, setLoadingBadge] = useState(false);
  
  // State for Street View transitions
  const [focusLocation, setFocusLocation] = useState<VisitedPlace | null>(null);
  const [showPanorama, setShowPanorama] = useState(false);

  // Resize handler for Globe
  useEffect(() => {
    const handleResize = () => {
      setDimensions({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Save to local storage
  useEffect(() => {
    localStorage.setItem('terraGlow_visited', JSON.stringify(visitedPlaces));
  }, [visitedPlaces]);

  // Handle clicking a country on the globe (Legacy method)
  const handleCountryClick = (country: CountryFeature) => {
    setModalCountry(country);
  };

  // Handle clicking a specific marker
  const handleMarkerClick = (place: VisitedPlace) => {
      // 1. Close panel
      setPanelOpen(false);
      // 2. Start zoom animation
      setFocusLocation(place);
      
      // 3. Wait for zoom to finish (2s) then show Panorama
      setTimeout(() => {
          setShowPanorama(true);
      }, 2000);
  };

  const handleBackFromPanorama = () => {
      setShowPanorama(false);
      // Slight delay before zooming out to let the fade-out happen
      setTimeout(() => {
          setFocusLocation(null);
          setPanelOpen(true);
      }, 500);
  };

  const confirmCountryVisit = async () => {
    if (!modalCountry) return;

    setLoadingBadge(true);
    const countryName = modalCountry.properties.name;
    const badge = await generateCountryBadge(countryName);
    
    const newPlace: VisitedPlace = {
      id: modalCountry.id || countryName,
      name: countryName,
      country: countryName,
      date: new Date().toLocaleDateString(),
      aiBadge: badge
    };

    setVisitedPlaces(prev => [...prev, newPlace]);
    setLoadingBadge(false);
    setModalCountry(null);
    setPanelOpen(true);
    setViewMode(ViewMode.LIST);
  };

  const addPlace = (place: VisitedPlace) => {
      setVisitedPlaces(prev => [...prev, place]);
  };

  const removePlace = (id: string) => {
    setVisitedPlaces(prev => prev.filter(p => p.id !== id));
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      
      {/* 3D Globe Background */}
      <Globe 
        visitedPlaces={visitedPlaces} 
        onCountryClick={handleCountryClick}
        onMarkerClick={handleMarkerClick}
        width={dimensions.width}
        height={dimensions.height}
        focusLocation={focusLocation}
        selectedCountry={modalCountry}
      />
      
      {/* Street View Overlay */}
      {showPanorama && focusLocation && (
          <PanoramaViewer 
            place={focusLocation} 
            onBack={handleBackFromPanorama} 
          />
      )}

      {/* Mobile/Toggle Menu Button - Hide when in panorama */}
      {!showPanorama && (
        <button 
            onClick={() => setPanelOpen(!panelOpen)}
            className="absolute top-4 right-4 z-30 p-3 bg-slate-900/80 backdrop-blur text-white rounded-full border border-slate-700 hover:border-cyan-500 transition-all shadow-lg"
        >
            {panelOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      )}

      {/* Control Panel Sidebar */}
      <div 
        className={`fixed inset-y-0 right-0 z-20 transform transition-transform duration-500 ease-in-out ${panelOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <ControlPanel 
            visitedPlaces={visitedPlaces}
            onRemovePlace={removePlace}
            onAddPlace={addPlace}
            currentMode={viewMode}
            setMode={setViewMode}
        />
      </div>

      {/* Add Place Modal (For generic country clicks) */}
      {modalCountry && !showPanorama && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl transform transition-all scale-100 animate-in zoom-in-95">
                <h2 className="text-2xl font-bold text-white mb-2">Check in to <span className="text-cyan-400">{modalCountry.properties.name}</span>?</h2>
                <p className="text-slate-400 text-sm mb-6">Mark this country as visited. For specific landmarks or cities, use the Search tab in the menu.</p>
                
                <div className="flex gap-3">
                    <button 
                        onClick={() => setModalCountry(null)}
                        className="flex-1 py-3 px-4 rounded-lg bg-slate-800 text-slate-300 font-medium hover:bg-slate-700 transition-colors"
                        disabled={loadingBadge}
                    >
                        Cancel
                    </button>
                    <button 
                        onClick={confirmCountryVisit}
                        className="flex-1 py-3 px-4 rounded-lg bg-cyan-600 text-white font-bold hover:bg-cyan-500 transition-colors flex justify-center items-center gap-2"
                        disabled={loadingBadge}
                    >
                        {loadingBadge ? (
                            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <Plus size={18} />
                                Check In
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
