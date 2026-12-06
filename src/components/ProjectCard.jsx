import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { SVGS } from '../data/svgs';

const MASK_PATH_D =
  'M25.007 729.507C25.007 729.507 136.507 1065.7 290.007 969.007C506.711 832.495 -164.765 175.16 89.5069 44.5066C315.057 -71.3883 462.507 559.507 615.507 515.007C768.507 470.507 615.507 25.0068 615.507 25.0068';

export function ProjectCard({ project, index, onNavigate }) {
  const cardRef = useRef(null);
  const splashSvgRef = useRef(null);
  const maskSvgRef = useRef(null);
  const colorSplashRef = useRef(null);
  const maskStrokeRef = useRef(null);
  const arrowRef = useRef(null);
  const hasDistinctHover = Boolean(project.hoverImage && project.hoverImage !== project.image);

  useEffect(() => {
    const card = cardRef.current;
    const splashPath = colorSplashRef.current;
    const maskPath = maskStrokeRef.current;
    if (!card || !splashPath) return;

    const len = splashPath.getTotalLength();
    const animatedPaths = maskPath ? [splashPath, maskPath] : [splashPath];
    gsap.set(animatedPaths, {
      strokeDasharray: len,
      strokeDashoffset: len,
      strokeWidth: 0,
    });
    if (splashSvgRef.current) splashSvgRef.current.style.visibility = 'hidden';
    if (maskSvgRef.current) maskSvgRef.current.style.visibility = 'hidden';

    const tl = gsap.timeline({
      paused: true,
      onReverseComplete: () => {
        if (splashSvgRef.current) splashSvgRef.current.style.visibility = 'hidden';
        if (maskSvgRef.current) maskSvgRef.current.style.visibility = 'hidden';
      },
    });
    tl.to(
      splashPath,
      {
        strokeDashoffset: 0,
        strokeWidth: 1200,
        duration: 0.62,
        ease: 'power2.inOut',
      },
      0
    );

    if (maskPath) {
      tl.to(
        maskPath,
        {
          strokeDashoffset: 0,
          strokeWidth: 1200,
          duration: 0.62,
          ease: 'power2.inOut',
        },
        0.1
      );
    }

    if (arrowRef.current) {
      tl.to(
        arrowRef.current,
        { rotation: 45, scale: 1.08, duration: 0.35, ease: 'back.out(2)' },
        0
      );
    }

    const onEnter = () => {
      if (splashSvgRef.current) splashSvgRef.current.style.visibility = 'visible';
      if (maskSvgRef.current) maskSvgRef.current.style.visibility = 'visible';
      tl.timeScale(1).play();
    };
    const onLeave = () => tl.timeScale(1.35).reverse();

    card.addEventListener('mouseenter', onEnter);
    card.addEventListener('mouseleave', onLeave);
    return () => {
      tl.kill();
      card.removeEventListener('mouseenter', onEnter);
      card.removeEventListener('mouseleave', onLeave);
    };
  }, [hasDistinctHover]);

  const maskId = `project-splash-mask-${index}`;
  const isExternal = Boolean(project.externalUrl);
  const linkHref = isExternal ? project.externalUrl : project.href;

  return (
    <a
      ref={cardRef}
      href={linkHref}
      className="project-card"
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      onClick={(e) => {
        if (isExternal) return;
        e.preventDefault();
        if (onNavigate && project.route) onNavigate(project.route);
      }}
    >
      <div className="project-card-clip-mask">
        <img className="project-img" src={project.image} alt={project.title} loading="lazy" decoding="async" />

        {project.domain && (
          <span className="project-live-pill">
            {project.domain} ↗
          </span>
        )}

        {/* Layer 1: Brand Color Splash Brush Stroke */}
        <svg
          ref={splashSvgRef}
          className="project-splash-svg"
          viewBox="0 0 709 1012"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <path
            ref={colorSplashRef}
            d={MASK_PATH_D}
            fill="none"
            stroke={project.logoBg}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Layer 2: Masked Hover Image (only when hover image differs) */}
        {hasDistinctHover && (
          <svg
            ref={maskSvgRef}
            className="project-mask-svg"
            viewBox="0 0 709 1012"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <mask id={maskId} maskUnits="userSpaceOnUse">
                <path
                  ref={maskStrokeRef}
                  d={MASK_PATH_D}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </mask>
            </defs>
            <image
              href={project.hoverImage}
              x="0"
              y="0"
              width="709"
              height="1012"
              preserveAspectRatio="xMidYMid slice"
              mask={`url(#${maskId})`}
            />
          </svg>
        )}
      </div>

      <div className="project-meta">
        <div className="project-meta-left">
          <div className="project-logo-badge" style={{ backgroundColor: project.logoBg }}>
            {project.monogram ? (
              <span className="project-monogram" style={{ color: project.logoColor || '#ffffff' }}>
                {project.monogram}
              </span>
            ) : (
              <img src={project.logo} alt={`${project.title} logo`} />
            )}
          </div>
          <div>
            <h3 className="project-title">{project.title}</h3>
            <div className="project-cat">{project.category}</div>
          </div>
        </div>
        <span
          ref={arrowRef}
          className="project-arrow-btn"
          dangerouslySetInnerHTML={{ __html: SVGS.projectArrow }}
        />
      </div>
      {project.description && <p className="project-desc">{project.description}</p>}
    </a>
  );
}
