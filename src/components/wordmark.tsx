interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

const sizes = {
  sm: {
    graze: 'text-2xl',
    city: 'text-xs',
    tagline: 'text-[10px]',
    cityOffset: '-top-1',
  },
  md: {
    graze: 'text-4xl',
    city: 'text-sm',
    tagline: 'text-xs',
    cityOffset: '-top-1.5',
  },
  lg: {
    graze: 'text-5xl',
    city: 'text-base',
    tagline: 'text-sm',
    cityOffset: '-top-2',
  },
}

export function Wordmark({ size = 'md', showTagline = true }: WordmarkProps) {
  const s = sizes[size]

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative inline-block">
        <span className={`wordmark-graze ${s.graze}`}>Graze</span>
        <span
          className={`wordmark-city absolute ${s.cityOffset} -right-8 ${s.city}`}
        >
          AVL
        </span>
      </div>
      {showTagline && (
        <span className={`wordmark-tagline mt-1 ${s.tagline}`}>
          follow the trucks
        </span>
      )}
    </div>
  )
}
