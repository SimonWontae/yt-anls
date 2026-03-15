"use client";

import { useRef, useState } from "react";

interface YouTubeSectionProps {
  videoId: string;
  onCapture: (imageDataUrl: string) => void;
}

export default function YouTubeSection({ videoId, onCapture }: YouTubeSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [thumbnailMode, setThumbnailMode] = useState<"hq" | "mq" | "sd">("hq");

  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/${thumbnailMode}default.jpg`;

  const handleUseThumbnail = async () => {
    try {
      const response = await fetch(`/api/thumbnail?videoId=${videoId}&quality=${thumbnailMode}`);
      if (!response.ok) throw new Error("Failed to fetch thumbnail");
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onloadend = () => {
        onCapture(reader.result as string);
      };
      reader.readAsDataURL(blob);
    } catch {
      // Fallback: create canvas from image
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0);
        try {
          onCapture(canvas.toDataURL("image/jpeg"));
        } catch {
          onCapture(thumbnailUrl);
        }
      };
      img.onerror = () => {
        // Pass URL directly as fallback
        onCapture(thumbnailUrl);
      };
      img.src = thumbnailUrl;
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (ev.target?.result) {
        onCapture(ev.target.result as string);
      }
    };
    reader.readAsDataURL(file);
    // Reset input so same file can be re-selected
    e.target.value = "";
  };

  return (
    <div className="flex flex-col h-full bg-black">
      {/* YouTube Iframe */}
      <div className="relative w-full" style={{ paddingBottom: "56.25%" }}>
        <iframe
          className="absolute inset-0 w-full h-full"
          src={`https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0&modestbranding=1`}
          title="YouTube video player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>

      {/* Capture Controls */}
      <div className="flex-1 bg-gray-950 p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <svg className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
          </svg>
          <span>브라우저 보안 정책으로 인해 YouTube iframe에서 직접 프레임 캡처가 제한됩니다.</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {/* Upload Screenshot */}
          <div
            className="bg-gray-900 border border-gray-700 hover:border-blue-600 rounded-xl p-4 cursor-pointer transition-all group"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 bg-blue-900/50 rounded-lg flex items-center justify-center group-hover:bg-blue-800/50 transition-colors">
                <svg className="w-4 h-4 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-white">스크린샷 업로드</p>
                <p className="text-xs text-gray-500">이미지 파일 선택</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">영상에서 캡처한 스크린샷을 업로드하여 AI로 분석합니다.</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
          </div>

          {/* Use Thumbnail */}
          <div
            className="bg-gray-900 border border-gray-700 hover:border-red-600 rounded-xl p-4 cursor-pointer transition-all group"
            onClick={handleUseThumbnail}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 bg-red-900/50 rounded-lg flex items-center justify-center group-hover:bg-red-800/50 transition-colors">
                <svg className="w-4 h-4 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <path d="m21 15-5-5L5 21"/>
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-white">썸네일 분석</p>
                <p className="text-xs text-gray-500">YouTube 썸네일 사용</p>
              </div>
            </div>
            <p className="text-xs text-gray-600">YouTube에서 제공하는 영상 썸네일을 즉시 분석합니다.</p>
          </div>
        </div>

        {/* Thumbnail quality selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">썸네일 품질:</span>
          {(["hq", "mq", "sd"] as const).map((q) => (
            <button
              key={q}
              onClick={() => setThumbnailMode(q)}
              className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                thumbnailMode === q
                  ? "bg-red-900/50 border-red-700 text-red-300"
                  : "border-gray-700 text-gray-500 hover:border-gray-500"
              }`}
            >
              {q.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Thumbnail preview */}
        <div className="rounded-lg overflow-hidden border border-gray-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnailUrl}
            alt="Video thumbnail"
            className="w-full object-cover"
            style={{ maxHeight: "120px", objectFit: "cover" }}
          />
        </div>

        <div className="bg-gray-900 rounded-lg p-3 border border-gray-800">
          <p className="text-xs text-gray-400 font-medium mb-1.5">💡 직접 캡처하는 방법</p>
          <ol className="text-xs text-gray-500 space-y-1 list-decimal list-inside">
            <li>영상을 원하는 장면에서 일시 정지</li>
            <li>
              <kbd className="bg-gray-800 px-1 py-0.5 rounded text-gray-400">Cmd+Shift+4</kbd> (Mac) 또는{" "}
              <kbd className="bg-gray-800 px-1 py-0.5 rounded text-gray-400">Win+Shift+S</kbd> (Windows)로 스크린샷
            </li>
            <li>위의 &ldquo;스크린샷 업로드&rdquo; 버튼으로 이미지 업로드</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
