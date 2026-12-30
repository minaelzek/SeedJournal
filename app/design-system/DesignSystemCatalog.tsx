"use client";

import { GearSixIcon } from "@phosphor-icons/react";
import { useState } from "react";
import {
  Button,
  Card,
  Chip,
  IconButton,
  Input,
  Sheet,
  TextArea,
} from "@/features/ui";
import "./design-system.css";

const SWATCHES = [
  ["surface", "var(--color-background)"],
  ["surface-raised", "var(--color-surface-raised)"],
  ["on-surface", "var(--color-on-surface)"],
  ["primary", "var(--color-primary)"],
  ["on-primary", "var(--color-on-primary)"],
  ["accent", "var(--color-accent)"],
  ["success", "var(--color-success)"],
  ["warning", "var(--color-warning)"],
  ["danger", "var(--color-danger)"],
  ["focus", "var(--color-focus)"],
] as const;

export function DesignSystemCatalog() {
  const [chipOn, setChipOn] = useState(true);
  const [iconOn, setIconOn] = useState(false);

  return (
    <div className="sj-ds">
      <div className="sj-ds__shell">
        <header>
          <p className="sj-eyebrow">Development catalogue</p>
          <h1 className="sj-type-title-1">Seed Journal design system</h1>
          <p className="sj-ds__lede sj-type-body">
            Tokens, type roles, and shared primitives. This route is unavailable
            in production.
          </p>
        </header>

        <section aria-labelledby="sj-ds-colour">
          <h2 id="sj-ds-colour" className="sj-type-title-2">
            Colour
          </h2>
          <div className="sj-ds__swatches">
            {SWATCHES.map(([name, value]) => (
              <div className="sj-ds__swatch" key={name}>
                <div className="sj-ds__chip" style={{ background: value }} />
                <span className="sj-type-caption">{name}</span>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="sj-ds-type">
          <h2 id="sj-ds-type" className="sj-type-title-2">
            Typography
          </h2>
          <p className="sj-type-display">Display</p>
          <p className="sj-type-title-1">Title 1</p>
          <p className="sj-type-title-2">Title 2</p>
          <p className="sj-type-title-3">Title 3</p>
          <p className="sj-type-headline">Headline</p>
          <p className="sj-type-body">
            Body copy sits on a 24px line and a measure of about 68 characters so
            a journal page stays readable without stretching across the garden.
          </p>
          <p className="sj-type-callout">Callout</p>
          <p className="sj-type-footnote">Footnote</p>
          <p className="sj-type-caption">Caption · 12 March 2026</p>
        </section>

        <section aria-labelledby="sj-ds-button">
          <h2 id="sj-ds-button" className="sj-type-title-2">
            Button
          </h2>
          <div className="sj-ds__row">
            <Button variant="primary">Primary</Button>
            <Button>Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="primary" size="lg">
              Large
            </Button>
            <Button disabled>Disabled</Button>
            <Button variant="primary" loading>
              Saving
            </Button>
            <Button selected>Selected</Button>
          </div>
        </section>

        <section aria-labelledby="sj-ds-chip">
          <h2 id="sj-ds-chip" className="sj-type-title-2">
            Chip
          </h2>
          <div className="sj-ds__row">
            <Chip selected={chipOn} onClick={() => setChipOn((value) => !value)}>
              On this day
            </Chip>
            <Chip>Feeling</Chip>
            <Chip disabled>Disabled</Chip>
          </div>
        </section>

        <section aria-labelledby="sj-ds-input">
          <h2 id="sj-ds-input" className="sj-type-title-2">
            Input
          </h2>
          <div className="sj-ds__stack">
            <Input aria-label="Search pages" placeholder="Search pages" />
            <Input aria-label="Invalid field" invalid defaultValue="Too short" />
            <Input aria-label="Disabled field" disabled defaultValue="Locked" />
            <TextArea aria-label="Journal body" placeholder="Write a page" />
          </div>
        </section>

        <section aria-labelledby="sj-ds-card">
          <h2 id="sj-ds-card" className="sj-type-title-2">
            Card and sheet
          </h2>
          <Card>
            <h3 className="sj-type-title-3">Raised card</h3>
            <p className="sj-type-footnote">
              Symmetric padding, one surface radius, elevation 2.
            </p>
          </Card>
          <Card glass quiet>
            <h3 className="sj-type-title-3">Glass card</h3>
            <p className="sj-type-footnote">Quiet elevation for garden chrome.</p>
          </Card>
          <Sheet dialog>
            <h3 className="sj-type-title-3">Sheet</h3>
            <p className="sj-type-footnote">Elevation 3 for dialogs and drawers.</p>
          </Sheet>
        </section>

        <section aria-labelledby="sj-ds-icon">
          <h2 id="sj-ds-icon" className="sj-type-title-2">
            Icon button
          </h2>
          <div className="sj-ds__row">
            <IconButton label="Settings">
              <GearSixIcon aria-hidden weight="regular" />
            </IconButton>
            <IconButton
              label="Selected settings"
              selected={iconOn}
              onClick={() => setIconOn((value) => !value)}
            >
              <GearSixIcon aria-hidden weight="regular" />
            </IconButton>
            <IconButton label="Disabled settings" disabled>
              <GearSixIcon aria-hidden weight="regular" />
            </IconButton>
          </div>
        </section>
      </div>
    </div>
  );
}
