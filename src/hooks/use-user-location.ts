'use client'

import { useEffect, useState, useCallback } from 'react'

export type UserLocation = {
  latitude: number
  longitude: number
}

type LocationState = {
  location: UserLocation | null
  loading: boolean
  error: string | null
  permissionDenied: boolean
}

// Default to Asheville city center
const ASHEVILLE_CENTER: UserLocation = {
  latitude: 35.5951,
  longitude: -82.5515,
}

export function useUserLocation() {
  const [state, setState] = useState<LocationState>({
    location: null,
    loading: false,
    error: null,
    permissionDenied: false,
  })

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        error: 'Geolocation is not supported by your browser',
      }))
      return
    }

    setState((prev) => ({ ...prev, loading: true, error: null }))

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          location: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          },
          loading: false,
          error: null,
          permissionDenied: false,
        })
      },
      (error) => {
        let errorMessage = 'Unable to get your location'
        let permissionDenied = false

        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = 'Location permission denied'
            permissionDenied = true
            break
          case error.POSITION_UNAVAILABLE:
            errorMessage = 'Location unavailable'
            break
          case error.TIMEOUT:
            errorMessage = 'Location request timed out'
            break
        }

        setState({
          location: null,
          loading: false,
          error: errorMessage,
          permissionDenied,
        })
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000, // Cache for 5 minutes
      }
    )
  }, [])

  // Get initial location on mount
  useEffect(() => {
    requestLocation()
  }, [requestLocation])

  return {
    ...state,
    requestLocation,
    defaultLocation: ASHEVILLE_CENTER,
  }
}
