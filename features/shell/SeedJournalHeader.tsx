"use client";

import {
  ArrowLeftIcon,
  BookOpenTextIcon,
  GearSixIcon,
  SignOutIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import type { GardenWeather } from "@/features/reflection";
import { SeedJournalMark } from "@/features/brand/SeedJournalMark";
import "./shell.css";

export interface SeedJournalHeaderProps {
  onOpenArchive?: () => void;
  onOpenSettings?: () => void;
  onLock?: () => void;
  onBack?: () => void;
  compact?: boolean;
  weather?: GardenWeather;
  /** Companion or composer is covering the garden. Keep header out of tab order. */
  inert?: boolean;
}

export function SeedJournalHeader({
  onOpenArchive,
  onOpenSettings,
  onLock,
  onBack,
  compact = false,
  weather,
  inert = false,
}: SeedJournalHeaderProps) {
  return (
    <header
      className="sj-header"
      data-compact={compact || undefined}
      aria-hidden={inert || undefined}
      inert={inert || undefined}
    >
      <div className="sj-header__identity">
        {onBack ? (
          <button
            className="sj-icon-button"
            type="button"
            onClick={onBack}
            aria-label="Return to garden"
            title="Return to garden"
          >
            <ArrowLeftIcon aria-hidden />
          </button>
        ) : null}
        <Link className="sj-wordmark" href="/" aria-label="Seed Journal home">
          <SeedJournalMark size="sm" />
          <span>Seed Journal</span>
        </Link>
      </div>
      <div className="sj-header__end">
        {weather ? (
          <>
            <p
              className="sj-header__weather"
              data-weather={weather.kind}
              title={weather.description}
            >
              <span aria-hidden />
              <span className="sj-header__weather-label">{weather.label}</span>
            </p>
            <p className="sr-only">
              Garden weather: {weather.label}. {weather.description}
            </p>
          </>
        ) : null}
        {onOpenArchive || onLock || onOpenSettings ? (
          <nav className="sj-header__actions" aria-label="Journal controls">
            {onOpenArchive ? (
              <button
                className="sj-icon-button"
                type="button"
                onClick={onOpenArchive}
                aria-label="Open journal archive"
                title="Journal archive"
              >
                <BookOpenTextIcon aria-hidden />
              </button>
            ) : null}
            {onLock ? (
              <button
                className="sj-icon-button"
                type="button"
                onClick={onLock}
                aria-label="Sign out"
                title="Sign out"
              >
                <SignOutIcon aria-hidden />
              </button>
            ) : null}
            {onOpenSettings ? (
              <button
                className="sj-icon-button"
                type="button"
                onClick={onOpenSettings}
                aria-label="Open settings"
                title="Settings"
              >
                <GearSixIcon aria-hidden />
              </button>
            ) : null}
          </nav>
        ) : null}
      </div>
    </header>
  );
}
