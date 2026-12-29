"use client";

import { useState } from "react";

type Props = {
  images: string[];
  alt: string;
  videoId?: string | null;
};

export default function ProductImageGallery({ images, alt, videoId }: Props) {
  const valid = images.filter(Boolean);
  const [selected, setSelected] = useState(0);
  const [showVideo, setShowVideo] = useState(false);

  const thumbClass = (active: boolean) =>
    `relative w-20 h-20 rounded-xl overflow-hidden bg-gray-2 border-2 transition-colors ${
      active ? "border-blue" : "border-transparent hover:border-gray-4"
    }`;

  return (
    <div className="flex flex-col gap-3">
      {/* Foto o video principal */}
      {showVideo && videoId ? (
        <div className="flex items-center overflow-hidden bg-dark rounded-2xl min-h-[400px]">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            title={`Video de ${alt}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="w-full aspect-video"
          />
        </div>
      ) : valid.length > 0 ? (
        <div className="bg-gray-2 rounded-2xl flex items-center justify-center min-h-[400px] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={valid[selected]} alt={alt} className="w-full h-full object-contain p-6" />
        </div>
      ) : (
        <div className="bg-gray-2 rounded-2xl flex flex-col items-center justify-center min-h-[400px]">
          <svg className="text-gray-4 mb-3" width="80" height="80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.8} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-gray-5 text-base font-medium">Sin imagen</span>
        </div>
      )}

      {/* Miniaturas: si hay más de una foto, o si hay video */}
      {(valid.length > 1 || videoId) && (
        <div className="flex flex-wrap gap-2">
          {valid.map((img, i) => (
            <button
              key={img}
              type="button"
              onClick={() => { setSelected(i); setShowVideo(false); }}
              aria-label={`Ver foto ${i + 1}`}
              aria-pressed={!showVideo && selected === i}
              className={thumbClass(!showVideo && selected === i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" className="w-full h-full object-contain p-1" />
            </button>
          ))}

          {videoId && (
            <button
              type="button"
              onClick={() => setShowVideo(true)}
              aria-pressed={showVideo}
              className={thumbClass(showVideo)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`} alt="" className="absolute inset-0 object-cover w-full h-full" />
              <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs font-semibold text-white bg-dark/60">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                Video
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
