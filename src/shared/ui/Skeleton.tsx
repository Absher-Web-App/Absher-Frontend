import { useState, type CSSProperties, type ImgHTMLAttributes } from 'react'
import './skeleton.css'

type SkeletonProps = { className?: string; style?: CSSProperties }

/** A grey block with a moving shine, shown in place of content that is still loading. */
export function Skeleton({ className = '', style }: SkeletonProps) {
  return <span className={`skeleton ${className}`} style={style} aria-hidden="true" />
}

/** Hidden text that tells screen readers what the skeleton stands for. */
export function SkeletonStatus({ label }: { label: string }) {
  return <span className="skeleton-sr" role="status">{label}</span>
}

/**
 * An image that shows the skeleton shine behind it until it has loaded.
 * Below-the-fold images load lazily unless `loading="eager"` is passed.
 */
export function SkeletonImage({ className = '', loading = 'lazy', onLoad, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false)
  return (
    <img
      {...props}
      className={`${className} ${loaded ? '' : 'skeleton-image'}`.trim()}
      loading={loading}
      decoding="async"
      onLoad={event => {
        setLoaded(true)
        onLoad?.(event)
      }}
    />
  )
}

/** Whole-page placeholder while a page's code downloads: header, hero, and a row of cards. */
export function PageSkeleton() {
  return (
    <div className="page-skeleton" dir="rtl" lang="ar">
      <SkeletonStatus label="جارٍ تحميل الصفحة…" />
      <div className="page-skeleton-header">
        <Skeleton className="page-skeleton-logo" />
        <div className="page-skeleton-nav">
          {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="page-skeleton-link" />)}
        </div>
        <Skeleton className="page-skeleton-button" />
      </div>
      <Skeleton className="page-skeleton-hero" />
      <div className="page-skeleton-body">
        <Skeleton className="page-skeleton-title" />
        <Skeleton className="page-skeleton-line" />
        <div className="page-skeleton-cards">
          {Array.from({ length: 4 }, (_, index) => <SkeletonCard key={index} />)}
        </div>
      </div>
    </div>
  )
}

/** A card placeholder: an image area and two lines of text. */
export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`skeleton-card ${className}`} aria-hidden="true">
      <Skeleton className="skeleton-card-image" />
      <div className="skeleton-card-body">
        <Skeleton className="skeleton-card-title" />
        <Skeleton className="skeleton-card-text" />
      </div>
    </div>
  )
}
