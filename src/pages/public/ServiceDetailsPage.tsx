import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import bannerImage from '../../assets/landing/services-banner.webp'
import { LandingFooter } from '../../features/landing/components/LandingFooter'
import { LandingHeader } from '../../features/landing/components/LandingHeader'
import { services } from '../../features/landing/landingContent'
import { SkeletonImage } from '../../shared/ui/Skeleton'
import { NotFoundPage } from './NotFoundPage'
import './LandingPage.css'
import './ServiceDetailsPage.css'

/** One page per landing service card. The tabs switch between the four services. */
export function ServiceDetailsPage() {
  const { serviceId } = useParams()
  const service = services.find(item => item.id === serviceId)

  // PageTransition starts the page at the top. Switching tabs keeps this component
  // mounted, so the scroll position stays and only the service content changes.
  useEffect(() => {
    // Load every service photo up front so switching tabs shows them at once.
    for (const item of services) new Image().src = item.photo
  }, [])

  if (!service) return <NotFoundPage />

  return (
    <div className="landing service-page" dir="rtl" lang="ar" id="top">
      <LandingHeader sectionBase="/" />

      <main>
        {/* Full-bleed, like the landing page hero. */}
        <SkeletonImage
          className="service-banner"
          loading="eager"
          fetchPriority="high"
          src={bannerImage}
          alt="خدمات أبشر: غسيل السيارات، التوصيل والاستلام، الانتظار بالنيابة، التسوق والمقاضي"
          width={1600}
          height={543}
        />

        <div className="landing-container service-layout">
          {/* The key restarts the fade-in each time another service is chosen. */}
          <div key={service.id} className="service-content service-animate">
            <SkeletonImage className="service-photo" loading="eager" src={service.photo} alt={service.title} width={731} height={285} />

            <section className="service-block service-overview" aria-labelledby="service-title">
              <h1 id="service-title" className="service-heading">
                لمحة عن الخدمة
                <span className="service-visually-hidden">: {service.title}</span>
              </h1>
              <p>{service.overview}</p>
            </section>

            <section className="service-block" aria-labelledby="service-includes-title">
              <h2 id="service-includes-title" className="service-heading service-heading-navy">ماذا تشمل الخدمة</h2>
              <p className="service-summary">{service.summary}</p>
              <ul className="service-features">
                {service.features.map(feature => (
                  <li key={feature.title}>
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="service-block" aria-labelledby="service-faq-title">
              <h2 id="service-faq-title" className="service-heading">الاسئلة الشائعة</h2>
              <p className="service-faq-intro">إجابات سريعة عن أكثر الأسئلة شيوعاً حول طريقة الطلب، الدفع، والأمان في «أبشر».</p>
              <div className="service-faqs">
                {service.faqs.map(faq => (
                  <details key={faq.question} className="service-faq">
                    <summary>
                      {faq.question}
                      <span className="service-faq-toggle" aria-hidden="true" />
                    </summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>

        {/* Pinned beside the content while the page scrolls. */}
        <nav className="service-sidebar" aria-label="الخدمات">
            <ul className="service-tabs">
              {services.map(item => (
                <li key={item.id}>
                  <Link
                    className="service-tab"
                    to={`/services/${item.id}`}
                    replace
                    aria-current={item.id === service.id ? 'page' : undefined}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </main>

      <LandingFooter sectionBase="/" />
    </div>
  )
}
