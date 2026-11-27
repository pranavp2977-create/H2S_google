import { motion } from 'framer-motion';
import { ArrowRight, ChevronDown, Lock } from 'lucide-react';
import { HeroVisual } from './HeroVisual';

interface HeroSectionProps {
  onStartSanitizing: () => void;
  onExploreFeatures: () => void;
}

export function HeroSection({ onStartSanitizing, onExploreFeatures }: HeroSectionProps) {
  return (
    <section
      id="hero"
      aria-label="PrivacyGuard hero"
      className="relative charcoal-hero-backdrop pt-10 pb-12 sm:pt-14 sm:pb-16 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* LEFT SIDE */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="lg:col-span-6 space-y-6 min-w-0"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#141915] border border-[#232B24] text-[11px] font-semibold tracking-[0.16em] uppercase text-[#98A69B]">
              <Lock className="w-3 h-3 text-[#35B420]" />
              <span>NEXT-GENERATION DATA PRIVACY</span>
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-[3.5rem] font-bold tracking-[-0.03em] leading-[1.06] text-[#E9EFEA]">
              Your Data.
              <br />
              Your Privacy.
              <br />
              <span className="text-[#35B420]">Your Control.</span>
            </h1>

            <p className="text-base sm:text-[17px] text-[#98A69B] max-w-lg leading-relaxed">
              Intelligent document identification and sensitive data sanitization. Quiet, verifiable
              privacy protection, directly inside your browser.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartSanitizing}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold tracking-wider uppercase bg-[#35B420] hover:bg-[#2c991a] text-[#050805] transition-colors"
              >
                <span>START SANITIZING</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onExploreFeatures}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold tracking-wider uppercase bg-[#141915] hover:bg-[#1D241E] text-[#E9EFEA] border border-[#232B24] transition-colors"
              >
                <span>EXPLORE FEATURES</span>
                <ChevronDown className="w-4 h-4 text-[#98A69B]" />
              </button>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#98A69B] border-t border-[#232B24] max-w-lg">
              <span>
                <strong className="text-[#E9EFEA] font-semibold">100%</strong> Browser-Native
              </span>
              <span className="text-[#2F3A31]" aria-hidden="true">
                •
              </span>
              <span>
                <strong className="text-[#E9EFEA] font-semibold">6</strong> PII Categories
              </span>
              <span className="text-[#2F3A31]" aria-hidden="true">
                •
              </span>
              <span>
                <strong className="text-[#35B420] font-semibold">Luhn</strong> Mod-10 Validated
              </span>
            </div>
          </motion.div>

          {/* RIGHT SIDE */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="lg:col-span-6 min-w-0"
          >
            <HeroVisual />
          </motion.div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="max-w-6xl mx-auto mt-10 h-px bg-[#232B24]"
      />
    </section>
  );
}
