"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import Image from "next/image";
import { PhotoView } from "react-photo-view";

// ---------- 类型定义 ----------
interface PhotoItem {
  id: number;
  src: string;
  width: number;
  height: number;
  alt: string;
}

interface Position {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface WaterfallLayout {
  positions: Position[];
  totalHeight: number;
}

interface BlobItem {
  url: string;
}

interface ApiResponse {
  blobs?: BlobItem[];
}

// ---------- 工具函数 ----------

/** Fisher-Yates 洗牌：返回新数组，不修改原数组 */
const shuffleArray = <T,>(arr: T[]): T[] => {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/**
 * 固定列数策略：
 * - 容器宽度 < breakpoint（默认 640px）→ 手机 2 列
 * - 否则 → 桌面 3 列
 */
const calcColumns = (
  containerWidth: number,
  mobileColumns: number,
  desktopColumns: number,
  breakpoint: number
): number => {
  if (containerWidth <= 0) return mobileColumns;
  return containerWidth < breakpoint ? mobileColumns : desktopColumns;
};

const computeLayout = (
  photos: PhotoItem[],
  columns: number,
  containerWidth: number,
  gap: number
): WaterfallLayout => {
  if (!photos.length || columns <= 0 || containerWidth <= 0) {
    return { positions: [], totalHeight: 0 };
  }

  const totalGapWidth = gap * (columns - 1);
  const columnWidth = (containerWidth - totalGapWidth) / columns;

  // 容器极窄时保护，避免负宽度
  if (columnWidth <= 0) {
    return { positions: [], totalHeight: 0 };
  }

  const columnHeights = new Array<number>(columns).fill(0);

  const positions = photos.map((photo) => {
    const aspectRatio = photo.height / photo.width;
    const itemHeight = columnWidth * aspectRatio;

    let minHeightIndex = 0;
    for (let i = 1; i < columns; i++) {
      if (columnHeights[i] < columnHeights[minHeightIndex]) {
        minHeightIndex = i;
      }
    }

    const top = columnHeights[minHeightIndex];
    const left = minHeightIndex * (columnWidth + gap);
    columnHeights[minHeightIndex] += itemHeight + gap;

    return { top, left, width: columnWidth, height: itemHeight };
  });

  const totalHeight = Math.max(...columnHeights) - gap;
  return { positions, totalHeight };
};

// ---------- 瀑布流相册组件 ----------
interface WaterfallGalleryProps {
  photos: PhotoItem[];
  gap?: number;
  mobileColumns?: number;
  desktopColumns?: number;
  breakpoint?: number;
  onImageError?: (src: string) => void;
}

const WaterfallGallery: React.FC<WaterfallGalleryProps> = ({
  photos,
  gap = 12,
  mobileColumns = 2,
  desktopColumns = 3,
  breakpoint = 640,
  onImageError,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      setContainerWidth(container.clientWidth);
    });

    resizeObserver.observe(container);
    // 立即读取一次，避免首帧空白
    setContainerWidth(container.clientWidth);

    return () => resizeObserver.disconnect();
  }, []);

  const columns = useMemo(
    () =>
      calcColumns(containerWidth, mobileColumns, desktopColumns, breakpoint),
    [containerWidth, mobileColumns, desktopColumns, breakpoint]
  );

  const layout = useMemo(
    () => computeLayout(photos, columns, containerWidth, gap),
    [photos, columns, containerWidth, gap]
  );

  // 精确计算每张图片的渲染宽度，避免 next/image 按错误尺寸取图
  const sizes = useMemo(() => {
    if (containerWidth <= 0 || columns <= 0) return "100vw";
    const itemWidth = (containerWidth - gap * (columns - 1)) / columns;
    return `${Math.max(1, Math.ceil(itemWidth))}px`;
  }, [containerWidth, columns, gap]);

  const handleImageError = useCallback(
    (src: string) => {
      onImageError?.(src);
    },
    [onImageError]
  );

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ minHeight: layout.totalHeight }}
    >
      {containerWidth > 0 &&
        photos.map((photo, idx) => {
          const pos = layout.positions[idx];
          if (!pos) return null;

          return (
            <div
              key={photo.id}
              // 用 transition 而非 transition-all：
              // transition-all 会过渡 top/left/width/height，容器 resize 时卡顿
              className="absolute overflow-hidden rounded-md shadow-md transition duration-300 hover:shadow-xl hover:scale-[1.02] hover:z-10"
              style={{
                top: pos.top,
                left: pos.left,
                width: pos.width,
                height: pos.height,
              }}
            >
              <div className="relative w-full h-full">
                <PhotoView src={photo.src}>
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes={sizes}
                    className="object-cover cursor-pointer"
                    loading="lazy"
                    onError={() => handleImageError(photo.src)}
                  />
                </PhotoView>
              </div>
            </div>
          );
        })}
    </div>
  );
};

