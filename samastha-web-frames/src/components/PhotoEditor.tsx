'use client'
import React, { useRef, useState } from 'react';
import { Upload, Share2 } from 'lucide-react';

const FRAME_SRC = 'frames/frame1.png' // adjust if your path differs

export default function PhotoEditor() {
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [userName, setUserName] = useState<string>('');
  const fileInput = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const finalCanvasRef = useRef<HTMLCanvasElement>(null);
  const frameImageRef = useRef<HTMLImageElement>(null);
  
  // Crop area state (square for polaroid)
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 150, height: 150 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [finalImage, setFinalImage] = useState<string | null>(null);

  // WhatsApp Share handler - shares the composed image
  const handleShare = async () => {
    if (!finalImage) {
      alert('Please upload and crop your photo first!');
      return;
    }
    
    try {
      // Convert base64 to blob
      const response = await fetch(finalImage);
      const blob = await response.blob();
      const file = new File([blob], 'samastha-centenary.png', { type: 'image/png' });
      
      // Check if Web Share API is available
      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Samastha Centenary',
          text: 'Check out my Samastha Centenary frame!'
        });
      } else {
        // Fallback: Download the image
        const link = document.createElement('a');
        link.href = finalImage;
        link.download = 'samastha-centenary.png';
        link.click();
        alert('Image downloaded! You can now share it on WhatsApp from your gallery.');
      }
    } catch (error) {
      console.error('Error sharing:', error);
      // Fallback: Download the image
      const link = document.createElement('a');
      link.href = finalImage;
      link.download = 'samastha-centenary.png';
      link.click();
      alert('Image downloaded! You can now share it on WhatsApp from your gallery.');
    }
  };

  // When user picks a photo
  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploaded(URL.createObjectURL(file));
      setShowCropper(true);
      setCroppedImage(null);
    }
  };

  // Handle crop area drag
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - crop.x, y: e.clientY - crop.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !imageRef.current) return;
    const rect = imageRef.current.getBoundingClientRect();
    const newX = Math.max(0, Math.min(e.clientX - dragStart.x, rect.width - crop.width));
    const newY = Math.max(0, Math.min(e.clientY - dragStart.y, rect.height - crop.height));
    setCrop({ ...crop, x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Crop and save - also generates final composed image
  const handleCropConfirm = () => {
    if (!uploaded || !canvasRef.current || !imageRef.current || !frameImageRef.current || !finalCanvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = imageRef.current;
    
    const scaleX = img.naturalWidth / img.width;
    const scaleY = img.naturalHeight / img.height;
    
    canvas.width = 97;
    canvas.height = 97;
    
    ctx?.drawImage(
      img,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      97,
      97
    );
    
    const croppedDataUrl = canvas.toDataURL();
    setCroppedImage(croppedDataUrl);
    
    // Generate final composite image
    generateFinalImage(croppedDataUrl);
    
    setShowCropper(false);
  };
  
  // Generate the final composed image (frame + user photo)
  const generateFinalImage = (croppedPhoto: string) => {
    if (!finalCanvasRef.current || !frameImageRef.current) return;
    
    const canvas = finalCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const frameImg = frameImageRef.current;
    
    // Wait for frame image to load if not already loaded
    const composeImage = () => {
      // Set canvas size to match frame image natural dimensions
      canvas.width = frameImg.naturalWidth || frameImg.width;
      canvas.height = frameImg.naturalHeight || frameImg.height;
      
      // First, draw the frame image as background
      ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
      
      // Then draw user's cropped photo on top
      const userImg = new Image();
      userImg.onload = () => {
        // Calculate scale ratio between displayed size and natural size
        const displayWidth = frameImg.width || frameImg.naturalWidth;
        const scaleRatio = canvas.width / displayWidth;
        
        // Calculate final position and size
        const finalPhotoX = photoLeft * scaleRatio;
        const finalPhotoY = photoTop * scaleRatio;
        const finalPhotoW = photoWidth * scaleRatio;
        const finalPhotoH = photoHeight * scaleRatio;
        
        // Draw user photo
        ctx.drawImage(userImg, finalPhotoX, finalPhotoY, finalPhotoW, finalPhotoH);
        
        // Draw user's name if provided
        if (userName.trim()) {
          const nameFontSize = 14 * scaleRatio; // Scale font size
          ctx.font = `${nameFontSize}px Arial, sans-serif`;
          ctx.fillStyle = '#000000';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          
          const finalNameX = nameLeft * scaleRatio;
          const finalNameY = nameTop * scaleRatio;
          
          ctx.fillText(userName.trim(), finalNameX, finalNameY);
        }
        
        // Save final composed image
        setFinalImage(canvas.toDataURL('image/png', 1.0));
      };
      userImg.src = croppedPhoto;
    };
    
    if (frameImg.complete && frameImg.naturalWidth > 0) {
      composeImage();
    } else {
      frameImg.onload = composeImage;
    }
  };

  // Positioning for the polaroid frame (adjusted for actual frame)
  // These values are relative to the displayed image size
  const photoWidth = 97;   // Width of polaroid inner area
  const photoHeight = 97;  // Height of polaroid inner area  
  const photoTop = 281;    // px from top
  const photoLeft = 15;    // px from left
  
  // Name text positioning (below the photo in polaroid)
  const nameTop = 379;     // px from top (below photo)
  const nameLeft = 63;     // px from left (centered in polaroid)

  return (
    <div className="w-full min-h-screen flex flex-col items-center bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 px-2 pt-8">
      <h1 className="text-4xl font-bold mb-6 text-center bg-gradient-to-r from-amber-600 via-orange-500 to-amber-700 bg-clip-text drop-shadow-lg" style={{ fontFamily: 'Georgia, serif' }}>
        Samastha Centenary
      </h1>
      
      {/* Cropper Modal */}
      {showCropper && uploaded && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex flex-col items-center justify-center p-4">
          <div className="bg-white rounded-lg p-4 max-w-md w-full">
            <h2 className="text-lg font-semibold mb-3 text-center">Crop Your Photo</h2>
            <div 
              className="relative inline-block mx-auto"
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              <img
                ref={imageRef}
                src={uploaded}
                alt="To crop"
                className="max-w-full h-auto"
                style={{ maxHeight: '60vh' }}
              />
              <div
                className="absolute border-4 border-orange-500 cursor-move bg-white bg-opacity-20"
                style={{
                  left: `${crop.x}px`,
                  top: `${crop.y}px`,
                  width: `${crop.width}px`,
                  height: `${crop.height}px`,
                }}
                onMouseDown={handleMouseDown}
              >
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {[...Array(9)].map((_, i) => (
                    <div key={i} className="border border-orange-300 border-opacity-50" />
                  ))}
                </div>
              </div>
            </div>
            <p className="text-sm text-gray-600 mt-3 text-center">Drag the box to adjust</p>
            <button
              onClick={handleCropConfirm}
              className="w-full mt-4 py-3 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all"
            >
              ✓ Confirm Crop
            </button>
            <button
              onClick={() => setShowCropper(false)}
              className="w-full mt-2 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      
      <div className="relative w-full max-w-md mx-auto mb-6 shadow-2xl rounded-lg">
        {/* User's cropped photo */}
        {croppedImage && (
          <>
            <img
              src={croppedImage}
              alt="User"
              className="absolute object-cover"
              style={{
                width: `${photoWidth}px`,
                height: `${photoHeight}px`,
                top: `${photoTop}px`,
                left: `${photoLeft}px`,
                zIndex: 2,
              }}
            />
            {/* Display user's name below photo */}
            {userName && (
              <div
                className="absolute text-black text-xs font-sans text-center"
                style={{
                  top: `${nameTop}px`,
                  left: `${nameLeft}px`,
                  transform: 'translateX(-50%)',
                  zIndex: 2,
                  width: '90px',
                }}
              >
                {userName}
              </div>
            )}
          </>
        )}
        {/* The main frame image */}
        <img
          ref={frameImageRef}
          src={FRAME_SRC}
          alt="Frame"
          className="w-full h-auto object-contain z-10"
          crossOrigin="anonymous"
        />
      </div>
      
      {/* Name Input Field (shows after photo is cropped) */}
      {croppedImage && (
        <div className="w-4/5 max-w-xs mb-3">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Enter Your Name
          </label>
          <input
            type="text"
            value={userName}
            onChange={(e) => {
              setUserName(e.target.value);
              // Regenerate image with new name
              if (croppedImage) {
                setTimeout(() => generateFinalImage(croppedImage), 100);
              }
            }}
            placeholder="Your name here"
            maxLength={20}
            className="w-full px-4 py-2 border-2 border-orange-300 rounded-lg focus:outline-none focus:border-orange-500 text-center"
          />
        </div>
      )}
      
      {/* Download button (appears after photo is added) */}
      {finalImage && (
        <a
          href={finalImage}
          download="samastha-centenary.png"
          className="w-4/5 max-w-xs py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg mb-3 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all font-semibold flex items-center justify-center gap-2"
        >
          <Upload size={20} />
          Download Image
        </a>
      )}
      
      {/* Upload button */}
      <button
        onClick={() => fileInput.current?.click()}
        className="w-4/5 max-w-xs py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg mt-2 mb-3 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all font-semibold flex items-center justify-center gap-2"
      >
        <Upload size={20} />
        Upload Your Photo
      </button>
      <input
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleUpload}
        ref={fileInput}
        className="hidden"
      />
      
      {/* Share button */}
      <button
        onClick={handleShare}
        className="w-4/5 max-w-xs py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 transition-all font-semibold flex items-center justify-center gap-2"
      >
        <Share2 size={20} />
        Share on WhatsApp
      </button>
      
      <canvas ref={canvasRef} className="hidden" />
      <canvas ref={finalCanvasRef} className="hidden" />
    </div>
  );
}