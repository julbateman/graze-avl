'use client'

import { Marker } from 'react-map-gl/mapbox'
import type { SessionWithDetails } from '@/hooks/use-truck-sessions'

type TruckPinProps = {
  session: SessionWithDetails
  onClick: () => void
}

export function TruckPin({ session, onClick }: TruckPinProps) {
  const { truck, venue, status } = session

  if (!venue?.lat || !venue?.lng) return null

  // Pin styles based on status
  const isPinLive = status === 'live'
  const isPinScheduled = status === 'scheduled'
  const isPinClosed = status === 'closed'

  return (
    <Marker
      latitude={Number(venue.lat)}
      longitude={Number(venue.lng)}
      anchor="bottom"
      onClick={(e) => {
        e.originalEvent.stopPropagation()
        onClick()
      }}
    >
      <button
        className={`
          relative flex flex-col items-center transition-transform
          ${isPinLive ? 'scale-110 z-20' : 'z-10'}
          ${isPinClosed ? 'opacity-50' : ''}
          hover:scale-115
        `}
        aria-label={`${truck.name} - ${status}`}
      >
        {/* Pin body */}
        <div
          className={`
            relative w-12 h-12 rounded-full border-3 shadow-lg
            flex items-center justify-center overflow-hidden
            ${
              isPinLive
                ? 'border-amber bg-cream'
                : isPinScheduled
                  ? 'border-clay/50 bg-cream/80'
                  : 'border-clay/30 bg-cream/60'
            }
          `}
        >
          {truck.photo_url ? (
            <img
              src={truck.photo_url}
              alt={truck.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-lg">
              {getCuisineEmoji(truck.cuisine_type)}
            </span>
          )}
        </div>

        {/* Pin pointer */}
        <div
          className={`
            w-0 h-0 -mt-1
            border-l-[8px] border-l-transparent
            border-r-[8px] border-r-transparent
            border-t-[10px]
            ${
              isPinLive
                ? 'border-t-amber'
                : isPinScheduled
                  ? 'border-t-clay/50'
                  : 'border-t-clay/30'
            }
          `}
        />

        {/* Live indicator */}
        {isPinLive && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-sage rounded-full animate-pulse" />
        )}

        {/* Closed label */}
        {isPinClosed && (
          <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-clay whitespace-nowrap">
            closed
          </span>
        )}
      </button>
    </Marker>
  )
}

function getCuisineEmoji(cuisineType: string | null): string {
  if (!cuisineType) return '🚚'

  const cuisine = cuisineType.toLowerCase()
  if (cuisine.includes('taco') || cuisine.includes('mexican')) return '🌮'
  if (cuisine.includes('bbq') || cuisine.includes('barbecue')) return '🍖'
  if (cuisine.includes('pizza')) return '🍕'
  if (cuisine.includes('burger')) return '🍔'
  if (cuisine.includes('asian') || cuisine.includes('chinese')) return '🥡'
  if (cuisine.includes('thai')) return '🍜'
  if (cuisine.includes('indian')) return '🍛'
  if (cuisine.includes('seafood') || cuisine.includes('fish')) return '🐟'
  if (cuisine.includes('sandwich') || cuisine.includes('deli')) return '🥪'
  if (cuisine.includes('coffee') || cuisine.includes('cafe')) return '☕'
  if (cuisine.includes('dessert') || cuisine.includes('ice cream')) return '🍦'
  if (cuisine.includes('vegan') || cuisine.includes('vegetarian')) return '🥗'

  return '🚚'
}
