
import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { GeoJSONData, CountryFeature, VisitedPlace } from '../types';

interface GlobeProps {
  visitedPlaces: VisitedPlace[];
  onCountryClick: (country: CountryFeature) => void;
  onMarkerClick: (place: VisitedPlace) => void;
  width: number;
  height: number;
  focusLocation?: VisitedPlace | null; // Trigger for zoom animation
  selectedCountry?: CountryFeature | null; // Highlight specific country
}

const Globe: React.FC<GlobeProps> = ({ visitedPlaces, onCountryClick, onMarkerClick, width, height, focusLocation, selectedCountry }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [geoData, setGeoData] = useState<GeoJSONData | null>(null);
  
  // State for projection parameters
  const [rotation, setRotation] = useState<[number, number, number]>([0, -10, 0]);
  const [scale, setScale] = useState<number>(0); // 0 = auto based on size
  
  // Interaction State
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  
  // Animation refs
  const animationFrameRef = useRef<number | null>(null);

  // Load GeoJSON data once
  useEffect(() => {
    fetch('https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson')
      .then((res) => res.json())
      .then((data) => {
        setGeoData(data);
      })
      .catch((err) => console.error("Failed to load map data", err));
  }, []);

  // Handle Focus/Zoom Animation
  useEffect(() => {
    if (focusLocation && focusLocation.lat !== undefined && focusLocation.lng !== undefined) {
      const targetRotation: [number, number, number] = [-focusLocation.lng, -focusLocation.lat, 0];
      const startRotation = rotation;
      const startScale = scale || (Math.min(width, height) / 2 - 20);
      const targetScale = 4000; // Deep zoom scale

      const duration = 2000;
      const startTime = performance.now();
      
      const interpolateRot = d3.interpolate(startRotation, targetRotation);
      const interpolateScale = d3.interpolate(startScale, targetScale);
      const ease = d3.easeCubicIn;

      const animate = (time: number) => {
        const elapsed = time - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easedProgress = ease(progress);

        setRotation(interpolateRot(easedProgress));
        setScale(interpolateScale(easedProgress));

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(animate);
        } else {
             // Animation complete
        }
      };

      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = requestAnimationFrame(animate);
    } else {
      // Reset if focus is lost or initial
       if (scale > 1000) { // If we were zoomed in, zoom out
           setScale(Math.min(width, height) / 2 - 20);
       }
    }
    
    return () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    }
  }, [focusLocation, width, height]); // Intentionally omitting rotation from deps to avoid loop reset


  // Projection setup
  const projection = useMemo(() => {
    const currentScale = scale || (Math.min(width, height) / 2 - 20);
    return d3.geoOrthographic()
      .scale(currentScale)
      .translate([width / 2, height / 2])
      .clipAngle(90)
      .rotate(rotation);
  }, [width, height, rotation, scale]);

  const pathGenerator = useMemo(() => {
    return d3.geoPath().projection(projection);
  }, [projection]);

  // Drag logic
  const handleMouseDown = (e: React.MouseEvent) => {
    // Disable drag during zoom
    if(focusLocation) return;
    setIsDragging(true);
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !lastPos.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    
    // Sensitivity factor
    const sensitivity = 0.5;
    setRotation(prev => [prev[0] + dx * sensitivity, prev[1] - dy * sensitivity, prev[2]]);
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    lastPos.current = null;
  };

  // Visited country lookup
  const visitedCountrySet = useMemo(() => {
    const countries = new Set<string>();
    visitedPlaces.forEach(p => {
        if (p.country) countries.add(p.country);
        else countries.add(p.name);
    });
    return countries;
  }, [visitedPlaces]);

  // Prepare Points for markers
  const markers = useMemo(() => {
    return visitedPlaces
      .filter(p => p.lat !== undefined && p.lng !== undefined)
      .map(p => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [p.lng, p.lat]
        },
        properties: { name: p.name, ...p }
      }));
  }, [visitedPlaces]);

  if (!geoData) {
    return (
      <div className="flex items-center justify-center w-full h-full text-cyan-500 animate-pulse">
        Initializing Planetary Data...
      </div>
    );
  }

  return (
    <div 
      className="relative cursor-move overflow-hidden bg-black"
      style={{ width, height, cursor: focusLocation ? 'default' : 'move' }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
        {/* Atmosphere Glow Effect */}
        <div className={`absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,_rgba(6,182,212,0.15),_transparent_70%)] transition-opacity duration-1000 ${focusLocation ? 'opacity-0' : 'opacity-100'}`} />

        <svg ref={svgRef} width={width} height={height} className="block relative z-10">
            <defs>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <radialGradient id="globeGradient" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#0f172a" />
                    <stop offset="100%" stopColor="#020617" />
                </radialGradient>
            </defs>

            {/* Ocean/Background Circle */}
            <circle 
                cx={width / 2} 
                cy={height / 2} 
                r={projection.scale()} 
                fill="url(#globeGradient)" 
                stroke="#1e293b"
                strokeWidth="1"
            />

            {/* Grid Lines (Graticule) */}
            <path
                d={pathGenerator(d3.geoGraticule10()) || undefined}
                fill="none"
                stroke="#1e293b"
                strokeWidth="0.5"
                opacity="0.3"
                className="pointer-events-none"
            />

            {/* Countries Layer */}
            <g>
            {geoData.features.map((feature, i) => {
                const countryName = feature.properties.name;
                const isVisited = visitedCountrySet.has(countryName);
                const isSelected = selectedCountry?.properties?.name === countryName;
                const isHovered = hoveredName === countryName;
                
                const d = pathGenerator(feature);
                if (!d) return null;

                // Priority: Selected > Hover > Visited > Default
                let fillColor = "#334155"; // Default slate
                let strokeColor = "#1e293b"; // Default border
                let strokeWidth = 0.5;
                let fillOpacity = 0.4;

                if (isSelected) {
                    fillColor = "#1e3a8a"; // Dark blue
                    strokeColor = "#fbbf24"; // Gold
                    strokeWidth = 2;
                    fillOpacity = 0.9;
                } else if (isHovered) {
                    if (isVisited) {
                        fillColor = "#0e7490"; // Bright Cyan (Visited Hover)
                        strokeColor = "#ecfeff"; // White/Cyan tint
                        strokeWidth = 1.5;
                        fillOpacity = 0.8;
                    } else {
                        fillColor = "#475569"; // Lighter Slate (Generic Hover)
                        strokeColor = "#94a3b8"; // Light Gray
                        strokeWidth = 1;
                        fillOpacity = 0.6;
                    }
                } else if (isVisited) {
                    fillColor = "#164e63"; // Cyan-900
                    strokeColor = "#22d3ee"; // Cyan-400
                    strokeWidth = 1;
                    fillOpacity = 0.6;
                }

                return (
                <path
                    key={`country-${i}`}
                    d={d}
                    fill={fillColor}
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    className="transition-colors duration-200 ease-in-out"
                    onMouseEnter={() => !isDragging && setHoveredName(countryName)}
                    onMouseLeave={() => setHoveredName(null)}
                    onClick={(e) => {
                        e.stopPropagation(); 
                        onCountryClick(feature);
                    }}
                    style={{
                        cursor: 'pointer',
                        fillOpacity: fillOpacity
                    }}
                >
                    <title>{countryName}</title>
                </path>
                );
            })}
            </g>

            {/* Markers Layer (Street/City Level) */}
            <g>
                {markers.map((marker: any, i) => {
                    const d = pathGenerator(marker.geometry);
                    if (!d) return null;
                    
                    const isFocus = focusLocation?.id === marker.properties.id;

                    // Calculate position manually to place text/circle if d returns generic path for Point
                    const coords = projection(marker.geometry.coordinates as [number, number]);
                    if(!coords) return null;
                    const [cx, cy] = coords;

                    return (
                        <g 
                            key={`marker-${i}`} 
                            className="cursor-pointer group"
                            onClick={(e) => {
                                e.stopPropagation();
                                onMarkerClick(marker.properties);
                            }}
                        >
                            {/* Hit Area */}
                            <circle cx={cx} cy={cy} r="10" fill="transparent" />
                            
                            {/* Actual Dot */}
                            <circle
                                cx={cx}
                                cy={cy}
                                r={isFocus ? 50 : 4}
                                fill="#fff"
                                className="filter url(#glow) transition-all duration-1000"
                                opacity={isFocus ? 0 : 1}
                            >
                                {!isFocus && <animate attributeName="r" values="3;5;3" dur="2s" repeatCount="indefinite" />}
                                {!isFocus && <animate attributeName="opacity" values="1;0.7;1" dur="2s" repeatCount="indefinite" />}
                            </circle>
                            
                            {/* Label */}
                            {!focusLocation && (
                                <text
                                    x={cx + 8}
                                    y={cy + 4}
                                    fontSize="10"
                                    fill="#a5f3fc"
                                    className="select-none font-mono opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                                    style={{ textShadow: '0px 0px 4px #000' }}
                                >
                                    {marker.properties.name}
                                </text>
                            )}
                        </g>
                    );
                })}
            </g>
        </svg>

        {/* Overlay Text for instructions */}
        <div className={`absolute bottom-4 left-4 text-xs text-slate-500 pointer-events-none transition-opacity duration-500 ${focusLocation ? 'opacity-0' : 'opacity-100'}`}>
            DRAG TO ROTATE • CLICK POINTS TO ENTER STREET VIEW • {hoveredName || 'HOVER TO IDENTIFY'}
        </div>
    </div>
  );
};

export default Globe;
