import heroShieldCharcoalImg from '../assets/hero-shield-charcoal.jpg';

export function HeroVisual() {
  return (
    <div className="relative w-full max-w-[520px] mx-auto flex items-center justify-center select-none">
      {/* Subtle static charcoal & muted-green depth */}
      <div
        aria-hidden="true"
        className="absolute inset-8 rounded-full blur-2xl opacity-60 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(53, 180, 32, 0.14) 0%, rgba(8, 10, 9, 0) 72%)',
        }}
      />

      <img
        src={heroShieldCharcoalImg}
        alt="PrivacyGuard matte charcoal and muted green security shield"
        className="relative z-10 w-full h-auto object-contain pointer-events-none rounded-2xl"
        style={{
          WebkitMaskImage:
            'radial-gradient(ellipse at center, rgba(0,0,0,1) 56%, rgba(0,0,0,0.72) 74%, rgba(0,0,0,0) 94%)',
          maskImage:
            'radial-gradient(ellipse at center, rgba(0,0,0,1) 56%, rgba(0,0,0,0.72) 74%, rgba(0,0,0,0) 94%)',
        }}
      />
    </div>
  );
}
