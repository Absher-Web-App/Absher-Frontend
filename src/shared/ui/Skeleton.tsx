import { useState, type CSSProperties, type ImgHTMLAttributes } from 'react'
import { useLang } from '../i18n/i18n'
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
export function PageSkeleton({ label }: { label?: string }) {
  const { tr } = useLang()
  return (
    <div className="page-skeleton">
      <SkeletonStatus label={label ?? tr('جارٍ تحميل الصفحة…', 'Loading page…')} />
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

/** Login and registration placeholder: the form column beside the hero photo. */
export function AuthSkeleton() {
  const { tr } = useLang()
  return (
    <div className="auth-skeleton">
      <SkeletonStatus label={tr('جارٍ تحميل الصفحة…', 'Loading page…')} />
      <div className="auth-skeleton-form">
        <Skeleton style={{ width: 150, height: 18 }} />
        <Skeleton style={{ width: 120, height: 56, marginTop: 36 }} />
        <Skeleton style={{ width: '60%', height: 34, marginTop: 24 }} />
        <Skeleton style={{ width: '80%', height: 14, marginTop: 12 }} />
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="auth-skeleton-field">
            <Skeleton style={{ width: 110, height: 12 }} />
            <Skeleton style={{ width: '100%', height: 48, marginTop: 8 }} />
          </div>
        ))}
        <Skeleton style={{ width: '100%', height: 48, marginTop: 36 }} />
      </div>
      <Skeleton className="auth-skeleton-hero" />
    </div>
  )
}

/**
 * In-page placeholder while a section's data loads: a few card-shaped rows.
 * `label` is read to screen readers in place of the old "Loading…" text.
 */
export function ContentSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div className="content-skeleton">
      <SkeletonStatus label={label} />
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="content-skeleton-row" aria-hidden="true">
          <Skeleton style={{ width: '45%', height: 18 }} />
          <Skeleton style={{ width: '85%', height: 12, marginTop: 12 }} />
          <Skeleton style={{ width: '65%', height: 12, marginTop: 8 }} />
        </div>
      ))}
    </div>
  )
}
