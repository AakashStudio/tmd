"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, MapPin, Globe, Compass, Check, ChevronDown, Loader2 } from "lucide-react";

interface CountryItem {
  code: string;
  name: string;
  flag: string;
}

interface StateItem {
  code: string;
  name: string;
}

interface CityItem {
  name: string;
  latitude?: string;
  longitude?: string;
}

interface LocationPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCity?: string | null;
  currentState?: string | null;
  currentCountry?: string | null;
  onSave: (location: {
    city: string;
    state?: string;
    country?: string;
    latitude?: number;
    longitude?: number;
  }) => Promise<void>;
  isSaving?: boolean;
}

export function LocationPickerModal({
  isOpen,
  onClose,
  currentCity = "Delhi",
  currentState,
  currentCountry = "India",
  onSave,
  isSaving = false,
}: LocationPickerModalProps) {
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [states, setStates] = useState<StateItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);

  const [selectedCountryCode, setSelectedCountryCode] = useState<string>("IN");
  const [selectedCountryName, setSelectedCountryName] = useState<string>("India");
  const [selectedStateCode, setSelectedStateCode] = useState<string>("");
  const [selectedStateName, setSelectedStateName] = useState<string>("");
  const [selectedCityName, setSelectedCityName] = useState<string>(currentCity || "");

  const [latitude, setLatitude] = useState<number | undefined>(undefined);
  const [longitude, setLongitude] = useState<number | undefined>(undefined);

  const [isLoadingCountries, setIsLoadingCountries] = useState<boolean>(true);
  const [isLoadingStates, setIsLoadingStates] = useState<boolean>(false);
  const [isLoadingCities, setIsLoadingCities] = useState<boolean>(false);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [gpsMessage, setGpsMessage] = useState<string | null>(null);

  const isInitialMountRef = useRef<boolean>(true);

  // 1. Fetch Countries on Mount
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setIsLoadingCountries(true);
    isInitialMountRef.current = true;

    fetch("/api/geo?type=countries")
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        const list: CountryItem[] = data.countries || [];
        setCountries(list);

        // Preselect current country if matches
        if (currentCountry) {
          const match = list.find(
            (c) =>
              c.name.toLowerCase() === currentCountry.toLowerCase() ||
              c.code.toLowerCase() === currentCountry.toLowerCase()
          );
          if (match) {
            setSelectedCountryCode(match.code);
            setSelectedCountryName(match.name);
          } else {
            setSelectedCountryCode(list[0]?.code || "IN");
            setSelectedCountryName(list[0]?.name || "India");
          }
        } else {
          setSelectedCountryCode("IN");
          setSelectedCountryName("India");
        }
      })
      .catch((err) => console.error("Error fetching countries:", err))
      .finally(() => {
        if (isMounted) setIsLoadingCountries(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, currentCountry]);

  // 2. Fetch States when selectedCountryCode changes
  useEffect(() => {
    if (!selectedCountryCode) {
      setStates([]);
      setSelectedStateCode("");
      setSelectedStateName("");
      return;
    }

    let isMounted = true;
    setIsLoadingStates(true);

    fetch(`/api/geo?type=states&country=${selectedCountryCode}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        const list: StateItem[] = data.states || [];
        setStates(list);

        if (isInitialMountRef.current && currentState) {
          // Initial mount: try to match current state
          const match = list.find(
            (s) =>
              s.name.toLowerCase() === currentState.toLowerCase() ||
              s.code.toLowerCase() === currentState.toLowerCase()
          );
          if (match) {
            setSelectedStateCode(match.code);
            setSelectedStateName(match.name);
          } else if (list.length > 0) {
            setSelectedStateCode(list[0].code);
            setSelectedStateName(list[0].name);
          }
        } else if (isInitialMountRef.current && selectedCountryCode === "IN") {
          // Default to Delhi if initial mount in India
          const delhiState = list.find((s) => s.name.toLowerCase() === "delhi") || list[0];
          if (delhiState) {
            setSelectedStateCode(delhiState.code);
            setSelectedStateName(delhiState.name);
          }
        } else {
          // Manual user country change: reset state so user picks from dropdown
          setSelectedStateCode("");
          setSelectedStateName("");
          setSelectedCityName("");
        }
      })
      .catch((err) => console.error("Error fetching states:", err))
      .finally(() => {
        if (isMounted) setIsLoadingStates(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCountryCode, currentState]);

  // 3. Fetch Cities when selectedCountryCode and selectedStateCode change
  useEffect(() => {
    if (!selectedCountryCode || !selectedStateCode) {
      setCities([]);
      return;
    }

    let isMounted = true;
    setIsLoadingCities(true);

    fetch(`/api/geo?type=cities&country=${selectedCountryCode}&state=${selectedStateCode}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        const list: CityItem[] = data.cities || [];
        setCities(list);

        if (isInitialMountRef.current && currentCity) {
          const match = list.find(
            (c) => c.name.toLowerCase() === currentCity.toLowerCase()
          );
          if (match) {
            setSelectedCityName(match.name);
          } else if (list.length > 0) {
            setSelectedCityName(list[0].name);
          }
        } else if (list.length === 1) {
          // Only 1 city available in state, auto-select
          setSelectedCityName(list[0].name);
        } else {
          // Reset city selection so user picks from dropdown
          setSelectedCityName("");
        }

        // Once initial mount flow has completed, set flag to false
        isInitialMountRef.current = false;
      })
      .catch((err) => console.error("Error fetching cities:", err))
      .finally(() => {
        if (isMounted) setIsLoadingCities(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCountryCode, selectedStateCode, currentCity]);

  // Handle Country selection change
  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    isInitialMountRef.current = false;
    const code = e.target.value;
    const item = countries.find((c) => c.code === code);
    setSelectedCountryCode(code);
    setSelectedCountryName(item ? item.name : "");
    setSelectedStateCode("");
    setSelectedStateName("");
    setSelectedCityName("");
    setCities([]);
    setGpsMessage(null);
  };

  // Handle State selection change
  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    isInitialMountRef.current = false;
    const code = e.target.value;
    const item = states.find((s) => s.code === code);
    setSelectedStateCode(code);
    setSelectedStateName(item ? item.name : "");
    setSelectedCityName("");
    setGpsMessage(null);
  };

  // Handle City selection change
  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const cityName = e.target.value;
    setSelectedCityName(cityName);
    const cityObj = cities.find((c) => c.name === cityName);
    if (cityObj?.latitude) setLatitude(parseFloat(cityObj.latitude));
    if (cityObj?.longitude) setLongitude(parseFloat(cityObj.longitude));
    setGpsMessage(null);
  };

  // Auto-detect GPS button
  const handleDetectGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    setIsDetectingGps(true);
    setGpsMessage(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);

        try {
          const res = await fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
          );
          if (res.ok) {
            const data = await res.json();
            const cCode = data.countryCode || "IN";
            const cName = data.countryName || "India";
            const sName = data.principalSubdivision || "";
            const cityName = data.city || data.locality || data.principalSubdivision || "";

            setSelectedCountryCode(cCode);
            setSelectedCountryName(cName);

            // Fetch states for detected country
            const stateRes = await fetch(`/api/geo?type=states&country=${cCode}`);
            const stateData = await stateRes.json();
            const stateList: StateItem[] = stateData.states || [];
            setStates(stateList);

            // Match state
            const matchedState = stateList.find(
              (s) =>
                s.name.toLowerCase() === sName.toLowerCase() ||
                s.code.toLowerCase() === sName.toLowerCase()
            );

            const activeStateCode = matchedState ? matchedState.code : stateList[0]?.code || "";
            const activeStateName = matchedState ? matchedState.name : stateList[0]?.name || sName;

            setSelectedStateCode(activeStateCode);
            setSelectedStateName(activeStateName);

            // Fetch cities for detected state
            if (activeStateCode) {
              const cityRes = await fetch(
                `/api/geo?type=cities&country=${cCode}&state=${activeStateCode}`
              );
              const cityData = await cityRes.json();
              const cityList: CityItem[] = cityData.cities || [];
              setCities(cityList);

              const matchedCity = cityList.find(
                (c) => c.name.toLowerCase() === cityName.toLowerCase()
              );
              setSelectedCityName(
                matchedCity ? matchedCity.name : cityName || cityList[0]?.name || ""
              );
            } else {
              setSelectedCityName(cityName);
            }

            setGpsMessage(`✓ Auto-detected: ${cityName || activeStateName}, ${cName}`);
          }
        } catch (err) {
          console.warn("GPS reverse geocode error:", err);
        } finally {
          setIsDetectingGps(false);
        }
      },
      (err) => {
        console.warn("Geolocation error:", err.message);
        setIsDetectingGps(false);
        alert("Could not detect location. Please select country, state, and city from dropdowns.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirm = async () => {
    const finalCity = selectedCityName.trim() || selectedStateName || "Delhi";
    const selectedCityObj = cities.find(
      (c) => c.name.toLowerCase() === finalCity.toLowerCase()
    );

    const lat = latitude ?? (selectedCityObj?.latitude ? parseFloat(selectedCityObj.latitude) : undefined);
    const lng = longitude ?? (selectedCityObj?.longitude ? parseFloat(selectedCityObj.longitude) : undefined);

    await onSave({
      city: finalCity,
      state: selectedStateName || undefined,
      country: selectedCountryName || "India",
      latitude: lat,
      longitude: lng,
    });
  };

  if (!isOpen) return null;

  const POPULAR_CITY_ROWS = [
    [
      { city: "Indore", state: "Madhya Pradesh" },
      { city: "Bhopal", state: "Madhya Pradesh" },
      { city: "Delhi", state: "Delhi" },
    ],
    [
      { city: "Mumbai", state: "Maharashtra" },
      { city: "Pune", state: "Maharashtra" },
      { city: "Bangalore", state: "Karnataka" },
    ],
    [
      { city: "Jaipur", state: "Rajasthan" },
      { city: "Ahmedabad", state: "Gujarat" },
      { city: "Hyderabad", state: "Telangana" },
    ],
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md bg-[#191816] border border-[#2e2c28] rounded-3xl p-6 text-[#F5F4F2] flex flex-col max-h-[88vh] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2e2c28] pb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-[#FFC629] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#FFC629] whitespace-nowrap">Change Discovery City</h3>
              <p className="text-xs text-[#A8A39B]">Explore verified singles in another city</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-[#22201d] border border-[#35322d] text-[#A8A39B] hover:text-[#F5F4F2] flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-1 scrollbar-thin">
          {/* 3 Clean Rows x 3 Balanced Popular Cities */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-semibold text-[#A8A39B] uppercase tracking-wider block">
              Popular Cities (1-Tap Switch)
            </span>
            <div className="space-y-2">
              {POPULAR_CITY_ROWS.map((row, rowIdx) => (
                <div key={rowIdx} className="grid grid-cols-3 gap-2">
                  {row.map((hub) => {
                    const isSelected = selectedCityName.toLowerCase() === hub.city.toLowerCase();
                    return (
                      <button
                        key={hub.city}
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          onSave({
                            city: hub.city,
                            state: hub.state,
                            country: "India",
                          })
                        }
                        className={`py-2.5 px-2 rounded-full text-xs font-semibold transition active:scale-95 truncate cursor-pointer border ${
                          isSelected
                            ? "bg-[#FFC629] text-[#121110] border-[#FFC629] font-bold"
                            : "bg-[#141311] text-[#F5F4F2] border-[#35322d] hover:border-[#FFC629]/50"
                        }`}
                      >
                        {hub.city}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Quick GPS Auto-detect Button */}
          <button
            type="button"
            onClick={handleDetectGps}
            disabled={isDetectingGps}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[#FFC629] text-xs font-semibold hover:bg-amber-500/15 active:scale-[0.98] transition cursor-pointer disabled:opacity-50"
          >
            {isDetectingGps ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Auto-detecting via GPS...</span>
              </>
            ) : (
              <>
                <MapPin className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>⚡ Auto-Detect Location (GPS)</span>
              </>
            )}
          </button>

          {gpsMessage && (
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 font-semibold flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{gpsMessage}</span>
            </div>
          )}

          {/* 1. Country Dropdown */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#C9C6C1] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>1. Select Country</span>
              </label>
              {isLoadingCountries && (
                <Loader2 className="w-3 h-3 text-[#FFC629] animate-spin" />
              )}
            </div>

            <div className="relative">
              <select
                value={selectedCountryCode}
                onChange={handleCountryChange}
                disabled={isLoadingCountries}
                className="w-full px-3.5 py-3 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs font-medium focus:outline-none focus:border-[#FFC629] appearance-none cursor-pointer pr-10"
              >
                {isLoadingCountries && (
                  <option value="" disabled className="bg-[#191816] text-[#959088]">
                    Loading countries...
                  </option>
                )}
                {countries.map((c) => (
                  <option key={c.code} value={c.code} className="bg-[#191816] text-[#F5F4F2]">
                    {c.flag} {c.name} ({c.code})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#A8A39B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 2. State / Province Dropdown */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#C9C6C1] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>2. Select State / Province</span>
              </label>
              {isLoadingStates && (
                <Loader2 className="w-3 h-3 text-[#FFC629] animate-spin" />
              )}
            </div>

            <div className="relative">
              <select
                value={selectedStateCode}
                onChange={handleStateChange}
                disabled={isLoadingStates || states.length === 0}
                className="w-full px-3.5 py-3 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs font-medium focus:outline-none focus:border-[#FFC629] appearance-none cursor-pointer pr-10 disabled:opacity-50"
              >
                <option value="" disabled className="bg-[#191816] text-[#959088]">
                  {isLoadingStates
                    ? "Loading states..."
                    : states.length === 0
                    ? "No states available"
                    : "-- Select State / Province --"}
                </option>
                {states.map((s) => (
                  <option key={s.code} value={s.code} className="bg-[#191816] text-[#F5F4F2]">
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#A8A39B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 3. City Dropdown */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#C9C6C1] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#FFC629]" />
                <span>3. Select City</span>
              </label>
              {isLoadingCities && (
                <Loader2 className="w-3 h-3 text-[#FFC629] animate-spin" />
              )}
            </div>

            <div className="relative">
              <select
                value={selectedCityName}
                onChange={handleCityChange}
                disabled={isLoadingCities || !selectedStateCode || cities.length === 0}
                className="w-full px-3.5 py-3 rounded-lg bg-[#141311] border border-[#35322d] text-[#F5F4F2] text-xs font-medium focus:outline-none focus:border-[#FFC629] appearance-none cursor-pointer pr-10 disabled:opacity-50"
              >
                <option value="" disabled className="bg-[#191816] text-[#959088]">
                  {isLoadingCities
                    ? "Loading cities..."
                    : !selectedStateCode
                    ? "-- Select a state first --"
                    : cities.length === 0
                    ? "No cities available"
                    : "-- Select City --"}
                </option>
                {cities.map((city, idx) => (
                  <option key={`${city.name}-${idx}`} value={city.name} className="bg-[#191816] text-[#F5F4F2]">
                    {city.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[#A8A39B] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Selection Preview Card */}
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center gap-2.5">
            <span className="text-base">📍</span>
            <div className="flex-1 truncate">
              <span className="text-[10px] text-[#FFC629] font-bold uppercase tracking-wider block">
                Selected Location:
              </span>
              <span className="font-bold text-[#F5F4F2] text-xs truncate block">
                {selectedCityName || "Select city"}
                {selectedStateName ? `, ${selectedStateName}` : ""}
                {selectedCountryName ? `, ${selectedCountryName}` : ""}
              </span>
            </div>
            {selectedCityName && (
              <Check className="w-4 h-4 text-[#FFC629] shrink-0 stroke-[3]" />
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 pb-1 border-t border-[#2e2c28] shrink-0">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSaving || !selectedCityName}
            className="w-full py-3.5 rounded-lg bg-[#FFC629] hover:bg-[#ffcf47] text-[#121110] font-bold text-sm transition active:scale-95 shadow-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Location...</span>
              </>
            ) : (
              "Confirm & Save"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
