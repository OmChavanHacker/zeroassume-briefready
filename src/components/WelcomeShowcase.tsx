'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';

interface WelcomeShowcaseProps {
  onLoadDemo: () => void;
  demoDisabled: boolean;
}

export function WelcomeShowcase({ onLoadDemo, demoDisabled }: WelcomeShowcaseProps) {
  const reduceMotion = useReducedMotion();
  const entrance = reduceMotion ? { initial: false as const } : { initial: { opacity: 0, y: 16 } };
  const reveal = reduceMotion
    ? { whileInView: { opacity: 1, y: 0 } }
    : { whileInView: { opacity: 1, y: 0 } };

  return (
    <>
      <nav className="welcome-nav glass-surface" aria-label="Main navigation">
        <a className="welcome-brand" href="#overview" aria-label="BriefReady home">
          <span className="welcome-brand-mark" aria-hidden="true">
            B
          </span>
          <span>BriefReady</span>
        </a>
        <div className="welcome-links">
          <a href="#overview">Overview</a>
          <a href="#features">Features</a>
          <a href="#defence">8-Layer Defence</a>
          <a href="#workspace">Live Workspace</a>
        </div>
        <div className="welcome-nav-actions">
          <span className="zero-storage-badge">
            <span aria-hidden="true" />
            Zero Storage · No Login
          </span>
          <a className="button button-primary nav-workspace-link" href="#workspace">
            Open Workspace <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </nav>

      <section id="overview" className="welcome-hero" aria-labelledby="welcome-title">
        <motion.div
          {...entrance}
          {...reveal}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="hero-copy"
        >
          <p className="hero-badge">
            <Sparkles size={14} aria-hidden="true" />
            Built for Agencies, Freelancers &amp; Student Builders <span>·</span> Cite or Stay
            Silent
          </p>
          <h1 id="welcome-title">
            Turn one vague client request into a <span>verified project brief</span> — without
            inventing a single detail.
          </h1>
          <p className="hero-description">
            BriefReady isolates confirmed facts with verbatim quotes, flags vague risks, exposes
            missing decisions, and creates ready-to-send P1–P3 client questions in seconds.
          </p>
          <div className="hero-actions">
            <a className="button button-primary hero-primary-cta" href="#workspace">
              Start Reviewing Now <ArrowDown size={16} aria-hidden="true" />
            </a>
            <button
              type="button"
              className="button button-secondary hero-demo-cta"
              onClick={onLoadDemo}
              disabled={demoDisabled}
            >
              <Sparkles size={15} aria-hidden="true" />
              {demoDisabled ? 'Review in progress…' : 'Load 18/100 Golden Demo'}
            </button>
          </div>
          <p className="hero-footnote">
            <ShieldCheck size={14} aria-hidden="true" /> No account. No storage. Your request stays
            in this session.
          </p>
        </motion.div>

        <motion.div
          {...entrance}
          {...reveal}
          viewport={{ once: true }}
          transition={{
            duration: reduceMotion ? 0 : 0.65,
            delay: reduceMotion ? 0 : 0.12,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="metric-strip"
          aria-label="BriefReady at a glance"
        >
          <div className="metric-card glass-surface">
            <span className="metric-value">11</span>
            <span className="metric-label">Website decisions checked</span>
            <span className="metric-detail">One complete project taxonomy</span>
          </div>
          <div className="metric-card glass-surface">
            <span className="metric-value">
              45<span>+</span>
            </span>
            <span className="metric-label">Vague-term regex patterns</span>
            <span className="metric-detail">A deterministic second opinion</span>
          </div>
          <div className="metric-card glass-surface">
            <span className="metric-value">
              0<span className="metric-unit"> bytes</span>
            </span>
            <span className="metric-label">Stored · in-memory only</span>
            <span className="metric-detail">No account or saved history</span>
          </div>
        </motion.div>
        <a className="hero-scroll-cue" href="#features">
          <span>Explore the system</span>
          <ArrowDown size={14} aria-hidden="true" />
        </a>
      </section>
    </>
  );
}
