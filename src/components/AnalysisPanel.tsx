"use client";

import { useState, useEffect, useRef } from "react";
import { env, pipeline, type Pipeline } from "@xenova/transformers";

// Use local cache for models
env.allowLocalModels = false;
env.useBrowserCache = true;

type AnalysisMode = "caption" | "detection";

interface Detection {
  label: string;
  score: number;
  box: { xmin: number; ymin: number; xmax: number; ymax: number };
}

interface AnalysisPanelProps {
  capturedImage: string | null;
  videoId: string;
}

interface ModelProgress {
  status: string;
  name?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

const COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7",
  "#DDA0DD", "#98D8C8", "#F7DC6F", "#BB8FCE", "#85C1E9",
];

export default function AnalysisPanel({ capturedImage, videoId }: AnalysisPanelProps) {
  const [mode, setMode] = useState<AnalysisMode>("caption");
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [modelProgress, setModelProgress] = useState<ModelProgress | null>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [modelReady, setModelReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pipelineRef = useRef<Pipeline | null>(null);
  const currentModeRef = useRef<AnalysisMode>(mode);

  useEffect(() => {
    currentModeRef.current = mode;
  }, [mode]);

  // Reset results when image changes
  useEffect(() => {
    setCaption(null);
    setDetections([]);
    setError(null);
    if (capturedImage && canvasRef.current) {
      drawImageOnCanvas(capturedImage, []);
    }
  }, [capturedImage]);

  // videoId prop is used for context but not directly needed in this component
  void videoId;

  const drawImageOnCanvas = (imgSrc: string, boxes: Detection[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      ctx.drawImage(img, 0, 0);

      // Draw detection boxes
      boxes.forEach((det, i) => {
        const color = COLORS[i % COLORS.length];
        const { xmin, ymin, xmax, ymax } = det.box;
        const w = xmax - xmin;
        const h = ymax - ymin;

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(xmin, ymin, w, h);

        const label = `${det.label} ${(det.score * 100).toFixed(0)}%`;
        ctx.font = "bold 14px sans-serif";
        const textWidth = ctx.measureText(label).width;
        ctx.fillStyle = color;
        ctx.fillRect(xmin, ymin - 22, textWidth + 10, 22);
        ctx.fillStyle = "#000";
        ctx.fillText(label, xmin + 5, ymin - 6);
      });
    };
    img.src = imgSrc;
  };

  const loadModel = async (targetMode: AnalysisMode) => {
    setIsModelLoading(true);
    setError(null);
    setModelProgress({ status: "모델 다운로드 중..." });

    try {
      const progressCallback = (progress: ModelProgress) => {
        setModelProgress(progress);
      };

      if (targetMode === "caption") {
        pipelineRef.current = await pipeline(
          "image-to-text",
          "Xenova/vit-gpt2-image-captioning",
          { progress_callback: progressCallback }
        ) as Pipeline;
      } else {
        pipelineRef.current = await pipeline(
          "object-detection",
          "Xenova/detr-resnet-50",
          { progress_callback: progressCallback }
        ) as Pipeline;
      }

      setModelReady(true);
      setModelProgress(null);
    } catch (err) {
      setError(`모델 로드 실패: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsModelLoading(false);
    }
  };

  const analyze = async () => {
    if (!capturedImage) return;

    // Load model if not ready or mode changed
    if (!pipelineRef.current || !modelReady) {
      await loadModel(mode);
    } else if (pipelineRef.current) {
      // Check if current pipeline matches the mode
      const isCaption = mode === "caption";
      const pipelineTask = (pipelineRef.current as unknown as { task: string }).task;
      if ((isCaption && pipelineTask !== "image-to-text") || (!isCaption && pipelineTask !== "object-detection")) {
        pipelineRef.current = null;
        setModelReady(false);
        await loadModel(mode);
      }
    }

    if (!pipelineRef.current) return;

    setIsAnalyzing(true);
    setCaption(null);
    setDetections([]);
    setError(null);

    try {
      if (mode === "caption") {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await (pipelineRef.current as any)(capturedImage, {
          max_new_tokens: 64,
        });
        const text = Array.isArray(result) ? result[0]?.generated_text : result?.generated_text;
        setCaption(text || "캡션을 생성할 수 없습니다.");
        if (canvasRef.current) drawImageOnCanvas(capturedImage, []);
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await (pipelineRef.current as any)(capturedImage, { threshold: 0.7 });
        const dets: Detection[] = Array.isArray(result) ? result : [];
        setDetections(dets);
        drawImageOnCanvas(capturedImage, dets);
      }
    } catch (err) {
      setError(`분석 실패: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleModeChange = (newMode: AnalysisMode) => {
    setMode(newMode);
    setCaption(null);
    setDetections([]);
    setError(null);
    // Reset model so it reloads with correct task
    if (pipelineRef.current) {
      const pipelineTask = (pipelineRef.current as unknown as { task: string }).task;
      if ((newMode === "caption" && pipelineTask !== "image-to-text") ||
          (newMode === "detection" && pipelineTask !== "object-detection")) {
        pipelineRef.current = null;
        setModelReady(false);
      }
    }
  };

  const progressPercent = modelProgress?.progress
    ? Math.round(modelProgress.progress)
    : modelProgress?.loaded && modelProgress?.total
    ? Math.round((modelProgress.loaded / modelProgress.total) * 100)
    : null;

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Panel Header */}
      <div className="p-4 border-b border-gray-800">
        <h2 className="text-sm font-semibold text-gray-200 mb-3">AI 분석 패널</h2>

        {/* Mode Toggle */}
        <div className="flex rounded-lg bg-gray-900 p-1 gap-1">
          <button
            onClick={() => handleModeChange("caption")}
            className={`flex-1 text-xs py-2 px-3 rounded-md font-medium transition-all ${
              mode === "caption"
                ? "bg-blue-600 text-white shadow"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            📝 이미지 캡셔닝
          </button>
          <button
            onClick={() => handleModeChange("detection")}
            className={`flex-1 text-xs py-2 px-3 rounded-md font-medium transition-all ${
              mode === "detection"
                ? "bg-purple-600 text-white shadow"
                : "text-gray-400 hover:text-gray-200"
            }`}
          >
            🔍 객체 탐지
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {!capturedImage ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <div className="w-16 h-16 bg-gray-900 rounded-2xl flex items-center justify-center mb-4 border border-gray-800">
              <svg className="w-8 h-8 text-gray-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
              </svg>
            </div>
            <p className="text-sm text-gray-400 font-medium">분석할 이미지가 없습니다</p>
            <p className="text-xs text-gray-600 mt-1">왼쪽에서 스크린샷을 업로드하거나 썸네일을 선택하세요</p>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {/* Image Preview / Canvas */}
            <div className="rounded-xl overflow-hidden border border-gray-800 bg-black">
              <canvas
                ref={canvasRef}
                className="w-full h-auto"
                style={{ maxHeight: "250px", objectFit: "contain", display: "block" }}
              />
              {!canvasRef.current?.width && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={capturedImage} alt="Captured frame" className="w-full" style={{ maxHeight: "250px", objectFit: "contain" }} />
              )}
            </div>

            {/* Model Info */}
            <div className="bg-gray-900 rounded-lg p-3 border border-gray-800 text-xs text-gray-500">
              <div className="flex items-center justify-between">
                <span>모델:</span>
                <span className="text-gray-400 font-mono">
                  {mode === "caption" ? "vit-gpt2-image-captioning" : "detr-resnet-50"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span>상태:</span>
                <span className={`${modelReady && currentModeRef.current === mode ? "text-green-400" : "text-gray-500"}`}>
                  {isModelLoading ? "로딩 중..." : modelReady ? "✓ 준비됨" : "대기 중"}
                </span>
              </div>
            </div>

            {/* Loading Progress */}
            {isModelLoading && modelProgress && (
              <div className="bg-gray-900 rounded-lg p-4 border border-gray-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">
                    {modelProgress.file
                      ? `다운로드: ${modelProgress.file.split("/").pop()}`
                      : "모델 초기화 중..."}
                  </span>
                  {progressPercent !== null && (
                    <span className="text-blue-400 font-mono">{progressPercent}%</span>
                  )}
                </div>
                {progressPercent !== null && (
                  <div className="w-full bg-gray-800 rounded-full h-1.5">
                    <div
                      className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                )}
                <p className="text-xs text-gray-600">최초 실행 시 모델을 다운로드합니다. 이후 캐시에서 로드됩니다.</p>
              </div>
            )}

            {/* Analyze Button */}
            <button
              onClick={analyze}
              disabled={isModelLoading || isAnalyzing}
              className={`w-full py-3 rounded-xl text-sm font-semibold transition-all ${
                mode === "caption"
                  ? "bg-blue-600 hover:bg-blue-700 disabled:bg-blue-900/50"
                  : "bg-purple-600 hover:bg-purple-700 disabled:bg-purple-900/50"
              } text-white disabled:text-gray-400 disabled:cursor-not-allowed`}
            >
              {isAnalyzing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  분석 중...
                </span>
              ) : isModelLoading ? (
                "모델 로딩 중..."
              ) : mode === "caption" ? (
                "📝 이미지 캡셔닝 실행"
              ) : (
                "🔍 객체 탐지 실행"
              )}
            </button>

            {/* Error */}
            {error && (
              <div className="bg-red-900/20 border border-red-800 rounded-lg p-3 text-xs text-red-400">
                {error}
              </div>
            )}

            {/* Caption Result */}
            {caption && (
              <div className="bg-blue-900/20 border border-blue-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs text-blue-400 font-medium">
                  <span>📝</span>
                  <span>이미지 캡셔닝 결과</span>
                </div>
                <p className="text-sm text-gray-200 leading-relaxed italic">&ldquo;{caption}&rdquo;</p>
              </div>
            )}

            {/* Detection Results */}
            {detections.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-purple-400 font-medium">
                  <span>🔍</span>
                  <span>감지된 객체 ({detections.length}개)</span>
                </div>
                <div className="space-y-1.5">
                  {detections.map((det, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between bg-gray-900 rounded-lg px-3 py-2 border border-gray-800"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: COLORS[i % COLORS.length] }}
                        />
                        <span className="text-sm text-gray-200 capitalize">{det.label}</span>
                      </div>
                      <span className="text-xs font-mono text-gray-400">
                        {(det.score * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detections.length === 0 && !caption && !isAnalyzing && !isModelLoading && !error && (
              <p className="text-xs text-gray-600 text-center">위 버튼을 눌러 분석을 시작하세요</p>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-800 px-4 py-2">
        <p className="text-xs text-gray-600 text-center">
          모든 AI 처리는 브라우저에서 실행 · 데이터 외부 전송 없음
        </p>
      </div>
    </div>
  );
}
