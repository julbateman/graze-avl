import Image from 'next/image'

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

const sizes = {
  sm: {
    width: 120,
    height: 40,
    tagline: 'text-[8px]',
  },
  md: {
    width: 180,
    height: 60,
    tagline: 'text-[10px]',
  },
  lg: {
    width: 240,
    height: 80,
    tagline: 'text-xs',
  },
}

export function Wordmark({ size = 'md', showTagline = true }: WordmarkProps) {
  const s = sizes[size]

  return (
    <div className="inline-flex flex-col items-center">
      <Image
        src="/logo.svg"
        alt="Graze AVL"
        width={s.width}
        height={s.height}
        priority
      />
      {showTagline && (
        <span className={`wordmark-tagline ${s.tagline} mt-1`}>
          follow the trucks
        </span>
      )}
    </div>
  )
}
