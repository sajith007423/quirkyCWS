import React, { useState, useEffect, useRef } from 'react';
import { Video, Upload, Link as LinkIcon, Settings, Play, Pause, Volume2, VolumeX, Maximize, RotateCcw } from 'lucide-react';

export default function VideoBoxViewer({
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
  const [title, setTitle] = useState(content.title || 'Video Player');
  const [isLoop, setIsLoop] = useState(content.isLoop !== undefined ? content.isLoop : false);
  const [isMuted, setIsMuted] = useState(content.isMuted !== undefined ? content.isMuted : false);
  const [showSettings, setShowSettings] = useState(false);
  const [inputUrl, setInputUrl] = useState(content.url || '');
  const [inputTitle, setInputTitle] = useState(content.title || 'Video Player');

  const videoRef = useRef(null);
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
      if (element.content.isLoop !== undefined) setIsLoop(element.content.isLoop);
      if (element.content.isMuted !== undefined) setIsMuted(element.content.isMuted);
    }
  }, [element.content]);

  const updateContent = (patch) => {
    if (onUpdateContent) {
      onUpdateContent({
        url,
        title,
        isLoop,
        isMuted,
        ...patch
      });
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const blobUrl = URL.createObjectURL(file);
      setUrl(blobUrl);
      setTitle(file.name);
      setInputUrl(blobUrl);
      setInputTitle(file.name);
      updateContent({ url: blobUrl, title: file.name });
    }
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setUrl(inputUrl);
    setTitle(inputTitle);
    updateContent({ url: inputUrl, title: inputTitle });
    setShowSettings(false);
  };

  // Convert Youtube link to embed URL if needed
  const getEmbedUrl = (rawUrl) => {
    if (!rawUrl) return '';
    if (rawUrl.includes('youtube.com/watch') || rawUrl.includes('youtu.be/')) {
      let videoId = '';
      if (rawUrl.includes('youtu.be/')) {
        videoId = rawUrl.split('youtu.be/')[1]?.split('?')[0];
      } else if (rawUrl.includes('v=')) {
        videoId = rawUrl.split('v=')[1]?.split('&')[0];
      }
      if (videoId) return `https://www.youtube.com/embed/${videoId}`;
    }
    return rawUrl;
  };

  const isYoutube = url.includes('youtube.com') || url.includes('youtu.be');
  const embedUrl = getEmbedUrl(url);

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
          <Video className="w-4 h-4 text-purple-400 flex-shrink-0" />
          <span className="text-xs font-bold truncate tracking-wide text-slate-200">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0" onMouseDown={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setShowSettings(!showSettings)}
            className="p-1 rounded hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
            title="Video Settings / Change Source"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* SETTINGS MODAL / OVERLAY */}
      {showSettings ? (
        <div className="flex-1 p-3 flex flex-col justify-center gap-2 bg-slate-900/90 text-xs overflow-y-auto">
          <form onSubmit={handleSaveSettings} className="flex flex-col gap-2">
            <label className="text-slate-300 font-semibold">Video Title:</label>
            <input
              type="text"
              value={inputTitle}
              onChange={(e) => setInputTitle(e.target.value)}
              className="px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-purple-500"
              placeholder="My Video"
            />

            <label className="text-slate-300 font-semibold mt-1">Video URL (MP4, WebM, YouTube):</label>
            <div className="flex gap-1">
              <input
                type="url"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                className="flex-1 px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-purple-500"
                placeholder="https://example.com/video.mp4"
              />
            </div>

            <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="video/*"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-purple-600/30 border border-purple-500/50 hover:bg-purple-600/50 text-purple-200 text-xs transition-colors"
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
                  className="px-3 py-1.5 rounded bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : url ? (
        /* VIDEO DISPLAY */
        <div className="relative flex-1 w-full h-full bg-black flex items-center justify-center overflow-hidden">
          {isYoutube ? (
            <iframe
              title={title}
              src={embedUrl}
              className="w-full h-full border-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              ref={videoRef}
              src={url}
              controls
              loop={isLoop}
              muted={isMuted}
              className="w-full h-full object-contain"
            />
          )}
        </div>
      ) : (
        /* EMPTY STATE / PROMPT SOURCE */
        <div className="flex-1 p-4 flex flex-col items-center justify-center text-center gap-3 bg-slate-900/50">
          <div className="p-3 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400">
            <Video className="w-8 h-8" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-200">No Video Source</div>
            <div className="text-xs text-slate-400 mt-0.5">Upload a video file or enter a Video / YouTube URL</div>
          </div>

          <div className="flex items-center gap-2 mt-1" onMouseDown={(e) => e.stopPropagation()}>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="video/*"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-colors shadow-sm"
            >
              <Upload className="w-3.5 h-3.5" /> Upload Video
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
