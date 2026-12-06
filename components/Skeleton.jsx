import React from 'react'

const Skeleton = ({ className = '', animated = true }) => {
  return (
    <div
      aria-hidden="true"
      className={`rounded-md bg-[#f1eeeb] ${animated ? 'skeleton-shimmer' : ''} ${className}`}
    />
  )
}

export default Skeleton