// ---------- 获取图片宽高 ----------
const getImageDimensions = (
  url: string,
  timeout = 10000
): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = document.createElement("img");
    img.decoding = "async";

    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      img.src = "";
      reject(new Error(`Image load timeout: ${url}`));
    }, timeout);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error(`Failed to load image: ${url}`));
    };
    img.src = url;
  });
};

// ---------- 公共页面头部 ----------
const PageHeader: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <header className="mb-5">
    <h1 className="font-bold text-2xl mb-4">Photos</h1>
    {children}
  </header>
);

// ---------- 主页面组件 ----------
export default function WaterfallPage() {
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const handleGalleryImageError = useCallback((src: string) => {
    console.warn(`Failed: ${src}`);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/vercel-blobs");
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = (await response.json()) as ApiResponse;
        const rawBlobs = data?.blobs;
        const blobs: BlobItem[] = Array.isArray(rawBlobs) ? rawBlobs : [];

        if (blobs.length === 0) {
          if (!cancelled) {
            setPhotos([]);
            setLoading(false);
          }
          return;
        }

        const photoItems = await Promise.all(
          blobs.map(async (blob, idx) => {
            const { url } = blob;
            try {
              const { width, height } = await getImageDimensions(url);
              return {
                id: idx,
                src: url,
                width,
                height,
                alt: `Photo ${idx + 1}`,
              };
            } catch (err) {
              console.error(`Failed to get dimensions for ${url}:`, err);
              return {
                id: idx,
                src: url,
                width: 400,
                height: 300,
                alt: `Photo ${idx + 1}`,
              };
            }
          })
        );

        if (!cancelled) {
          setPhotos(shuffleArray(photoItems));
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load photos:", err);
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [retryKey]);

  if (loading) {
    return (
      <main>
        <PageHeader>
          <p className="text-sm text-[#8a8a8a]">Loading moments...</p>
        </PageHeader>
        <div className="flex justify-center py-20">
          <div className="animate-pulse text-gray-500">
            ✨ Loading gallery ✨
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main>
        <PageHeader>
          <p className="text-sm text-red-500">
            Failed to load gallery: {error}
          </p>
        </PageHeader>
        <button
          type="button"
          onClick={() => setRetryKey((k) => k + 1)}
          className="px-4 py-2 text-sm rounded-md bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 transition"
        >
          Retry
        </button>
      </main>
    );
  }

  if (photos.length === 0) {
    return (
      <main>
        <PageHeader>
          <p className="text-sm text-[#8a8a8a]">No photos found.</p>
        </PageHeader>
      </main>
    );
  }

  return (
    <main>
      <PageHeader>
        <p className="text-sm text-[#8a8a8a]">
          A collection of moments captured through the lens. <br />
          Beauty, as I see it.
        </p>
      </PageHeader>

      <div className="bg-white/50 dark:bg-gray-800/30 rounded-md backdrop-blur-sm">
        <WaterfallGallery
          photos={photos}
          gap={12}
          mobileColumns={2}
          desktopColumns={3}
          breakpoint={640}
          onImageError={handleGalleryImageError}
        />
      </div>
    </main>
  );
}
