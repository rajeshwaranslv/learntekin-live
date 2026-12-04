import React, { createElement, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import { buildApiUrl, resolveApiAssetUrl } from "../../utils/api";
import "./HomepageCarousel.css";

export default function HomepageCarousel() {
  const [slides, setSlides] = useState([]);
  const [expandedSlides, setExpandedSlides] = useState({});
  const swiperRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    fetch(buildApiUrl("/api/homepage-carousel"))
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load carousel");
        return response.json();
      })
      .then((items) => {
        if (!cancelled) {
          setSlides(Array.isArray(items)
            ? items.map((item) => ({ ...item, id: item.id || item._id }))
            : []);
        }
      })
      .catch(() => {
        if (!cancelled) setSlides([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    swiperRef.current?.updateAutoHeight(0);
  }, [expandedSlides]);

  if (slides.length === 0) return null;

  const hasLongDescription = (html) => {
    const text = new DOMParser().parseFromString(html || "", "text/html").body.textContent || "";
    return text.trim().length > 140;
  };

  const renderDescription = (html) => {
    if (!html) return null;
    const documentFragment = new DOMParser().parseFromString(html, "text/html");
    const allowedTags = new Set([
      "A", "B", "BLOCKQUOTE", "BR", "EM", "H1", "H2", "H3", "I",
      "LI", "OL", "P", "S", "STRONG", "U", "UL",
    ]);

    const renderNode = (node, key) => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent;
      if (node.nodeType !== Node.ELEMENT_NODE) return null;
      if (["SCRIPT", "STYLE", "IFRAME", "OBJECT"].includes(node.tagName)) return null;

      const children = Array.from(node.childNodes).map((child, index) =>
        renderNode(child, `${key}-${index}`)
      );
      if (!allowedTags.has(node.tagName)) return children;

      const tagName = node.tagName.toLowerCase();
      if (tagName === "a") {
        const href = (node.getAttribute("href") || "").trim();
        const hasUnsafeScheme = /^[a-z][a-z\d+.-]*:/i.test(href)
          && !/^(https?:|mailto:)/i.test(href);
        if (hasUnsafeScheme || href.startsWith("//")) return children;
        return createElement("a", { key, href, rel: "noopener noreferrer" }, children);
      }
      if (tagName === "br") return createElement("br", { key });
      const textAlign = ["left", "center", "right", "justify"].includes(node.style.textAlign)
        ? node.style.textAlign
        : undefined;
      return createElement(tagName, {
        key,
        ...(textAlign ? { style: { textAlign } } : {}),
      }, children);
    };

    return Array.from(documentFragment.body.childNodes).map((node, index) =>
      renderNode(node, `description-${index}`)
    );
  };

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
        modules={[Navigation, Pagination]}
        slidesPerView={1}
        spaceBetween={0}
        autoHeight
        loop={slides.length > 1}
        pagination={slides.length > 1 ? { clickable: true } : false}
        onSwiper={(swiper) => { swiperRef.current = swiper; }}
        navigation={slides.length > 1}
        className={`home-carousel${slides.length === 1 ? " single-slide" : ""}`}
      >
        {slides.map((slide) => (
          <SwiperSlide key={slide.id}>
            <article
              className={`home-carousel-slide${slide.imageUrl ? " has-image" : ""}${expandedSlides[slide.id] ? " is-expanded" : ""}`}
            >
              {slide.imageUrl && (
                <div className="home-carousel-media">
                  <img
                    className="home-carousel-image"
                    src={resolveApiAssetUrl(slide.imageUrl)}
                    alt=""
                  />
                </div>
              )}
              <div className="home-carousel-content">
                {slide.badge && <span className="home-carousel-badge">{slide.badge}</span>}
                {slide.title && <h2>{slide.title}</h2>}
                {slide.description && (
                  <div className={`home-carousel-description${expandedSlides[slide.id] ? " expanded" : ""}`}>
                    {renderDescription(slide.description)}
                  </div>
                )}
                {slide.description && hasLongDescription(slide.description) && (
                  <button
                    type="button"
                    className="home-carousel-description-toggle"
                    aria-expanded={Boolean(expandedSlides[slide.id])}
                    onClick={() => setExpandedSlides((previous) => ({
                      ...previous,
                      [slide.id]: !previous[slide.id],
                    }))}
                  >
                    {expandedSlides[slide.id] ? "Show less" : "Show more"}
                  </button>
                )}
                {renderLink(slide)}
              </div>
            </article>
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
