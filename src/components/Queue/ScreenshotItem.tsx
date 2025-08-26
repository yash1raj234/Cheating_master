// src/components/ScreenshotItem.tsx
import React from "react"
import { X } from "lucide-react"

interface Screenshot {
  path: string
  preview: string
}

interface ScreenshotItemProps {
  screenshot: Screenshot
  onDelete: (index: number) => void
  index: number
  isLoading: boolean
}

const ScreenshotItem: React.FC<ScreenshotItemProps> = ({
  screenshot,
  onDelete,
  index,
  isLoading
}) => {
  const handleDelete = async () => {
    await onDelete(index)
  }

  return (
    <>
      <div
        className={`relative ${isLoading ? "" : "group"} rounded-md overflow-hidden shadow-lg`}>
        <div className="w-full h-24 md:h-28 lg:h-32 relative bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center">
          {isLoading && (
            <div className="absolute inset-0 bg-black bg-opacity-50 z-10 flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          <img
            src={screenshot.preview}
            alt="Screenshot"
            className={`w-full h-full object-contain transition-transform duration-300 ${
              isLoading
                ? "opacity-60 filter grayscale"
                : "cursor-pointer group-hover:scale-105 group-hover:brightness-110"
            }`} />
        </div>
        {!isLoading && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleDelete()
            }}
            className="absolute top-2 left-2 p-1 rounded-full bg-black bg-opacity-60 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            aria-label="Delete screenshot"
          >
            <X size={16} />
          </button>
        )}
        {/* Add a subtle border and focus ring to make the preview pop on the dark UI */}
        <style>{`
          .shadow-lg { box-shadow: 0 8px 24px rgba(2,6,23,0.6); border: 1px solid rgba(255,255,255,0.06); }
          .group:hover .group-hover\\:brightness-110 { filter: brightness(1.10); }
        `}</style>
      </div>
    </>
  )
}

export default ScreenshotItem
