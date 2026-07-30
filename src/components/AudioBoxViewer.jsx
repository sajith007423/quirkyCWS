import React, { useState, useEffect, useRef } from 'react';
import { Music, Upload, Link as LinkIcon, Settings, Play, Pause, Volume2, VolumeX, Disc } from 'lucide-react';

export default function AudioBoxViewer({
  element,
  isSelected,
  isPresentationMode = false,
  onUpdateContent,
  onDragStart
}) {
  const content = typeof element.content === 'object' && element.content !== null
    ? element.content
    : {};

  const [url, setUrl] = useState(content.url || '');
  const [title, setTitle] = useState(content.title || 'Audio Track');
  const [artist, setArtist] = useState(content.artist || 'Unknown Artist');
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [inputUrl, setInputUrl] = useState(content.url || '');
  const [inputTitle, setInputTitle] = useState(content.title || 'Audio Track');
  const [inputArtist, setInputArtist] = useState(content.artist || 'Unknown Artist');

  const audioRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (typeof element.content === 'object' && element.content !== null) {
      if (element.content.url !== undefined) {
        setUrl(element.content.url);
        setInputUrl(element.content.url);
      }
      if (element.content.title !== undefined) {
        setTitle(element.content.title);
        setInputTitle(element.content.title);
      }
      if (element.content.artist !== undefined) {
        setArtist(element.content.artist);
        setInputArtist(element.content.artist);
      }
    }
  }, [element.content]);

  const updateContent = (patch) => {
    if (onUpdateContent) {
      onUpdateContent({
        url,
        title,
        artist,
        ...patch
      });
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const blobUrl = URL.createObjectURL(file);
      const cleanName = file.name.replace(/\.[^/.]+$/, "");
      setUrl(blobUrl);
      setTitle(cleanName);
      setInputUrl(blobUrl);
      setInputTitle(cleanName);
      updateContent({ url: blobUrl, title: cleanName });
    }
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setUrl(inputUrl);
    setTitle(inputTitle);
    setArtist(inputArtist);
    updateContent({ url: inputUrl, title: inputTitle, artist: inputArtist });
    setShowSettings(false);
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  return (
    <div
      className="relative w-full h-full select-none glass-panel rounded-2xl flex flex-col overflow-hidden"
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        background: 'var(--ui-surface, rgba(30, 18, 51, 0.95))',
        borderColor: 'var(--ui-border, rgba(255, 255, 255, 0.2))',
        borderWidth: '2px',
        borderStyle: 'solid',
        color: 'var(--ui-text, #f8fafc)'
      }}
    >
      {/* HEADER DRAG BAR */}
      <div
        className="flex items-center justify-between px-3 py-2 border-b gap-2 cursor-move select-none"
        style={{
          borderColor: 'rgba(255, 255, 255, 0.15)',
          background: 'rgba(0, 0, 0, 0.3)'
        }}
        onMouseDown={(e) => {
          if (!isPresentationMode && onDragStart) onDragStart(e);
        }}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <Music className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="text-xs font-bold truncate tracking-wide text-slate-200">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0" onMouseDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            title="Audio Settings / Change Track"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SETTINGS MODAL / OVERLAY */}
      {showSettings ? (
        <div className="flex-1 p-3 flex flex-col justify-center gap-2 bg-slate-900/90 text-xs overflow-y-auto">
          <form onSubmit={handleSaveSettings} className="flex flex-col gap-2">
            <label className="text-slate-300 font-semibold">Track Title:</label>
            <input
              type="text"
              value={inputTitle}
              onChange={(e) => setInputTitle(e.target.value)}
              className="px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              placeholder="Song / Audio Title"
            />

            <label className="text-slate-300 font-semibold">Artist / Creator:</label>
            <input
              type="text"
              value={inputArtist}
              onChange={(e) => setInputArtist(e.target.value)}
              className="px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              placeholder="Artist Name"
            />

            <label className="text-slate-300 font-semibold mt-1">Audio URL (MP3, WAV, OGG):</label>
            <input
              type="url"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              className="px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-emerald-500"
              placeholder="https://example.com/audio.mp3"
            />

            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="audio/*"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-emerald-600/30 border border-emerald-500/50 hover:bg-emerald-600/50 text-emerald-200 text-xs transition-colors"
              >
                <Upload className="w-3.5 h-3.5" /> Upload File
              </button>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : url ? (
        /* AUDIO PLAYER DISPLAY WITH SPINNING VINYL DISC */
        <div className="flex-1 p-3 flex flex-col justify-between items-center bg-slate-900/60 text-slate-200">
          <div className="flex items-center gap-3 w-full my-auto">
            {/* Spinning Vinyl Disc Icon */}
            <div className="relative flex-shrink-0">
              <Disc
                className={`w-14 h-14 text-emerald-400 ${isPlaying ? 'animate-spin' : ''}`}
                style={{ animationDuration: '3s' }}
              />
              <div className="absolute inset-0 m-auto w-4 h-4 rounded-full bg-slate-900 border-2 border-emerald-500 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </div>
            </div>

            {/* Track Info */}
            <div className="flex-1 overflow-hidden">
              <div className="text-sm font-bold truncate text-white">{title}</div>
              <div className="text-xs text-slate-400 truncate mt-0.5">{artist}</div>
            </div>
          </div>

          {/* HTML5 Audio Player & Controls */}
          <div className="w-full mt-2" onMouseDown={(e) => e.stopPropagation()}>
            <audio
              ref={audioRef}
              src={url}
              controls
              className="w-full h-9 rounded-lg"
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
            />
          </div>
        </div>
      ) : (
        /* EMPTY STATE / PROMPT SOURCE */
        <div className="flex-1 p-4 flex flex-col items-center justify-center text-center gap-3 bg-slate-900/50">
          <div className="p-3 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Music className="w-8 h-8" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-200">No Audio Source</div>
            <div className="text-xs text-slate-400 mt-0.5">Upload an audio file (MP3/WAV) or enter an Audio URL</div>
          </div>

          <div className="flex items-center gap-2 mt-1" onMouseDown={(e) => e.stopPropagation()}>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="audio/*"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Audio
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs transition-colors"
            >
              <LinkIcon className="w-3.5 h-3.5" /> Enter URL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
