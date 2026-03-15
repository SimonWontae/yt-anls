import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const videoId = searchParams.get("videoId");
  const quality = searchParams.get("quality") || "hq";

  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return NextResponse.json({ error: "Invalid video ID" }, { status: 400 });
  }

  const validQualities = ["hq", "mq", "sd", "maxres"];
  const q = validQualities.includes(quality) ? quality : "hq";

  const thumbnailUrl = `https://i.ytimg.com/vi/${videoId}/${q}default.jpg`;

  try {
    const response = await fetch(thumbnailUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });

    if (!response.ok) {
      throw new Error("Thumbnail fetch failed");
    }

    const buffer = await response.arrayBuffer();
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=3600",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch thumbnail" }, { status: 500 });
  }
}
