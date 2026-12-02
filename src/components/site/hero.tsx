"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Crown, Gamepad2, Smartphone, Sparkles } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";
import { buttonCls } from "@/components/ui";

const floats = [
  { Icon: Smartphone, cls: "left-[4%] top-[18%]", delay: 0, color: "from-primary to-secondary" },
  { Icon: Gamepad2, cls: "right-[6%] top-[28%]", delay: 0.8, color: "from-secondary to-accent" },
  { Icon: Crown, cls: "left-[14%] bottom-[14%]", delay: 1.6, color: "from-accent to-primary" },
];

export function Hero() {
  const { dict } = useI18n();
  const reduce = useReducedMotion();
  const words = dict.hero.title.split(" ");

  return (
    <section className="relative overflow-hidden px-4 pb-16 pt-32 sm:px-6 sm:pt-40">
      <div aria-hidden data-parallax="0.6" className="pointer-events-none absolute left-1/2 top-0 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px] sm:h-[40rem] sm:w-[40rem]" />
      <div aria-hidden data-parallax="0.3" className="pointer-events-none absolute right-0 top-40 h-72 w-72 rounded-full bg-accent/15 blur-[110px]" />

      {floats.map(({ Icon, cls, delay, color }, i) => (
        <motion.div
          key={i} aria-hidden
          initial={{ opacity: 0, scale: 0.8 }} animate={reduce ? { opacity: 1, scale: 1 } : { opacity: 1, scale: 1, y: [0, -14, 0] }}
          transition={reduce ? { duration: 0.4 } : { opacity: { duration: 0.6, delay }, scale: { duration: 0.6, delay }, y: { duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay } }}
          className={`glass absolute hidden h-16 w-16 place-items-center rounded-2xl shadow-card lg:grid ${cls}`}
        >
          <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${color} text-white`}><Icon className="h-5 w-5" /></span>
        </motion.div>
      ))}

      <div className="relative mx-auto max-w-3xl text-center">
        <motion.span
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="glass mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-accent"
        >
          <Sparkles className="h-3.5 w-3.5" /> {dict.hero.badge}
        </motion.span>

        <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
          {words.map((w, i) => (
            <motion.span
              key={`${w}-${i}`} className={`mr-[0.25em] inline-block ${i >= words.length - 2 ? "bg-brand-gradient bg-clip-text text-transparent" : ""}`}
              initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 + i * 0.08, ease: "easeOut" }}
            >
              {w}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.6 }}
          className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg"
        >
          {dict.hero.subtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.65, duration: 0.6 }}
          className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center"
        >
          <Link href="/catalog" className={buttonCls("primary", "lg")}>{dict.hero.cta1}</Link>
          <Link href="/catalog?sort=newest" className={buttonCls("ghost", "lg")}>{dict.hero.cta2}</Link>
        </motion.div>
      </div>
    </section>
  );
}
