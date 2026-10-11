import React from 'react';

interface LogoProps {
  size?: number;
  showText?: boolean;
  subtitle?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const Logo: React.FC<LogoProps> = ({
  size = 36,
  showText = true,
  subtitle,
  className = '',
  style = {}
}) => {
  return (
    <div
      className={`hostelio-logo-container ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.max(10, size * 0.28),
        textDecoration: 'none',
        userSelect: 'none',
        ...style
      }}
    >
      {/* Glowing Modern Logo Emblem */}
      <div
        style={{
          position: 'relative',
          width: size,
          height: size,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: Math.round(size * 0.28),
          overflow: 'hidden',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.15) 0%, rgba(139, 92, 246, 0.2) 100%)',
          boxShadow: `0 ${Math.round(size * 0.1)}px ${Math.round(size * 0.35)}px rgba(99, 102, 241, 0.35), inset 0 0 0 1px rgba(255, 255, 255, 0.2)`,
          transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease',
          cursor: 'pointer'
        }}
      >
        <img
          src="/logo.png"
          alt="Hostelio Logo"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: 'scale(1.2)'
          }}
        />
      </div>

      {/* Brand Typography */}
      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <div
            style={{
              fontFamily: 'var(--font-heading, "Outfit", sans-serif)',
              fontWeight: 800,
              fontSize: `${Math.max(1.15, size * 0.046)}rem`,
              letterSpacing: '-0.5px',
              display: 'flex',
              alignItems: 'center',
              color: '#ffffff'
            }}
          >
            <span>Hostel</span>
            <span
              style={{
                background: 'linear-gradient(135deg, #06b6d4 0%, #8b5cf6 50%, #ec4899 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 2px 8px rgba(139, 92, 246, 0.4))'
              }}
            >
              io
            </span>
          </div>

          {subtitle && (
            <span
              style={{
                fontSize: `${Math.max(0.65, size * 0.024)}rem`,
                color: 'var(--text-secondary, #94a3b8)',
                letterSpacing: '0.8px',
                textTransform: 'uppercase',
                fontWeight: 600,
                marginTop: 3
              }}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;
