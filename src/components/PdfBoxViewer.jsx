import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';

// Set up pdf.js worker URL for Vite / Electron
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

export default function PdfBoxViewer({ url, currentPage = 1, width, height, onTotalPagesKnown }) {
  const canvasRef = useRef(null);
  const pdfDocRef = useRef(null);
  const renderTaskRef = useRef(null);
  const onTotalPagesKnownRef = useRef(onTotalPagesKnown);
  const [isDocLoaded, setIsDocLoaded] = useState(false);
  const [error, setError] = useState(false);

  // Keep callback ref updated without triggering effect re-runs
  useEffect(() => {
    onTotalPagesKnownRef.current = onTotalPagesKnown;
  }, [onTotalPagesKnown]);

  // Load PDF Document ONCE per url
  useEffect(() => {
    let isCancelled = false;
    if (!url) return;

    setIsDocLoaded(false);
    setError(false);

    const loadingTask = pdfjsLib.getDocument(url);
    loadingTask.promise
      .then((pdfDoc) => {
        if (isCancelled) return;
        pdfDocRef.current = pdfDoc;
        if (onTotalPagesKnownRef.current) {
          onTotalPagesKnownRef.current(pdfDoc.numPages);
        }
        setIsDocLoaded(true);
      })
      .catch((err) => {
        console.error('Error loading PDF:', err);
        if (!isCancelled) {
          setError(true);
          setIsDocLoaded(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [url]);

  // Render Single Page when currentPage, width, height, or document load status changes
  useEffect(() => {
    if (!isDocLoaded || !pdfDocRef.current || !canvasRef.current) return;

    const pageNumber = Math.max(1, Math.min(currentPage, pdfDocRef.current.numPages || 1));

    pdfDocRef.current.getPage(pageNumber).then((page) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const context = canvas.getContext('2d');
      if (!context) return;

      // Cancel previous render task if still running
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch(e) {}
      }

      // Calculate scale to fit container width & height cleanly (magnified single page view)
      const baseViewport = page.getViewport({ scale: 1.0 });
      const targetWidth = (width && width > 40) ? (width - 16) : 480;
      const targetHeight = (height && height > 60) ? (height - 48) : 580;

      const scaleX = targetWidth / baseViewport.width;
      const scaleY = targetHeight / baseViewport.height;
      const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
      const fitScale = Math.min(scaleX, scaleY) * dpr;

      const viewport = page.getViewport({ scale: fitScale > 0.1 ? fitScale : 1.0 });

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const renderContext = {
        canvasContext: context,
        viewport: viewport
      };

      const renderTask = page.render(renderContext);
      renderTaskRef.current = renderTask;

      renderTask.promise.then(
        () => {
          renderTaskRef.current = null;
        },
        (err) => {
          if (err && err.name !== 'RenderingCancelledException') {
            console.error('Page render error:', err);
          }
        }
      );
    }).catch(err => {
      console.error('Error fetching page:', err);
    });
  }, [currentPage, width, height, isDocLoaded]);

  if (error) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-slate-900 text-slate-400 text-xs text-center">
        <span>Unable to display PDF document</span>
      </div>
    );
  }

  return (
    <div className="pdfbox-canvas-container">
      {!isDocLoaded && (
        <div className="pdfbox-canvas-loading">
          <div className="pdfbox-spinner" />
          <span>Loading page...</span>
        </div>
      )}
      <canvas
        ref={canvasRef}
        className="pdfbox-canvas-element"
      />
    </div>
  );
}
