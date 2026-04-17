/* eslint-disable @next/next/no-img-element */

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg'
  centered?: boolean
}

const sizes = {
  sm: 52,
  md: 80,
  lg: 120,
}

export function Wordmark({ size = 'md', centered = false }: WordmarkProps) {
  return (
    <img
      src="/logo.png"
      alt="Graze AVL - Follow the Trucks"
      className={centered ? 'mx-auto block' : ''}
      style={{ height: sizes[size], width: 'auto' }}
    />
  )
}
