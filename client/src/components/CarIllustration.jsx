export default function CarIllustration({ variant = 'default' }) {
  return (
    <svg
      className={`car-art car-art--${variant}`}
      viewBox="0 0 640 270"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <path
        className="car-art__body"
        d="M52 190 L140 190 A44 44 0 0 0 228 190 L468 190 A44 44 0 0 0 556 190 L620 190 L620 164 C620 147 610 135 592 133 L546 126 L484 85 C461 68 433 60 404 60 L283 60 C256 61 233 67 212 78 L140 116 L66 125 C53 127 43 134 40 146 L34 170 C32 182 40 190 52 190 Z"
      />
      <path className="car-art__glass" d="M238 112 L282 82 L352 82 L352 112 Z" />
      <path className="car-art__glass" d="M366 82 L430 82 L470 110 L366 112 Z" />
      <path className="car-art__line" d="M352 114 L352 176" />
      <path className="car-art__line" d="M344 142 L358 142" opacity="0.55" />
      <path className="car-art__line" d="M126 148 L598 148" opacity="0.4" />
      <circle className="car-art__wheel" cx="184" cy="190" r="44" />
      <circle className="car-art__wheel" cx="512" cy="190" r="44" />
      <circle className="car-art__wheel" cx="184" cy="190" r="24" />
      <circle className="car-art__wheel" cx="512" cy="190" r="24" />
      <circle className="car-art__hub" cx="184" cy="190" r="5" />
      <circle className="car-art__hub" cx="512" cy="190" r="5" />
      <path className="car-art__line" d="M42 156 L56 156" opacity="0.9" />
      <path className="car-art__road" d="M24 244 L616 244" />
    </svg>
  );
}
