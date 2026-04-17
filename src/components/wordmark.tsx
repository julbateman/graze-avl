/* eslint-disable @next/next/no-img-element */

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

const sizes = {
  sm: {
    height: 32,
    tagline: 'text-[8px]',
  },
  md: {
    height: 48,
    tagline: 'text-[10px]',
  },
  lg: {
    height: 80,
    tagline: 'text-xs',
  },
}

export function Wordmark({ size = 'md', showTagline = true }: WordmarkProps) {
  const s = sizes[size]

  return (
    <div className="inline-flex flex-col items-center">
      <img
        src="/logo.svg"
        alt="Graze AVL"
        style={{ height: s.height, width: 'auto' }}
      />
      {showTagline && (
        <span className={`wordmark-tagline ${s.tagline} mt-1`}>
          follow the trucks
        </span>
      )}
    </div>
  )
}
