import React, { useState, useEffect } from 'react';
import { Lock, Unlock } from 'lucide-react';

export default function ChronoBoxViewer({
  element,
  isSelected,
  isPresentationMode = false,
  onUpdateContent,
  onDragStart
}) {
  const content = typeof element.content === 'object' && element.content !== null
    ? element.content
    : {};

  // State Variables
  const [isRunning, setIsRunning] = useState(content.isRunning !== undefined ? content.isRunning : true);
  const [isLocked, setIsLocked] = useState(content.isLocked !== undefined ? content.isLocked : false);
  const [displayMode, setDisplayMode] = useState(content.displayMode || content.mode || 'DIGITAL'); // 'DIGITAL' | 'ANALOG'
  const [is24Hour, setIs24Hour] = useState(content.is24Hour !== undefined ? content.is24Hour : (content.format24h || false));
  const [headerMonthText, setHeaderMonthText] = useState(content.headerMonthText || content.month || 'JULY');
  const [dateDayText, setDateDayText] = useState(content.dateDayText || (content.day !== undefined ? `${content.day}` : '30'));
  const [dateSuffixText, setDateSuffixText] = useState(content.dateSuffixText || 'th');
  const [dateYearText, setDateYearText] = useState(content.dateYearText || (content.year !== undefined ? `${content.year}` : '2026'));

  // Dynamic scaling clock dial size based on element dimensions
  const elW = element?.w || 320;
  const elH = element?.h || 380;
  const circleSize = Math.max(110, Math.min(Math.round(elW * 0.52), Math.round(elH * 0.44), 180));

  // Internal Date object
  const [currentTime, setCurrentTime] = useState(() => {
    if (content.currentTimeIso) {
      const parsed = new Date(content.currentTimeIso);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });

  // Sync state when element.content updates externally
  useEffect(() => {
    if (typeof element.content === 'object' && element.content !== null) {
      if (element.content.isRunning !== undefined) setIsRunning(element.content.isRunning);
      if (element.content.isLocked !== undefined) setIsLocked(element.content.isLocked);
      if (element.content.displayMode || element.content.mode) setDisplayMode(element.content.displayMode || element.content.mode);
      if (element.content.is24Hour !== undefined) setIs24Hour(element.content.is24Hour);
      if (element.content.format24h !== undefined && element.content.is24Hour === undefined) setIs24Hour(element.content.format24h);
      if (element.content.headerMonthText || element.content.month) setHeaderMonthText(element.content.headerMonthText || element.content.month);
      if (element.content.dateDayText !== undefined) setDateDayText(`${element.content.dateDayText}`);
      else if (element.content.day !== undefined) setDateDayText(`${element.content.day}`);
      if (element.content.dateSuffixText !== undefined) setDateSuffixText(element.content.dateSuffixText);
      if (element.content.dateYearText !== undefined) setDateYearText(`${element.content.dateYearText}`);
      else if (element.content.year !== undefined) setDateYearText(`${element.content.year}`);
    }
  }, [element.content]);

  // Real-time ticking loop driven by isRunning & isLocked
  useEffect(() => {
    if (!isRunning || isLocked) return;

    const interval = setInterval(() => {
      setCurrentTime(prev => new Date(prev.getTime() + 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, isLocked]);

  // Persist state updates
  const updateContent = (patch) => {
    if (onUpdateContent) {
      onUpdateContent({
        isRunning,
        isLocked,
        displayMode,
        is24Hour,
        headerMonthText,
        dateDayText,
        dateSuffixText,
        dateYearText,
        currentTimeIso: currentTime.toISOString(),
        ...patch
      });
    }
  };

  // Button Actions
  const handleSetClick = () => {
    if (isLocked) return;
    const now = new Date();
    const monthNames = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
    const monthStr = monthNames[now.getMonth()];
    const dayStr = `${now.getDate()}`;
    const yearStr = `${now.getFullYear()}`;

    const s = ["th", "st", "nd", "rd"];
    const d = now.getDate();
    const v = d % 100;
    const suffixStr = s[(v - 20) % 10] || s[v] || s[0];

    setCurrentTime(now);
    setHeaderMonthText(monthStr);
    setDateDayText(dayStr);
    setDateSuffixText(suffixStr);
    setDateYearText(yearStr);

    updateContent({
      currentTimeIso: now.toISOString(),
      headerMonthText: monthStr,
      dateDayText: dayStr,
      dateSuffixText: suffixStr,
      dateYearText: yearStr
    });
  };

  const handleRunToggle = () => {
    if (isLocked) return;
    const nextRun = !isRunning;
    setIsRunning(nextRun);
    updateContent({ isRunning: nextRun });
  };

  const handleSetDisplayMode = (mode) => {
    if (isLocked) return;
    setDisplayMode(mode);
    updateContent({ displayMode: mode });
  };

  const handleSetFormat1224 = (use24) => {
    if (isLocked) return;
    setIs24Hour(use24);
    updateContent({ is24Hour: use24 });
  };

  const handleToggleLock = () => {
    const nextLocked = !isLocked;
    setIsLocked(nextLocked);
    const patch = { isLocked: nextLocked };
    if (nextLocked) {
      setIsRunning(false);
      patch.isRunning = false;
    }
    updateContent(patch);
  };

  // Digital time formatting
  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const seconds = currentTime.getSeconds();

  let digitalTimeText = '';
  let digitalPeriodText = '';

  if (is24Hour) {
    const hh = String(hours).padStart(2, '0');
    const mm = String(minutes).padStart(2, '0');
    digitalTimeText = `${hh}:${mm}`;
    digitalPeriodText = '';
  } else {
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const mm = String(minutes).padStart(2, '0');
    digitalTimeText = `${displayHours}:${mm}`;
    digitalPeriodText = period;
  }

  // Analog hands angles math
  const secAngle = seconds * 6;
  const minAngle = (minutes + seconds / 60) * 6;
  const hourAngle = ((hours % 12) + minutes / 60) * 30;

  return (
    <div
      className="relative w-full h-full select-none"
      style={{
        boxSizing: 'border-box',
        overflow: 'visible'
      }}
    >
      {/* MAIN WHITE TEAR-OFF CALENDAR CONTAINER */}
      <div
        className="relative w-full h-full bg-white rounded-b-lg flex flex-col items-center justify-between select-none"
        style={{
          backgroundColor: '#ffffff',
          color: '#000000',
          border: '5px solid #000000',
          boxShadow: '8px 8px 0px #000000',
          boxSizing: 'border-box',
          overflow: 'visible',
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
        onMouseDown={(e) => {
          if (!isPresentationMode && onDragStart) onDragStart(e);
        }}
      >
        {/* TOP BLACK BINDING LOOPS (5 Rings Spanning FULL Width) */}
        <div
          className="absolute -top-9 left-0 right-0 flex justify-between px-2 z-30 pointer-events-none"
          style={{
            position: 'absolute',
            top: '-36px',
            left: 0,
            right: 0,
            width: '100%',
            display: 'flex',
            justify: 'space-between',
            paddingLeft: '8px',
            paddingRight: '8px',
            zIndex: 30,
            pointerEvents: 'none',
            overflow: 'visible'
          }}
        >
          {[1, 2, 3, 4, 5].map((ring) => (
            <svg key={ring} width="45" height="50" viewBox="0 0 50 55" fill="none">
              <path
                d="M 12 45 C 5 30, 5 10, 22 5 C 42 0, 45 25, 25 40 C 15 48, 8 35, 12 25"
                stroke="black"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          ))}
        </div>

        {/* RED HEADER BANNER ("JULY" - Double click toggles Lock when all buttons are hidden) */}
        <div
          className="w-full bg-[#E5191C] border-b-4 border-black text-center z-10"
          style={{
            width: '100%',
            backgroundColor: '#E5191C',
            borderColor: '#000000',
            borderBottomWidth: '4px',
            paddingTop: '10px',
            paddingBottom: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            cursor: isPresentationMode ? 'default' : 'move',
            flexShrink: 0
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            handleToggleLock();
          }}
          title={isLocked ? "Timestamp Locked (Double-click banner to unlock controls)" : "Drag to move card"}
        >
          <span
            className="text-white font-black uppercase font-sans text-center"
            style={{
              color: '#ffffff',
              filter: 'drop-shadow(2px 2px 0px #000000)',
              fontWeight: 900,
              fontSize: '28px',
              letterSpacing: '0.1em',
              textAlign: 'center',
              width: '100%',
              display: 'block'
            }}
          >
            {headerMonthText}
          </span>
        </div>

        {/* MIDDLE SECTION FOR SIDE TABS + CENTER CLOCK CIRCLE */}
        <div
          className="relative w-full flex-1 flex items-center justify-center my-2 py-1"
          style={{
            position: 'relative',
            width: '100%',
            flex: '1 1 0%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#ffffff'
          }}
        >

          {/* LEFT SIDE CONTROL TABS (PROTRUDING VERTICALLY DOWN: set, run, ~, lock - HIDDEN WHEN LOCKED) */}
          {!isLocked && (
            <div
              className="absolute flex flex-col gap-2 z-20"
              style={{
                position: 'absolute',
                left: '-48px',
                top: '50%',
                transform: 'translateY(-50%)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                zIndex: 20
              }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* Set Button */}
              <button
                type="button"
                onClick={handleSetClick}
                onMouseDown={(e) => e.stopPropagation()}
                className="tab-btn flex items-center justify-center text-sm font-black lowercase tracking-tight rounded-l-md cursor-pointer"
                style={{
                  width: '48px',
                  height: '38px',
                  border: '3px solid #000000',
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  fontWeight: 900,
                  boxShadow: '2px 2px 0px #000000'
                }}
                title="Fetch / Reset Time"
              >
                set
              </button>

              {/* Run Button */}
              <button
                type="button"
                onClick={handleRunToggle}
                onMouseDown={(e) => e.stopPropagation()}
                className={`tab-btn flex items-center justify-center text-sm font-black lowercase tracking-tight rounded-l-md cursor-pointer ${isRunning ? 'active' : ''}`}
                style={{
                  width: '48px',
                  height: '38px',
                  border: '3px solid #000000',
                  backgroundColor: isRunning ? '#86efac' : '#ffffff',
                  color: '#000000',
                  fontWeight: 900,
                  boxShadow: '2px 2px 0px #000000'
                }}
                title="Start/Pause Clock"
              >
                run
              </button>

              {/* Sine Wave Button (Analog Clock Mode) */}
              <button
                type="button"
                onClick={() => handleSetDisplayMode('ANALOG')}
                onMouseDown={(e) => e.stopPropagation()}
                className={`tab-btn flex items-center justify-center rounded-l-md cursor-pointer ${displayMode === 'ANALOG' ? 'active' : ''}`}
                style={{
                  width: '48px',
                  height: '38px',
                  border: '3px solid #000000',
                  backgroundColor: displayMode === 'ANALOG' ? '#87d7ec' : '#ffffff',
                  color: '#000000',
                  boxShadow: '2px 2px 0px #000000'
                }}
                title="Analog Clock Mode"
              >
                <svg className="w-6 h-6" viewBox="0 0 32 32" style={{ width: '26px', height: '26px' }}>
                  <path
                    d="M 4 16 C 8 6, 12 6, 16 16 C 20 26, 24 26, 28 16"
                    style={{
                      stroke: '#000000',
                      strokeWidth: 3.5,
                      fill: 'none',
                      strokeLinecap: 'round',
                      strokeLinejoin: 'round'
                    }}
                  />
                </svg>
              </button>

              {/* Lock / Timestamp Button (Positioned vertically under Sine Wave button - Hides all buttons on click) */}
              <button
                type="button"
                onClick={handleToggleLock}
                onMouseDown={(e) => e.stopPropagation()}
                className="tab-btn flex items-center justify-center rounded-l-md cursor-pointer"
                style={{
                  width: '48px',
                  height: '38px',
                  border: '3px solid #000000',
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  boxShadow: '2px 2px 0px #000000'
                }}
                title="Lock Timestamp (Hides all side buttons & freezes clock)"
              >
                <Unlock className="w-5 h-5 text-black" />
              </button>
            </div>
          )}

          {/* CENTER BLUE CLOCK FACE (SCALES PROPORTIONALLY WITH RESIZING) */}
          <div
            className="relative rounded-full bg-[#87D7EC] flex items-center justify-center shadow-inner overflow-hidden"
            style={{
              width: `${circleSize}px`,
              height: `${circleSize}px`,
              backgroundColor: '#87D7EC',
              border: '5px solid #000000',
              borderRadius: '50%',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              flexShrink: 0,
              margin: '0 auto'
            }}
          >
            {/* Dial Hour Tick Marks (12 Ticks) */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100">
              <line x1="50" y1="5" x2="50" y2="15" stroke="black" strokeWidth="3" />
              <line x1="72.5" y1="11" x2="67.5" y2="19.6" stroke="black" strokeWidth="2.5" />
              <line x1="89" y1="27.5" x2="80.4" y2="32.5" stroke="black" strokeWidth="2.5" />
              <line x1="95" y1="50" x2="85" y2="50" stroke="black" strokeWidth="3" />
              <line x1="89" y1="72.5" x2="80.4" y2="67.5" stroke="black" strokeWidth="2.5" />
              <line x1="72.5" y1="89" x2="67.5" y2="80.4" stroke="black" strokeWidth="2.5" />
              <line x1="50" y1="95" x2="50" y2="85" stroke="black" strokeWidth="3" />
              <line x1="27.5" y1="89" x2="32.5" y2="80.4" stroke="black" strokeWidth="2.5" />
              <line x1="11" y1="72.5" x2="19.6" y2="67.5" stroke="black" strokeWidth="2.5" />
              <line x1="5" y1="50" x2="15" y2="50" stroke="black" strokeWidth="3" />
              <line x1="11" y1="27.5" x2="19.6" y2="32.5" stroke="black" strokeWidth="2.5" />
              <line x1="27.5" y1="11" x2="32.5" y2="19.6" stroke="black" strokeWidth="2.5" />
            </svg>

            {/* DIGITAL TIME DISPLAY (ABSOLUTELY PINNED TO DEAD CENTER OF CYAN CIRCLE) */}
            {displayMode === 'DIGITAL' && (
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#000000',
                  fontWeight: 900,
                  zIndex: 20,
                  width: '100%',
                  pointerEvents: 'none'
                }}
              >
                <div
                  style={{
                    fontSize: '28px',
                    fontWeight: 900,
                    color: '#000000',
                    lineHeight: 1,
                    letterSpacing: '-0.03em',
                    fontFamily: 'Arial, Inter, sans-serif'
                  }}
                >
                  {digitalTimeText}
                </div>
                {digitalPeriodText && (
                  <div
                    style={{
                      fontSize: '18px',
                      fontWeight: 900,
                      color: '#000000',
                      marginTop: '3px',
                      lineHeight: 1,
                      letterSpacing: '0.05em',
                      fontFamily: 'Arial, Inter, sans-serif'
                    }}
                  >
                    {digitalPeriodText}
                  </div>
                )}
              </div>
            )}

            {/* ANALOG CLOCK HANDS (ABSOLUTELY PINNED TO DEAD CENTER OF CYAN CIRCLE) */}
            {displayMode === 'ANALOG' && (
              <svg
                viewBox="0 0 100 100"
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '100%',
                  height: '100%',
                  zIndex: 20,
                  pointerEvents: 'none'
                }}
              >
                {/* Hour Hand */}
                <line
                  x1="50" y1="50" x2="50" y2="26"
                  stroke="black" strokeWidth="4.5" strokeLinecap="round"
                  transform={`rotate(${hourAngle} 50 50)`}
                />
                {/* Minute Hand */}
                <line
                  x1="50" y1="50" x2="50" y2="18"
                  stroke="black" strokeWidth="3" strokeLinecap="round"
                  transform={`rotate(${minAngle} 50 50)`}
                />
                {/* Second Hand */}
                <line
                  x1="50" y1="50" x2="50" y2="14"
                  stroke="#E5191C" strokeWidth="2" strokeLinecap="round"
                  transform={`rotate(${secAngle} 50 50)`}
                />
                {/* Center Pivot Pin */}
                <circle cx="50" cy="50" r="3.5" fill="black" />
                <circle cx="50" cy="50" r="1.5" fill="#87D7EC" />
              </svg>
            )}
          </div>

          {/* RIGHT SIDE CONTROL TABS (PROTRUDING VERTICALLY DOWN ON RIGHT EDGE - HIDDEN WHEN LOCKED) */}
          {!isLocked && (
            <div
              className="absolute flex flex-col gap-2 z-20"
              style={{
                position: 'absolute',
                right: '-48px',
                top: '50%',
                transform: 'translateY(-50%)',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                zIndex: 20
              }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              {/* 12hr Button */}
              <button
                type="button"
                onClick={() => handleSetFormat1224(false)}
                onMouseDown={(e) => e.stopPropagation()}
                className={`tab-btn flex items-center justify-center text-xs font-black lowercase tracking-tighter rounded-r-md cursor-pointer ${!is24Hour ? 'active' : ''}`}
                style={{
                  width: '48px',
                  height: '38px',
                  border: '3px solid #000000',
                  backgroundColor: !is24Hour ? '#87d7ec' : '#ffffff',
                  color: '#000000',
                  fontWeight: 900,
                  boxShadow: '2px 2px 0px #000000'
                }}
                title="12 Hour Format"
              >
                12hr
              </button>

              {/* 24hr Button */}
              <button
                type="button"
                onClick={() => handleSetFormat1224(true)}
                onMouseDown={(e) => e.stopPropagation()}
                className={`tab-btn flex items-center justify-center text-xs font-black lowercase tracking-tighter rounded-r-md cursor-pointer ${is24Hour ? 'active' : ''}`}
                style={{
                  width: '48px',
                  height: '38px',
                  border: '3px solid #000000',
                  backgroundColor: is24Hour ? '#87d7ec' : '#ffffff',
                  color: '#000000',
                  fontWeight: 900,
                  boxShadow: '2px 2px 0px #000000'
                }}
                title="24 Hour Format"
              >
                24hr
              </button>

              {/* Square Wave Button (Digital Clock Mode) */}
              <button
                type="button"
                onClick={() => handleSetDisplayMode('DIGITAL')}
                onMouseDown={(e) => e.stopPropagation()}
                className={`tab-btn flex items-center justify-center rounded-r-md cursor-pointer ${displayMode === 'DIGITAL' ? 'active' : ''}`}
                style={{
                  width: '48px',
                  height: '38px',
                  border: '3px solid #000000',
                  backgroundColor: displayMode === 'DIGITAL' ? '#87d7ec' : '#ffffff',
                  color: '#000000',
                  boxShadow: '2px 2px 0px #000000'
                }}
                title="Digital Clock Mode"
              >
                <svg className="w-6 h-6" viewBox="0 0 32 32" style={{ width: '26px', height: '26px' }}>
                  <path
                    d="M 4 22 L 4 10 L 12 10 L 12 22 L 20 22 L 20 10 L 28 10 L 28 22"
                    style={{
                      stroke: '#000000',
                      strokeWidth: 3.5,
                      fill: 'none',
                      strokeLinecap: 'round',
                      strokeLinejoin: 'round'
                    }}
                  />
                </svg>
              </button>
            </div>
          )}

        </div>

        {/* BOTTOM TEAR-OFF CALENDAR DATE DISPLAY */}
        <div
          className="text-center leading-none font-sans pb-3"
          style={{ color: '#000000', marginTop: '4px', textAlign: 'center' }}
        >
          <div className="inline-flex items-start justify-center font-black text-black" style={{ color: '#000000', fontWeight: 900 }}>
            <span className="text-7xl font-black tracking-tighter leading-none" style={{ fontSize: '64px', fontWeight: 900, color: '#000000', lineHeight: 1 }}>
              {dateDayText}
            </span>
            <span className="text-3xl font-black align-top ml-1 leading-tight" style={{ fontSize: '28px', fontWeight: 900, color: '#000000', lineHeight: 1 }}>
              {dateSuffixText}
            </span>
          </div>
          <div className="text-3xl font-black tracking-widest text-black mt-1" style={{ fontSize: '26px', fontWeight: 900, color: '#000000' }}>
            {dateYearText}
          </div>
        </div>

      </div>
    </div>
  );
}
