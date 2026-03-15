"use client";

import { useState, useCallback } from "react";
import YouTubeSection from "@/components/YouTubeSection";
import AnalysisPanel from "@/components/AnalysisPanel";

export default function Home() {
  const [videoId, setVideoId] = useState<string>("");
  const [inputUrl, setInputUrl] = useState<string>("");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const extractVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractVideoId(inputUrl.trim());
    if (id) {
      setVideoId(id);
      setCapturedImage(null);
    } else {
      alert("올바른 YouTube URL 또는 영상 ID를 입력해주세요.");
    }
  };

  const handleCapture = useCallback((imageDataUrl: string) => {
    setCapturedImage(imageDataUrl);
  }, []);

  return (
    <main className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-3">
        <div className="w-8 h-8 bg-red-600 rounded flex items-center justify-center">
          <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z"/>
          </svg>
        </div>
        <h1 className="text-xl font-bold tracking-tight">YT-ANLS</h1>
        <span className="text-xs text-gray-500 ml-1">On-Device AI Video Analyzer</span>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs bg-green-900/50 text-green-400 border border-green-800 px-2 py-0.5 rounded-full">
            🔒 100% Private
          </span>
          <span className="text-xs bg-blue-900/50 text-blue-400 border border-blue-800 px-2 py-0.5 rounded-full">
            On-Device AI
          </span>
        </div>
      </header>

      {/* URL Input */}
      <div className="border-b border-gray-800 px-6 py-4">
        <form onSubmit={handleSubmit} className="flex gap-3 max-w-3xl mx-auto">
          <div className="flex-1 relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="YouTube URL 또는 영상 ID 입력 (예: https://youtu.be/dQw4w9WgXcQ)"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
          >
            영상 불러오기
          </button>
        </form>
      </div>

      {/* Main Content */}
      {videoId ? (
        <div className="flex flex-1 overflow-hidden" style={{ height: "calc(100vh - 137px)" }}>
          <div className="flex-1 flex flex-col min-w-0">
            <YouTubeSection
              videoId={videoId}
              onCapture={handleCapture}
            />
          </div>
          <div className="w-[420px] border-l border-gray-800 flex-shrink-0">
            <AnalysisPanel capturedImage={capturedImage} videoId={videoId} />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <div className="w-20 h-20 bg-gray-900 rounded-2xl flex items-center justify-center mb-6">
            <svg className="w-10 h-10 text-gray-600" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-200 mb-3">YouTube 영상을 분석해보세요</h2>
          <p className="text-gray-500 max-w-md leading-relaxed">
            위에 YouTube URL을 입력하면 영상을 재생하고,<br/>
            원하는 장면을 캡처해 온디바이스 AI로 분석할 수 있습니다.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-4 text-sm max-w-lg">
            {[
              { icon: "🎬", title: "영상 재생", desc: "YouTube 영상을 바로 재생" },
              { icon: "📸", title: "프레임 캡처", desc: "원하는 장면을 이미지로 캡처" },
              { icon: "🤖", title: "AI 분석", desc: "온디바이스 AI로 즉시 분석" },
            ].map((item) => (
              <div key={item.title} className="bg-gray-900 rounded-xl p-4 text-left border border-gray-800">
                <span className="text-2xl">{item.icon}</span>
                <p className="font-medium text-gray-200 mt-2">{item.title}</p>
                <p className="text-gray-500 text-xs mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
