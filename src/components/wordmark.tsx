interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

const sizes = {
  sm: {
    graze: 'text-2xl',
    city: 'text-xl',
    tagline: 'text-[8px]',
  },
  md: {
    graze: 'text-4xl',
    city: 'text-3xl',
    tagline: 'text-[10px]',
  },
  lg: {
    graze: 'text-5xl',
    city: 'text-4xl',
    tagline: 'text-xs',
  },
}

export function Wordmark({ size = 'md', showTagline = true }: WordmarkProps) {
  const s = sizes[size]

  return (
    <div className="inline-flex flex-col items-center">
      <div className="inline-flex items-baseline gap-0.5">
        <span className={`wordmark-graze ${s.graze}`}>Graze</span>
        <span className={`wordmark-city ${s.city}`}>AVL</span>
      </div>
      {showTagline && (
        <span className={`wordmark-tagline ${s.tagline}`}>
          follow the trucks
        </span>
      )}
    </div>
  )
}
