"use client";

/**
 * V6b: Build's first visit (docs/repositioning/d1-publication/v6/V6.0.md, section 3.1). The stage shows what the project
 * can start from, before anything is kept: the design system's examples as a gallery, the outlines written for it, and,
 * with a model, Describe a screen. The toolbar's title is the project's name.
 *
 * An example opens as an example: read-only, never as a draft, and nothing is built (section 4). An outline opens on the
 * stage for the designer to edit. The guided first build starts here and runs inside New….
 */
import { useId } from "react";
import type { JourneyStarter } from "../build-starters";
import { LazyThumb } from "./canvas";
import type { Screen } from "./screens";

export interface HomeProps {
  system: string;
  examples: Screen[];
  /** Examples the design system has and Composer can't draw now: named, never offered. */
  unavailable: { names: string[]; casualties: string[] };
  subtitle: (screen: Screen) => string;
  registryId: string | undefined;
  journeys: JourneyStarter[];
  makesDrafts: boolean;
  canTour: boolean;
  onOpenExample: (id: string) => void;
  onJourney: (journey: JourneyStarter) => void;
  onDescribe: () => void;
  onOutline: () => void;
  onTour: () => void;
}

export function Home(props: HomeProps) {
  const ids = useId();
  const { system } = props;
  return (
    <div className="bw-home" data-testid="bw-home">
      <section className="bw-home__section" aria-labelledby={`${ids}-ex`}>
        <div className="bw-home__head">
          <h2 className="bw-home__h" id={`${ids}-ex`}>
            Start with {system}’s examples
          </h2>
          {props.canTour && (
            <button type="button" className="sh-btn sh-btn--quiet" onClick={props.onTour} data-testid="build-tour-start">
              Walk me through a first build
            </button>
          )}
        </div>
        <p className="bw-home__sub">
          Each one passes {system}’s checks and is drawn with its components, or as a wireframe where Composer can’t draw them yet; the picture says so. Open one to use it in a journey as it is, or make your own copy to change.
        </p>
        <ul className="bw-gallery" data-testid="build-starters">
          {props.examples.map((s) => (
            <li key={s.id} className="bw-gcard" data-starter={s.id}>
              <LazyThumb drawn={s.drawn} registryId={props.registryId} tag testId={`starter-thumb-${s.id}`} />
              <span className="bw-gcard__body">
                <button type="button" className="bw-gcard__go" onClick={() => props.onOpenExample(s.id)} aria-label={`Open the example ${s.name}`} data-testid={`starter-${s.id}`}>
                  {s.name}
                </button>
                <span className="bw-gcard__meta">{props.subtitle(s)}</span>
              </span>
            </li>
          ))}
        </ul>
        {props.unavailable.names.length > 0 && (
          <p className="bw-home__sub bw-home__unavailable" data-testid="build-starters-unavailable">
            Not offered here: {props.unavailable.names.join(", ")}.{" "}
            {props.unavailable.casualties.length > 0
              ? `${props.unavailable.names.length === 1 ? "It uses" : "They use"} components Composer can’t draw yet (${props.unavailable.casualties.join(", ")}).`
              : `Composer can’t draw ${props.unavailable.names.length === 1 ? "it" : "them"} yet.`}
          </p>
        )}
      </section>

      {props.makesDrafts && (
        <section className="bw-home__section bw-home__describe" aria-labelledby={`${ids}-ds`} data-testid="bw-home-describe">
          <h2 className="bw-home__h" id={`${ids}-ds`}>
            Describe a screen
          </h2>
          <p className="bw-home__sub">Say what it is for, in your own words. A draft is made from {system}’s components and checked before you keep it.</p>
          <button type="button" className="sh-btn sh-btn--primary" onClick={props.onDescribe} data-testid="bw-home-describe-open">
            Describe a screen…
          </button>
        </section>
      )}

      <section className="bw-home__section" aria-labelledby={`${ids}-jr`} data-testid="bw-home-outline">
        <div className="bw-home__head">
          <h2 className="bw-home__h" id={`${ids}-jr`}>
            Outline a journey
          </h2>
          <button type="button" className="sh-btn sh-btn--quiet" onClick={props.onOutline} data-testid="bw-home-outline-open">
            Outline your own…
          </button>
        </div>
        <p className="bw-home__sub">
          Several screens in order. You edit the outline first.{" "}
          {props.makesDrafts ? "Then each step is drafted." : `With no model, each step is given the ${system} example closest to it, or waits for one.`}
        </p>
        {props.journeys.length > 0 && (
          <ul className="bw-gallery bw-gallery--journeys">
            {props.journeys.map((j) => (
              <li key={j.id} className="bw-gcard bw-gcard--journey">
                <span className="bw-gcard__body">
                  <button type="button" className="bw-gcard__go" onClick={() => props.onJourney(j)} aria-label={`Outline the journey: ${j.name}`} data-testid={`bw-home-journey-${j.id}`}>
                    {j.name}
                  </button>
                  <span className="bw-gcard__meta">{j.summary}</span>
                  <ol className="bw-trail" aria-label="Steps">
                    {j.steps.map((s) => (
                      <li key={s.title}>{s.title}</li>
                    ))}
                  </ol>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
