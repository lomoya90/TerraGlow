
import React, { useState, useEffect, useRef } from 'react';
import { VisitedPlace, ViewMode } from '../types';
import { generateTravelInsights, chatWithTravelAI, searchPlace, generateCountryBadge } from '../services/geminiService';
import { Map, List, MessageSquare, Sparkles, Send, Trash2, Search, MapPin, Loader2, Plus } from 'lucide-react';

interface ControlPanelProps {
  visitedPlaces: VisitedPlace[];
  onRemovePlace: (id: string) => void;
  onAddPlace: (place: VisitedPlace) => void;
  currentMode: ViewMode;
  setMode: (mode: ViewMode) => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ visitedPlaces, onRemovePlace, onAddPlace, currentMode, setMode }) => {
  const [insight, setInsight] = useState<string>("");
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model', content: string }[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<{ name: string, country: string, lat: number, lng: number, summary: string } | null>(null);
  const [addingPlace, setAddingPlace] = useState(false);

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const handleGenerateInsight = async () => {
    setLoadingInsight(true);
    const text = await generateTravelInsights(visitedPlaces);
    setInsight(text);
    setLoadingInsight(false);
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userMsg = chatInput;
    setChatInput("");
    setChatHistory(prev => [...prev, { role: 'user', content: userMsg }]);
    setChatLoading(true);

    const response = await chatWithTravelAI(chatHistory, userMsg, visitedPlaces);
    
    setChatHistory(prev => [...prev, { role: 'model', content: response }]);
    setChatLoading(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!searchQuery.trim()) return;
    
    setSearchLoading(true);
    setSearchResult(null);
    const result = await searchPlace(searchQuery);
    setSearchResult(result);
    setSearchLoading(false);
  }

  const confirmAddPlace = async () => {
      if(!searchResult) return;
      setAddingPlace(true);
      
      const badge = await generateCountryBadge(searchResult.name);
      
      const newPlace: VisitedPlace = {
          id: Date.now().toString(), // Safer than randomUUID for non-secure contexts
          name: searchResult.name,
          country: searchResult.country,
          lat: searchResult.lat,
          lng: searchResult.lng,
          date: new Date().toLocaleDateString(),
          aiBadge: badge,
          notes: searchResult.summary
      };

      onAddPlace(newPlace);
      setAddingPlace(false);
      setSearchResult(null);
      setSearchQuery("");
      setMode(ViewMode.LIST);
  };

  const totalCountries = 195;
  // Calculate unique countries for stats
  const uniqueCountries = new Set(visitedPlaces.map(p => p.country || p.name)).size;
  const percentage = ((uniqueCountries / totalCountries) * 100).toFixed(1);

  return (
    <div className="flex flex-col h-full bg-slate-900/90 backdrop-blur-md border-l border-slate-800 text-white w-full md:w-96 transition-all duration-300 absolute right-0 top-0 bottom-0 z-20 shadow-2xl">
      
      {/* Header */}
      <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800">
        <div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
            TerraGlow
          </h1>
          <p className="text-xs text-slate-400 font-light tracking-widest uppercase mt-1">Travel Tracker</p>
        </div>
        <div className="text-right">
             <div className="text-2xl font-bold text-cyan-400">{visitedPlaces.length}</div>
             <div className="text-[10px] text-slate-500 uppercase">Locations</div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800">
        <button 
            onClick={() => setMode(ViewMode.SEARCH)}
            className={`flex-1 p-3 flex justify-center items-center transition-colors ${currentMode === ViewMode.SEARCH ? 'text-cyan-400 border-b-2 border-cyan-400 bg-slate-800/50' : 'text-slate-500 hover:text-slate-300'}`}
        >
            <Search size={20} />
        </button>
        <button 
            onClick={() => setMode(ViewMode.LIST)}
            className={`flex-1 p-3 flex justify-center items-center transition-colors ${currentMode === ViewMode.LIST ? 'text-cyan-400 border-b-2 border-cyan-400 bg-slate-800/50' : 'text-slate-500 hover:text-slate-300'}`}
        >
            <List size={20} />
        </button>
        <button 
            onClick={() => setMode(ViewMode.AI_INSIGHT)}
            className={`flex-1 p-3 flex justify-center items-center transition-colors ${currentMode === ViewMode.AI_INSIGHT ? 'text-cyan-400 border-b-2 border-cyan-400 bg-slate-800/50' : 'text-slate-500 hover:text-slate-300'}`}
        >
            <Sparkles size={20} />
        </button>
        <button 
            onClick={() => setMode(ViewMode.STATS)}
            className={`flex-1 p-3 flex justify-center items-center transition-colors ${currentMode === ViewMode.STATS ? 'text-cyan-400 border-b-2 border-cyan-400 bg-slate-800/50' : 'text-slate-500 hover:text-slate-300'}`}
        >
             <MessageSquare size={20} />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar relative">
        
        {/* SEARCH MODE */}
        {currentMode === ViewMode.SEARCH && (
            <div className="space-y-6">
                <form onSubmit={handleSearch} className="relative">
                    <input 
                        type="text" 
                        placeholder="Search specific street, city, or landmark..."
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 pl-10 text-white focus:outline-none focus:border-cyan-500 transition-colors"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <Search className="absolute left-3 top-3.5 text-slate-500" size={18} />
                    <button 
                        type="submit" 
                        disabled={searchLoading || !searchQuery}
                        className="absolute right-2 top-2 p-1.5 bg-cyan-600 hover:bg-cyan-500 rounded-lg text-white disabled:opacity-0 transition-all"
                    >
                        {searchLoading ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                    </button>
                </form>

                {searchResult && (
                    <div className="bg-slate-800/60 border border-cyan-500/30 rounded-xl p-4 animate-in fade-in slide-in-from-bottom-4">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-bold text-lg text-white">{searchResult.name}</h3>
                            <span className="text-xs font-mono text-cyan-400 bg-cyan-950 px-2 py-1 rounded">
                                {searchResult.country}
                            </span>
                        </div>
                        <p className="text-sm text-slate-400 mb-4">{searchResult.summary}</p>
                        <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 font-mono mb-4 bg-black/20 p-2 rounded">
                            <div>LAT: {searchResult.lat.toFixed(4)}</div>
                            <div>LNG: {searchResult.lng.toFixed(4)}</div>
                        </div>
                        <button 
                            onClick={confirmAddPlace}
                            disabled={addingPlace}
                            className="w-full py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-lg text-white font-semibold flex items-center justify-center gap-2 transition-all"
                        >
                            {addingPlace ? <Loader2 className="animate-spin" size={18} /> : <><Plus size={18} /> Add to Map</>}
                        </button>
                    </div>
                )}

                <div className="text-center text-slate-600 text-sm mt-8">
                    <MapPin className="mx-auto mb-2 opacity-30" size={32} />
                    <p>Enter any location to find its coordinates.</p>
                </div>
            </div>
        )}

        {/* LIST MODE */}
        {currentMode === ViewMode.LIST && (
            <div className="space-y-3">
                {visitedPlaces.length === 0 ? (
                    <div className="text-center text-slate-500 mt-10">
                        <Map size={48} className="mx-auto mb-4 opacity-50" />
                        <p>No destinations marked yet.</p>
                        <p className="text-sm mt-2">Use the Search tab to add precise locations.</p>
                    </div>
                ) : (
                    visitedPlaces.slice().reverse().map((place) => (
                        <div key={place.id} className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50 hover:border-cyan-500/50 transition-all group relative overflow-hidden">
                             {/* Subtle bg indicator */}
                            <div className="absolute top-0 right-0 p-2 opacity-10 text-6xl font-bold text-slate-500 pointer-events-none select-none">
                                {place.country?.substring(0,2).toUpperCase()}
                            </div>

                            <div className="flex justify-between items-start relative z-10">
                                <div>
                                    <h3 className="font-bold text-lg text-slate-100">{place.name}</h3>
                                    <p className="text-xs text-slate-400">{place.country ? `${place.country} • ` : ''}{place.date}</p>
                                </div>
                                <button 
                                    onClick={() => onRemovePlace(place.id)}
                                    className="text-slate-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                            {place.aiBadge && (
                                <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 bg-cyan-950/50 border border-cyan-900/50 rounded text-xs text-cyan-400">
                                    <Sparkles size={10} />
                                    {place.aiBadge}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        )}

        {/* AI INSIGHT MODE */}
        {currentMode === ViewMode.AI_INSIGHT && (
            <div className="space-y-6">
                <div className="bg-gradient-to-br from-indigo-900/50 to-purple-900/50 p-5 rounded-xl border border-white/10">
                    <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
                        <Sparkles className="text-yellow-400" size={18} />
                        Next Adventure
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed min-h-[80px]">
                        {loadingInsight ? (
                            <span className="animate-pulse">Analyzing your travel patterns via Gemini...</span>
                        ) : insight ? (
                            insight
                        ) : (
                            "Ready to find your next destination? Tap the button below."
                        )}
                    </p>
                    <button 
                        onClick={handleGenerateInsight}
                        disabled={loadingInsight}
                        className="mt-4 w-full py-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg text-sm font-medium transition-all"
                    >
                        {loadingInsight ? "Thinking..." : "Generate Suggestion"}
                    </button>
                </div>

                <div className="bg-slate-800/50 p-5 rounded-xl border border-slate-700">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Stats</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-900 p-3 rounded-lg text-center">
                            <div className="text-2xl font-bold text-white">{percentage}%</div>
                            <div className="text-[10px] text-slate-500">World Explored</div>
                        </div>
                        <div className="bg-slate-900 p-3 rounded-lg text-center">
                            <div className="text-2xl font-bold text-white">{visitedPlaces.length}</div>
                            <div className="text-[10px] text-slate-500">Locations</div>
                        </div>
                    </div>
                </div>
            </div>
        )}

        {/* CHAT MODE */}
        {currentMode === ViewMode.STATS && (
            <div className="flex flex-col h-full -m-4">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {chatHistory.length === 0 && (
                        <div className="text-center text-slate-500 mt-10 opacity-70">
                            <MessageSquare size={32} className="mx-auto mb-2" />
                            <p className="text-sm">Ask TerraGuide anything about your travels!</p>
                        </div>
                    )}
                    {chatHistory.map((msg, i) => (
                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm ${msg.role === 'user' ? 'bg-cyan-600 text-white rounded-br-none' : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700'}`}>
                                {msg.content}
                            </div>
                        </div>
                    ))}
                    {chatLoading && (
                        <div className="flex justify-start">
                            <div className="bg-slate-800 rounded-2xl px-4 py-2 rounded-bl-none flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" />
                                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-75" />
                                <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce delay-150" />
                            </div>
                        </div>
                    )}
                    <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleChatSubmit} className="p-3 bg-slate-900 border-t border-slate-800 flex gap-2">
                    <input 
                        type="text" 
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask about destinations..."
                        className="flex-1 bg-slate-800 border border-slate-700 rounded-full px-4 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                    />
                    <button 
                        type="submit"
                        disabled={chatLoading || !chatInput.trim()}
                        className="p-2 bg-cyan-600 hover:bg-cyan-500 rounded-full text-white disabled:opacity-50 transition-colors"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        )}

      </div>
    </div>
  );
};

export default ControlPanel;
