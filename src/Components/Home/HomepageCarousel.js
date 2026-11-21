import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, Navigation } from "swiper/modules";
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/navigation";
import { buildApiUrl, resolveApiAssetUrl } from "../../utils/api";
import "./HomepageCarousel.css";

export default function HomepageCarousel() {
  const [slides, setSlides] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(buildApiUrl("/api/homepage-carousel"))
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load carousel");
        return response.json();
      })
      .then((items) => {
        if (!cancelled) setSlides(Array.isArray(items) ? items : []);
      })
      .catch(() => {
        if (!cancelled) setSlides([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (slides.length === 0) return null;

  const renderLink = (slide) => {
    if (!slide.buttonText || !slide.link) return null;
    const external = /^https?:\/\//i.test(slide.link);
    if (external) {
      return (
        <a
          className="home-carousel-button"
          href={slide.link}
          target="_blank"
          rel="noopener noreferrer"
        >
          {slide.buttonText}
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </a>
      );
    }
    return (
      <Link className="home-carousel-button" to={slide.link || "/"}>
        {slide.buttonText}
        <i className="bi bi-arrow-right" aria-hidden="true" />
      </Link>
    );
  };

  return (
    <section className="home-carousel-section" aria-label="Updates and offers">
      <Swiper
        modules={[Autoplay, Pagination, Navigation]}
        slidesPerView={1}
        loop={slides.length > 1}
        autoplay={slides.length > 1 ? { delay: 5000, disableOnInteraction: false } : false}
        pagination={{ clickable: true }}
        navigation={slides.length > 1}
        className="home-carousel"
      >
        {slides.map((slide) => (
          <SwiperSlide key={slide.id}>
            <article
              className="home-carousel-slide"
              style={slide.imageUrl ? {
                backgroundImage: `linear-gradient(90deg, rgba(8,42,28,.94) 0%, rgba(8,42,28,.72) 48%, rgba(8,42,28,.18) 100%), url("${resolveApiAssetUrl(slide.imageUrl)}")`,
              } : undefined}
            >
              <div className="home-carousel-content">
                {slide.badge && <span className="home-carousel-badge">{slide.badge}</span>}
                {slide.title && <h2>{slide.title}</h2>}
                {slide.description && <p>{slide.description}</p>}
                {renderLink(slide)}
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
