import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Eye, EyeOff, Maximize2, Minimize2, RotateCcw, Download, Share2 } from 'lucide-react';
import RenderResume from './RenderResume';
import { useTheme } from '../context/themeContext';
import { downloadPDF, generateThumbnail } from '../utils/pdfExport';
import { showSuccessToast, showErrorToast, showProgressToast } from './NotificationSystem';
import EnhancedButton from './EnhancedButton';

const LivePreview = ({ 
  resumeData, 
  templateId, 
  className = '',
  showControls = true,
  autoUpdate = true,
  optimizedForEdit = false,
  onThumbnailGenerated
}) => {
  const { currentTheme, getTheme, isLivePreview, toggleLivePreview } = useTheme();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scale, setScale] = useState(1);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [completionPercentage, setCompletionPercentage] = useState(0);
  
  const previewRef = useRef(null);
  const containerRef = useRef(null);
  const resizeObserverRef = useRef(null);

  // Calculate dynamic completion percentage based on filled data
  const calculateCompletionPercentage = useCallback(() => {
    if (!resumeData) return 0;

    const fields = [
      { key: 'profileInfo.fullName', weight: 15 },
      { key: 'profileInfo.email', weight: 10 },
      { key: 'profileInfo.phone', weight: 10 },
      { key: 'profileInfo.summary', weight: 20 },
      { key: 'workExperience', weight: 25, isArray: true },
      { key: 'education', weight: 10, isArray: true },
      { key: 'skills', weight: 10, isArray: true }
    ];

    let totalScore = 0;
    let maxScore = fields.reduce((sum, field) => sum + field.weight, 0);

    fields.forEach(field => {
      const value = field.key.split('.').reduce((obj, key) => obj?.[key], resumeData);
      
      if (field.isArray) {
        if (Array.isArray(value) && value.length > 0) {
          // Check if array has meaningful content
          const hasContent = value.some(item => 
            typeof item === 'object' ? 
            Object.values(item).some(v => v && String(v).trim().length > 0) : 
            item && String(item).trim().length > 0
          );
          if (hasContent) totalScore += field.weight;
        }
      } else {
        if (value && String(value).trim().length > 0) {
          totalScore += field.weight;
        }
      }
    });

    return Math.round((totalScore / maxScore) * 100);
  }, [resumeData]);

  // Perfect auto-resize preview to fit container
  const updateScale = useCallback(() => {
    if (!previewRef.current || !containerRef.current) return;

    const container = containerRef.current;
    const preview = previewRef.current;
    
    // Optimized padding and control space calculations for maximum space usage
    const padding = optimizedForEdit ? 8 : 16;
    const controlsHeight = showControls ? (optimizedForEdit ? 35 : 45) : 10;
    
    const containerWidth = container.clientWidth - padding;
    const containerHeight = container.clientHeight - controlsHeight;
    
    // Use dynamic rendered dimensions for responsive scaling
    const previewWidth = 794; // A4 width in pixels
    let previewHeight = preview.scrollHeight || preview.offsetHeight || 1123;
    
    // For very long content, limit the effective height for scaling
    const maxEffectiveHeight = containerHeight * 2; // Allow content to be 2x container height
    previewHeight = Math.min(previewHeight, maxEffectiveHeight);

    const scaleX = containerWidth / previewWidth;
    const scaleY = containerHeight / previewHeight;
    
    // Enhanced scaling logic with content-aware adjustments
    const maxScale = optimizedForEdit ? 0.9 : 1.1;
    const minScale = 0.2;
    
    // Calculate optimal scale prioritizing content visibility
    let newScale = Math.min(scaleX, scaleY);
    
    // Content-aware scaling adjustments
    const contentRatio = previewHeight / 1123; // Compare to standard A4 height
    if (contentRatio > 1.5) {
      // Long content - prioritize width fitting
      newScale = Math.min(scaleX * 0.95, maxScale);
    } else if (contentRatio < 0.8) {
      // Short content - can scale larger
      newScale = Math.min(Math.max(scaleX, scaleY) * 1.1, maxScale);
    } else {
      // Standard content - balanced scaling
      const aspectRatio = containerWidth / containerHeight;
      const previewAspectRatio = previewWidth / previewHeight;
      
      if (aspectRatio > previewAspectRatio) {
        newScale = Math.min(scaleY * 0.95, maxScale);
      } else {
        newScale = Math.min(scaleX * 0.95, maxScale);
      }
    }
    
    // Apply constraints
    newScale = Math.max(Math.min(newScale, maxScale), minScale);

    setScale(newScale);
  }, [optimizedForEdit, showControls]);

  // Set up resize observer with debouncing
  useEffect(() => {
    if (!containerRef.current) return;

    let timeoutId;
    resizeObserverRef.current = new ResizeObserver(() => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        requestAnimationFrame(updateScale);
      }, 100);
    });

    resizeObserverRef.current.observe(containerRef.current);

    return () => {
      clearTimeout(timeoutId);
      if (resizeObserverRef.current) {
        resizeObserverRef.current.disconnect();
      }
    };
  }, [updateScale]);

  // Update preview when data changes with immediate scaling and completion tracking
  useEffect(() => {
    if (autoUpdate) {
      setLastUpdate(Date.now());
      
      // Calculate completion percentage
      const newCompletion = calculateCompletionPercentage();
      setCompletionPercentage(newCompletion);
      
      // Immediate update for responsive feedback, then fine-tune
      updateScale();
      requestAnimationFrame(() => {
        setTimeout(updateScale, 100); // Allow render to complete and fine-tune
      });
    }
  }, [resumeData, templateId, currentTheme, autoUpdate, updateScale, calculateCompletionPercentage]);

  // Initial scale calculation on mount
  useEffect(() => {
    const initialScale = () => {
      requestAnimationFrame(() => {
        setTimeout(updateScale, 200); // Allow initial render
      });
    };
    
    initialScale();
  }, [updateScale]);

  // Generate thumbnail when requested
  useEffect(() => {
    if (onThumbnailGenerated && previewRef.current) {
      const generateThumb = async () => {
        try {
          const thumbnail = await generateThumbnail(previewRef, {
            width: 300,
            height: 400
          });
          onThumbnailGenerated(thumbnail);
        } catch (error) {
          if (process.env.NODE_ENV === 'development') {
            console.error('Failed to generate thumbnail:', error);
          }
        }
      };

      const timeoutId = setTimeout(generateThumb, 1000);
      return () => clearTimeout(timeoutId);
    }
  }, [lastUpdate, onThumbnailGenerated]);

  const handleDownloadPDF = async () => {
    if (!previewRef.current) return;

    setIsGeneratingPDF(true);
    
    try {
      const theme = getTheme(currentTheme);
      const filename = `${resumeData?.profileInfo?.fullName || 'resume'}_${Date.now()}.pdf`;
      
      await showProgressToast(
        'Generating PDF...',
        downloadPDF(previewRef, { 
          filename,
          theme,
          html2canvas: { scale: 3 }
        }),
        {
          successMessage: 'PDF downloaded successfully!',
          errorMessage: 'Failed to download PDF. Please try again.'
        }
      );
    } catch (error) {
      showErrorToast('Failed to generate PDF. Please try again.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${resumeData?.profileInfo?.fullName || 'My'} Resume`,
          text: 'Check out my resume!',
          url: window.location.href
        });
      } catch (error) {
        // User cancelled or share failed
        copyToClipboard();
      }
    } else {
      copyToClipboard();
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      showSuccessToast('Link copied to clipboard!');
    }).catch(() => {
      showErrorToast('Failed to copy link');
    });
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const resetZoom = () => {
    updateScale();
  };

  const theme = getTheme(currentTheme);

  return (
    <div 
      ref={containerRef}
      className={`
        relative bg-white rounded-2xl border border-gray-200 overflow-hidden
        ${isFullscreen ? 'fixed inset-4 z-50 shadow-2xl' : 'h-full'}
        ${className}
      `}
    >
      {/* Preview Controls */}
      {showControls && (
        <div className={`absolute ${optimizedForEdit ? 'top-1 right-1' : 'top-2 right-2'} z-20 flex items-center gap-1`}>
          <div className={`flex items-center gap-1 bg-white/95 backdrop-blur-sm rounded-lg p-1.5 shadow-lg border border-gray-200 ${optimizedForEdit ? 'scale-85' : 'scale-90'}`}>
            {/* Live Preview Toggle */}
            <button
              onClick={toggleLivePreview}
              className={`
                flex items-center gap-1.5 px-2 py-1.5 rounded-md font-medium transition-all text-xs
                ${isLivePreview 
                  ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }
              `}
              title={isLivePreview ? 'Disable live preview' : 'Enable live preview'}
            >
              {isLivePreview ? <Eye size={14} /> : <EyeOff size={14} />}
              <span className="hidden md:inline">
                {isLivePreview ? 'Live' : 'Static'}
              </span>
            </button>

            {/* Reset Zoom */}
            <button
              onClick={resetZoom}
              className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
              title="Reset zoom"
            >
              <RotateCcw size={14} className="text-gray-600" />
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 size={14} className="text-gray-600" />
              ) : (
                <Maximize2 size={14} className="text-gray-600" />
              )}
            </button>

            {/* Download PDF */}
            <EnhancedButton
              size="sm"
              variant="success"
              onClick={handleDownloadPDF}
              isLoading={isGeneratingPDF}
              icon={Download}
              className="text-xs px-2 py-1.5"
            >
              <span className="hidden lg:inline">PDF</span>
            </EnhancedButton>

            {/* Share */}
            <button
              onClick={handleShare}
              className="p-1.5 rounded-md hover:bg-gray-100 transition-colors"
              title="Share resume"
            >
              <Share2 size={14} className="text-gray-600" />
            </button>
          </div>
        </div>
      )}

      {/* Preview Status */}
      <div className={`absolute ${optimizedForEdit ? 'top-1 left-1' : 'top-2 left-2'} z-20`}>
        <div className={`flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-lg px-2.5 py-1.5 shadow-lg border border-gray-200 ${optimizedForEdit ? 'scale-85' : 'scale-90'}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${isLivePreview ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
          <span className={`${optimizedForEdit ? 'text-xs' : 'text-sm'} font-medium text-gray-700`}>
            {isLivePreview ? 'Live' : 'Static'}
          </span>
          <span className="text-xs text-gray-500 font-mono">
            {Math.round(scale * 100)}%
          </span>
        </div>
      </div>

      {/* Completion Progress */}
      {!isFullscreen && (
        <div className={`absolute ${optimizedForEdit ? 'bottom-1 left-1' : 'bottom-2 left-2'} z-20`}>
          <div className={`flex items-center gap-2 bg-gradient-to-r from-blue-500/10 to-emerald-500/10 backdrop-blur-sm rounded-lg px-2.5 py-1.5 shadow-lg border border-blue-200/50 ${optimizedForEdit ? 'scale-85' : 'scale-90'}`}>
            <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            <span className={`${optimizedForEdit ? 'text-xs' : 'text-sm'} font-medium text-blue-700`}>
              {completionPercentage}% Complete
            </span>
          </div>
        </div>
      )}

      {/* Preview Content */}
      <div className={`
        w-full h-full flex items-start justify-center 
        ${optimizedForEdit ? 'p-0.5 pt-10 pb-8' : 'p-1 pt-12 pb-4'}
        ${optimizedForEdit ? 'overflow-auto' : 'overflow-auto'}
      `}>
        <div 
          className={`
            transition-all duration-300 ease-out rounded-xl overflow-visible
            ${optimizedForEdit ? 'shadow-lg border border-gray-200' : 'shadow-2xl border border-gray-300'}
            ${isFullscreen ? 'max-w-none max-h-none' : 'w-full h-auto'}
          `}
          style={{ 
            transform: `scale(${scale})`,
            transformOrigin: optimizedForEdit ? 'top center' : 'top center',
            width: '794px',
            height: 'auto',
            minHeight: 'fit-content'
          }}
        >
          <div 
            ref={previewRef} 
            className="bg-white w-full relative"
            data-pdf-target="true"
            style={{
              width: '794px',
              minHeight: 'auto',
              height: 'auto',
              maxWidth: '794px',
              overflow: 'visible'
            }}
          >
            <RenderResume
              templateId={templateId}
              resumeData={resumeData}
              containerWidth={794}
              colorTheme={currentTheme}
            />
          </div>
        </div>
      </div>

      {/* Loading Overlay */}
      {isGeneratingPDF && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-20">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-700 font-medium">Generating PDF...</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default LivePreview;
