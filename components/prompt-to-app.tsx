"use client";

import { useRef } from "react";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";

/**
 * The course's promise, played by the scrollbar: a prompt is typed, sent, and
 * turns into a web app and then a mobile app.
 *
 * The section is a tall track with a sticky stage inside it (layout in
 * globals.css, `.pta-*`). Scrolling through the track scrubs one GSAP
 * timeline, so the story runs forwards and backwards with the visitor's
 * thumb. Sticky rather than ScrollTrigger's own pinning, because a pin
 * wraps the element and rewrites its position, and a sticky box does neither.
 *
 * With reduced motion there is no track and no timeline: the same markup lays
 * out as a plain stacked section showing the finished result.
 *
 * Both screens are the project recordings already used further down the page
 * (public/projects). Each recording is a device floating on a grey backdrop,
 * so the video is oversized and offset inside its frame to show only the
 * screen itself — the percentages below are measured from the recordings.
 */

const PROMPT = "Build me an online store with a mobile app for my customers.";

const STACK = ["React.js", "Python FastAPI", "MongoDB Atlas", "React Native"];

const STEPS = ["Prompt", "Web app", "Mobile app"];

export function PromptToApp() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const q = gsap.utils.selector(root);
        const steps = q(".pta-step");

        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.9,
          },
        });

        /* 1 — the prompt is typed. Each character simply appears, in order;
           the box is already full-size, so nothing reflows as it fills. */
        tl.fromTo(q(".pta-prompt"), { y: "30svh" }, { y: "30svh", duration: 0.01 }, 0)
          .fromTo(
            q(".pta-char"),
            { opacity: 0 },
            { opacity: 1, duration: 0.02, stagger: 2.2 / PROMPT.length, ease: "none" },
            0.2,
          )

          /* 2 — sent. The button presses, light spreads from it, and the
             heading makes room. */
          .fromTo(
            q(".pta-send"),
            { scale: 1 },
            { scale: 0.82, duration: 0.2, yoyo: true, repeat: 1, ease: "power2.inOut" },
            2.6,
          )
          .fromTo(
            q(".pta-glow"),
            { scale: 0.3, opacity: 0 },
            { scale: 1.5, opacity: 0.55, duration: 1.4, ease: "power2.out" },
            2.8,
          )
          .to(q(".pta-glow"), { opacity: 0.28, duration: 1.6, ease: "none" }, 4.2)
          .fromTo(
            q(".pta-head"),
            { y: 0, opacity: 1 },
            { y: -60, opacity: 0, duration: 0.8, ease: "power2.in" },
            2.9,
          )
          .to(q(".pta-prompt"), { y: 0, scale: 0.86, duration: 1.3, ease: "power3.inOut" }, 3.1)
          .fromTo(
            q(".pta-chip"),
            { opacity: 0, y: 14 },
            { opacity: 1, y: 0, duration: 0.5, stagger: 0.12 },
            3.9,
          )

          /* 3 — the web app. The window tips up from the floor, shows its
             bones, and the real screen wipes down over them. */
          .fromTo(
            q(".pta-browser"),
            { opacity: 0, y: "38svh", rotateX: 42, scale: 0.82 },
            { opacity: 1, y: 0, rotateX: 0, scale: 1, duration: 1.8 },
            4.2,
          )
          .fromTo(
            q(".pta-bone"),
            { opacity: 0, scaleX: 0.4 },
            { opacity: 1, scaleX: 1, duration: 0.4, stagger: 0.08 },
            4.8,
          )
          .fromTo(
            q(".pta-web-screen"),
            { clipPath: "inset(0% 0% 100% 0%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, ease: "power2.inOut" },
            5.7,
          )

          /* 4 — the mobile app arrives beside it. */
          .to(q(".pta-browser"), { xPercent: -7, duration: 1.4, ease: "power3.inOut" }, 7)
          .fromTo(
            q(".pta-phone"),
            { opacity: 0, xPercent: 160, yPercent: 30, rotate: 16 },
            { opacity: 1, xPercent: 0, yPercent: 0, rotate: 0, duration: 1.6 },
            7,
          )
          .to(q(".pta-chip"), { opacity: 0, duration: 0.5, stagger: 0.05, ease: "none" }, 7)
          .fromTo(
            q(".pta-caption"),
            { opacity: 0, y: 20 },
            { opacity: 1, y: 0, duration: 0.8 },
            8.5,
          )
          // A beat of stillness at the end, so the finished picture is held
          // on screen before the section lets go.
          .to({}, { duration: 0.8 });

        /* The step marker follows the story rather than the clock. */
        steps.forEach((step, i) => {
          tl.fromTo(
            step,
            { opacity: 0.35 },
            { opacity: 1, duration: 0.3, ease: "none" },
            [0, 4.4, 7.2][i],
          );
          if (i < steps.length - 1) {
            tl.to(step, { opacity: 0.35, duration: 0.3, ease: "none" }, [4.4, 7.2][i]);
          }
        });

        /* Sections above this one grow as their media loads, which moves the
           track after its scroll range was measured. Re-measure when the page
           height settles. */
        let timer: ReturnType<typeof setTimeout>;
        const observer = new ResizeObserver(() => {
          clearTimeout(timer);
          timer = setTimeout(() => ScrollTrigger.refresh(), 200);
        });
        observer.observe(document.body);

        return () => {
          clearTimeout(timer);
          observer.disconnect();
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="prompt-to-app"
      aria-labelledby="prompt-to-app-title"
      className="pta-track relative px-3 py-8 lg:py-12"
    >
      <div className="pta-stage relative overflow-hidden rounded-[32px] text-white md:rounded-[44px]">
        <div aria-hidden className="pta-grid pointer-events-none absolute inset-0" />
        <div
          aria-hidden
          className="pta-glow pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[min(900px,120vw)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30"
          style={{
            background:
              "radial-gradient(circle, rgb(211 251 82 / 0.5) 0%, rgb(211 251 82 / 0.12) 38%, rgb(211 251 82 / 0) 68%)",
          }}
        />

        <div className="pta-head relative z-10 flex flex-col items-center gap-4 px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-noi-grotesk text-[11px] font-medium tracking-[0.08em] text-lime-30 uppercase ring-1 ring-white/15">
            <span className="size-1.5 rounded-full bg-lime-30" />
            From prompt to product
          </span>
          <h2
            id="prompt-to-app-title"
            className="max-w-[16ch] font-sans-plomb text-[40px] leading-[0.95] font-semibold tracking-[-0.015em] text-balance uppercase sm:text-[56px] lg:text-[72px]"
          >
            Type an idea. <span className="text-lime-30">Ship</span> the app.
          </h2>
        </div>

        <div className="pta-prompt relative z-20 flex flex-col items-center gap-4 px-5">
          <div className="flex w-full max-w-[620px] items-center gap-3 rounded-2xl bg-white/[0.07] p-3 pl-5 ring-1 ring-white/15 backdrop-blur-md">
            <p
              aria-label={PROMPT}
              className="flex-1 font-noi-grotesk text-[15px] leading-[1.35] tracking-[-0.015em] whitespace-pre-wrap text-white/90 sm:text-[18px]"
            >
              {PROMPT.split("").map((char, i) => (
                <span key={i} aria-hidden className="pta-char">
                  {char}
                </span>
              ))}
            </p>
            <span
              aria-hidden
              className="pta-send flex size-10 shrink-0 items-center justify-center rounded-xl bg-lime-30 text-neutral-90"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 19V5M5 12l7-7 7 7"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </div>

          <ul className="flex flex-wrap items-center justify-center gap-2 motion-reduce:hidden">
            {STACK.map((name) => (
              <li
                key={name}
                className="pta-chip rounded-full bg-white/[0.06] px-3 py-1 font-noi-grotesk text-[12px] tracking-[-0.01em] text-white/70 ring-1 ring-white/10"
              >
                {name}
              </li>
            ))}
          </ul>
        </div>

        <div
          className="pta-devices relative z-10 flex items-center justify-center px-5"
          style={{ perspective: "1400px" }}
        >
          <div className="pta-browser relative" style={{ transformStyle: "preserve-3d" }}>
            <div className="pta-float overflow-hidden rounded-xl bg-[#1b1c25] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/15 md:rounded-2xl">
              <div className="flex items-center gap-1.5 px-3 py-2 md:px-4 md:py-2.5">
                <span className="size-2 rounded-full bg-white/20" />
                <span className="size-2 rounded-full bg-white/20" />
                <span className="size-2 rounded-full bg-white/20" />
                <span className="ml-3 h-4 flex-1 rounded-full bg-white/[0.07] md:h-5" />
              </div>

              {/* 566 × 396 is the site's own area inside the 1280 × 960 recording. */}
              <div className="relative aspect-[566/396] overflow-hidden bg-[#14151c]">
                <div aria-hidden className="absolute inset-0 flex flex-col gap-[4%] p-[5%]">
                  <span className="pta-bone h-[7%] w-1/3 origin-left rounded-full bg-white/10" />
                  <span className="pta-bone h-[38%] w-full origin-left rounded-xl bg-white/[0.07]" />
                  <div className="flex flex-1 gap-[3%]">
                    <span className="pta-bone flex-1 origin-left rounded-xl bg-white/[0.07]" />
                    <span className="pta-bone flex-1 origin-left rounded-xl bg-white/[0.07]" />
                    <span className="pta-bone flex-1 origin-left rounded-xl bg-lime-30/25" />
                  </div>
                </div>
                <div className="pta-web-screen absolute inset-0 overflow-hidden bg-white">
                  <video
                    src="/projects/ecommerce.mp4"
                    aria-label="An online store built during the course"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="absolute max-w-none"
                    style={{ width: "113.1%", left: "-6.5%", top: "-10.6%" }}
                  />
                </div>
              </div>
            </div>

            {/* 162 × 349 is the phone's screen inside its recording. */}
            <div className="pta-phone absolute right-[-5%] bottom-[-7%] w-[27%] md:right-[-10%] md:w-[26%]">
              <div className="pta-float-late rounded-[18%/8.4%] bg-[#0b0b10] p-[4%] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-white/20">
                <div className="relative aspect-[162/349] overflow-hidden rounded-[15%/7%] bg-white">
                  <video
                    src="/projects/mobile.mp4"
                    aria-label="A mobile app built during the course"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="absolute max-w-none"
                    style={{ width: "395%", left: "-147.5%", top: "-15.5%" }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <p className="pta-caption relative z-20 px-6 text-center font-noi-grotesk text-[14px] leading-[1.4] tracking-[-0.015em] text-white/60 motion-safe:absolute motion-safe:inset-x-0 motion-safe:bottom-[3svh] sm:text-[16px]">
          One idea, a website and a mobile app. This is what you learn to build.
        </p>

        <ol
          aria-hidden
          className="pta-steps absolute top-1/2 left-8 z-20 -translate-y-1/2 hidden flex-col gap-1 font-noi-grotesk text-[12px] tracking-[0.04em] text-white uppercase lg:flex"
        >
          {STEPS.map((label, i) => (
            <li key={label} className="pta-step flex items-center gap-2">
              <span className="text-lime-30 tabular-nums">0{i + 1}</span>
              {label}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
