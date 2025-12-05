"use client";
import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';

// 简单的占位图 SVG
const PLACEHOLDER_SVG = `data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiMyMzIzMjMiLz48L3N2Zz4=`;

export function ImageWithFallback(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [error, setError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const { src, alt, className, style, ...rest } = props;

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`} style={style}>
      {!loaded && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
        </div>
      )}
      <img
        src={error ? PLACEHOLDER_SVG : src}
        alt={alt}
        className={`w-full h-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        {...rest}
      />
    </div>
  );
}