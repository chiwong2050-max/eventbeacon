'use client';

type Props = { side: string; alt: string };

// Server-rendered header card from /_pie/. If the card is missing the request
// 404s, so hide the whole figure instead of showing a broken-image icon.
export default function PieSideImage({ side, alt }: Props) {
  return (
    <figure className="pie-side" style={{ margin: '0 0 1rem' }}>
      <img
        src={side}
        width={800}
        height={500}
        loading="lazy"
        decoding="async"
        alt={alt}
        style={{ width: '100%', height: 'auto', borderRadius: 14, display: 'block' }}
        onError={(e) => {
          const figure = e.currentTarget.closest('figure');
          if (figure) figure.style.display = 'none';
        }}
      />
    </figure>
  );
}
