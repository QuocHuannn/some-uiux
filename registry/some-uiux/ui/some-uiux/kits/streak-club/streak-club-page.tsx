"use client";

import { useState } from "react";
import { AiMascot } from "../../ai-mascot/ai-mascot";
import { QuizPlayer } from "../../blocks/education/quiz-player";
import { CTASection } from "../../blocks/marketing/cta-section";
import { FooterMinimal } from "../../blocks/marketing/footer-minimal";
import { HeroCentered } from "../../blocks/marketing/hero";
import { SectionHeading } from "../../blocks/marketing/section-heading";
import { SiteHeader } from "../../blocks/site/site-header";
import { CommentThread } from "../../comment/comment";
import { LeaderboardRankings } from "../../leaderboard-rankings/leaderboard-rankings";
import { MilestoneGrid } from "../../milestone-grid/milestone-grid";
import { PointsLevelsTimeline } from "../../points-levels-timeline/points-levels-timeline";
import { PollResults } from "../../poll-results/poll-results";
import { StreakCard } from "../../streak-card/streak-card";
import { TapCoin } from "../../tap-coin/tap-coin";
import { cn } from "@/lib/some-uiux/utils";
import { ACTIVE_DAYS, ALPHABET, BOARD, FOOTER, LESSON, LEVELS, MILESTONES, NAME, NAV, POINTS, POLL, REST_DAYS, THREAD, TODAY } from "./streak-club-content";

const BRAND = <span className="font-heading text-[18px] font-extrabold tracking-[-0.01em]">{NAME}</span>;

/** Every section keeps the same distance to the next. */
const SPACE = "py-12 sm:py-16";
const SECTION = cn("mx-auto w-full max-w-6xl scroll-mt-16 px-4 sm:px-6", SPACE);
const CARD = "rounded-3xl border bg-card p-5 text-card-foreground sm:p-6";
/** Everything here is round and speaks up: heavy headings, pill buttons, and small labels in the page's own font. */
const ROUND = "[&_.font-heading]:font-extrabold [&_[class*='min(8px']]:rounded-full [&_[class*='min(9px']]:rounded-full [&_[class*='min(10px']]:rounded-full [&_button.bg-primary]:rounded-full [&_header_a.bg-primary]:h-9 [&_header_a.bg-primary]:px-4.5 [&_header_a.bg-primary]:text-sm [&_[data-slot=question-card]]:rounded-3xl [&_.font-mono]:[font-family:inherit]!";
/** Coins for one day off. */
const DAY_OFF = 10;

/** The course on one card: every letter over its dots and dashes. */
function Alphabet() {
  return (
    <ul aria-label="The Morse alphabet" className={cn(CARD, "grid grid-cols-5 gap-y-5 sm:grid-cols-[repeat(13,minmax(0,1fr))] sm:gap-y-7 sm:py-8")}>
      {ALPHABET.map(([letter, code]) => (
        <li key={letter} className="flex flex-col items-center gap-2.5">
          <span className="font-heading text-[19px] leading-6">{letter}</span>
          <span role="img" aria-label={[...code].map((c) => (c === "." ? "dot" : "dash")).join(" ")} className="flex h-1.5 items-center gap-[3px] sm:gap-1">
            {[...code].map((c, i) => (
              <span key={i} className={cn("h-1 rounded-full bg-primary sm:h-1.5", c === "." ? "w-1 sm:w-1.5" : "w-2.5 sm:w-4")} />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Streak Club: a learning page that is the lesson itself. The words are in streak-club-content.tsx. */
export function StreakClubPage() {
  const [coins, setCoins] = useState(7);
  const [replies, setReplies] = useState(THREAD);
  const left = DAY_OFF - (coins % DAY_OFF);
  return (
    <div className={cn("bg-background text-foreground", ROUND)}>
      <SiteHeader brand={BRAND} brandLabel={NAME} nav={NAV} cta={{ label: "Start with E", href: "#lesson" }} />
      <main>
        <HeroCentered
          figure={<AiMascot character="owl" size={148} followPointer decorative />}
          title="Learn Morse code, one letter a day"
          lead="Five minutes, twenty-six letters, and an owl who never raises his voice."
          primary={{ label: "Start with E", href: "#lesson" }}
          spacing="snug"
          className="[&>div:last-child]:pb-0 sm:[&>div:last-child]:pb-0"
        />
        <div className="mx-auto w-full max-w-6xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
          <Alphabet />
        </div>

        <section id="lesson" className={SECTION}>
          <SectionHeading title="This is day one" lead="Four questions. Go on, nobody is counting yet." className="mb-8" />
          <QuizPlayer quiz={LESSON} className="mx-auto max-w-[620px]" />
        </section>

        <section id="run" className={SECTION}>
          <SectionHeading title="A little every day" lead="Noor's page after 24 days. When she misses one, a rest day covers for her." className="mb-8" />
          <div className="grid items-stretch gap-5 md:grid-cols-2">
            <StreakCard active={ACTIVE_DAYS} rest={REST_DAYS} today={TODAY} title="Your run" total={{ value: 23, label: "Letters learned" }} freezes={{ left: 1, max: 2, note: "Ten coins buy another one." }} guide={false} className="max-w-none rounded-3xl" />
            <div className={CARD}>
              <h3 className="font-heading mb-3 text-[15px] font-semibold">This week in the club</h3>
              <LeaderboardRankings entries={BOARD} label="Points this week" unit="points" you="you" className="[&_[class*='leading-[18px]']]:text-foreground" />
            </div>
          </div>
        </section>

        <section className={SECTION}>
          <div className="mx-auto grid max-w-3xl items-center gap-8 text-center sm:grid-cols-[auto_1fr] sm:gap-14 sm:text-left">
            <TapCoin aria-label="Take a coin" size={176} className="mx-auto" onTap={(n) => setCoins((c) => c + n)}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="6" cy="12" r="3" />
                <rect x="11" y="9.5" width="11" height="5" rx="2.5" />
              </svg>
            </TapCoin>
            <div>
              <SectionHeading align="start" title="A coin for every right answer" lead="Ten coins buy a day off, and your run stays alive. Tap it and take a few, they are free today." className="max-sm:text-center" />
              <p aria-live="polite" className="mt-4 text-[17px] font-bold tabular-nums">{`${coins} coins. ${left} more to a day off.`}</p>
            </div>
          </div>
        </section>

        <section className={SECTION}>
          <SectionHeading title="From listener to operator" lead="Points only go up. Noor is on her third level." className="mb-8" />
          <div className="grid items-stretch gap-5 md:grid-cols-2">
            <div className={CARD}>
              <PointsLevelsTimeline levels={LEVELS} points={POINTS} unit="points" />
            </div>
            <div className={CARD}>
              <MilestoneGrid className="[&_p:first-child>span:first-child]:text-[15px] [&_p:first-child>span:first-child]:font-extrabold" milestones={MILESTONES} label="Your medals" filters={false} minColumnWidth={136} />
            </div>
          </div>
        </section>

        <section id="club" className={SECTION}>
          <SectionHeading title="Ask the club" lead="Someone else mixed up U and V before you." className="mb-8" />
          <div className="grid items-stretch gap-5 md:grid-cols-2">
            <div className={cn(CARD, "p-2 sm:p-2.5")}>
              <CommentThread bare className="[&_h3]:text-[15px]" title="U and V" comments={replies} me="you" onReply={(body) => setReplies((r) => [...r, { id: `r${r.length}`, author: { id: "you", name: "Noor Haddad" }, time: "now", body }])} />
            </div>
            <div className={CARD}>
              <PollResults question={POLL.question} options={POLL.options} defaultValue="q" changeable className="[&>p:first-child]:text-[15px] [&>p:first-child]:font-extrabold [&_button.group]:rounded-full [&_button.group>span:first-child>span]:rounded-full" />
            </div>
          </div>
        </section>

        <CTASection title="E is one dot. You are one letter in." primary={{ label: "Start with E", href: "#lesson" }} className={cn(SPACE, "[&_.rounded-2xl]:rounded-3xl")} />
      </main>
      <FooterMinimal brand={BRAND} brandLabel={NAME} links={FOOTER} copyright={`© 2026 ${NAME}`} />
    </div>
  );
}
