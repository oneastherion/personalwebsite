import {
  hero,
  hall,
  firstLight,
  thinAir,
  orbit,
  patches,
  deepSpace,
  arsenal,
  site,
  sections,
} from "../content.js";
import { Sky, Cluster, Rail, Ctas } from "./Chrome.jsx";
import { PatchProvider, Patch } from "./Patches.jsx";
import NAME from "../motion/namePaths.json";

function Role({ org, role, place, dates, contract }) {
  return (
    <dl className="role">
      <div>
        <dt className="vh">Employer</dt>
        <dd className="role__org">{org}</dd>
      </div>
      <div>
        <dt className="vh">Role</dt>
        <dd className="role__title">{role}</dd>
      </div>
      {contract && (
        <div>
          <dt className="vh">Contract</dt>
          <dd>{contract}</dd>
        </div>
      )}
      <div>
        <dt className="vh">Dates</dt>
        <dd className="mono">{dates}</dd>
      </div>
      {place && (
        <div>
          <dt className="vh">Location</dt>
          <dd>{place}</dd>
        </div>
      )}
    </dl>
  );
}

function HallEntry({ e }) {
  const when = [e.dates, e.place].filter(Boolean).join(", ");
  return (
    <article className="entry">
      <h3 className="entry__org">{e.org}</h3>
      <p className="entry__role">{e.role}</p>
      {when && <p className="mono entry__dates">{when}</p>}
      {e.text && <p>{e.text}</p>}
    </article>
  );
}

// The name as outlines from the display face (Big Shoulders Display Black), so the camera can fly into the A.
const NAME_GAP = NAME.em * 0.86;
const NAME_W = Math.max(NAME.lines[0].width, NAME.lines[1].width);
const NAME_VIEWBOX = `${-NAME_W / 2 - 40} ${-NAME.cap - 60} ${NAME_W + 80} ${NAME.cap + NAME_GAP + 120}`;

function Name() {
  const [l1, l2] = NAME.lines;
  return (
    <svg
      className="intro-name"
      viewBox={NAME_VIEWBOX}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <g>
        <path d={l1.d} transform={`translate(${-l1.width / 2} 0)`} />
        <path d={l2.d} transform={`translate(${-l2.width / 2} ${NAME_GAP})`} />
      </g>
    </svg>
  );
}

function Stage() {
  return (
    <div className="stage" aria-hidden="true">
      <canvas className="scene-canvas" />
      <canvas className="particles" />
      <div className="stage__shade" />
      <Name />
    </div>
  );
}

function SceneStill({ id }) {
  return (
    <img
      className="scene-still"
      src={`/scenes/${id}.webp`}
      width="2048"
      height="1152"
      alt=""
      loading="lazy"
    />
  );
}

export default function HomePage() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Sky />
      <Cluster />
      <Rail />
      <PatchProvider>
        <main id="main" tabIndex={-1}>
          <div className="track">
            <Stage />

            <section
              id="top"
              className="hero env-forge"
              aria-labelledby="name-h"
            >
              <div className="copy copy--hero">
                <p className="kicker mono">{site.location}</p>
                <h1 id="name-h" className="vh">
                  {site.name}
                </h1>
                <p className="tagline">{hero.tagline}</p>
                <p className="oath">{hero.oath}</p>
                <p className="lead">{hero.lead}</p>
                <p className="sub">{hero.sub}</p>
                <Ctas />
                <p className="vh">{hero.image}</p>
              </div>
            </section>

            <section
              id="chronicle"
              className="chapter env-forge"
              aria-labelledby="chronicle-h"
            >
              <SceneStill id="chronicle" />
              <div className="copy surface surface--scroll">
                <div className="surface__scroll">
                  <div className="surface__flow">
                    <p className="chapter__index mono" aria-hidden="true">
                      01 / 05
                    </p>
                    <h2 id="chronicle-h" className="chapter__title">
                      {sections.chronicle.title}
                    </h2>
                    <div className="story">
                      {hall.story.map((p) => (
                        <p key={p}>{p}</p>
                      ))}
                    </div>
                    <div className="record">
                      {hall.entries.map((e) => (
                        <HallEntry key={e.org} e={e} />
                      ))}
                    </div>
                    <p className="surface__end" aria-hidden="true">
                      ❦
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <section
              id="arsenal"
              className="chapter env-dawn"
              aria-labelledby="arsenal-h"
            >
              <SceneStill id="arsenal" />
              <div className="copy surface surface--book">
                <div className="book__source">
                  <p className="chapter__index mono" aria-hidden="true">
                    02 / 05
                  </p>
                  <div className="book__title">
                    <h2 id="arsenal-h" className="chapter__title">
                      {sections.arsenal.title}
                    </h2>
                    <p className="chapter__sub">{sections.arsenal.sub}</p>
                  </div>
                  {arsenal.groups.map((g) => (
                    <div className="skillset" key={g.group}>
                      <h3 className="skillset__h">{g.group}</h3>
                      <ul className="skillset__list">
                        {g.items.map((i) => (
                          <li key={i}>{i}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section
              id="campaigns"
              className="chapter env-atmosphere"
              aria-labelledby="campaigns-h"
            >
              <SceneStill id="campaigns" />
              <div className="copy copy--wide surface surface--screen">
                <div className="surface__scroll">
                  <div className="surface__flow">
                    <p className="chapter__index mono" aria-hidden="true">
                      03 / 05
                    </p>
                    <h2 id="campaigns-h" className="chapter__title">
                      {sections.campaigns.title}
                    </h2>
                    <p className="chapter__sub">{sections.campaigns.sub}</p>
                    <div className="campaign">
                      <h3 className="entry__org">{firstLight.org}</h3>
                      <p className="mono campaign__role">
                        {firstLight.role}, {firstLight.dates}
                      </p>
                      <div className="prose">
                        {firstLight.paragraphs.map((p) => (
                          <p key={p}>{p}</p>
                        ))}
                        <p className="tools">{firstLight.tools}</p>
                      </div>
                      <div className="patches patches--role">
                        <Patch
                          patch={patches.utsw}
                          preset="ascent"
                          theme="monitor"
                        />
                      </div>
                    </div>
                    <div className="campaign">
                      <h3 className="entry__org">{thinAir.org}</h3>
                      <p className="mono campaign__role">
                        {thinAir.role}. {thinAir.contract}. {thinAir.dates}
                      </p>
                      <div className="prose">
                        {thinAir.paragraphs.map((p) => (
                          <p key={p}>{p}</p>
                        ))}
                        <p className="tools">{thinAir.tools}</p>
                      </div>
                      <div className="patches patches--role">
                        <Patch
                          patch={patches.abbott}
                          preset="ascent"
                          theme="monitor"
                        />
                      </div>
                    </div>
                    <h3 className="projects__h">Projects</h3>
                    <div className="patches patches--projects">
                      <Patch
                        patch={patches.thermal}
                        preset="ascent"
                        theme="monitor"
                      />
                      <Patch
                        patch={patches.cnn}
                        preset="ascent"
                        theme="monitor"
                      />
                      <Patch
                        patch={patches.wavy}
                        preset="ascent"
                        theme="monitor"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              id="astherion"
              className="chapter env-orbit"
              aria-labelledby="astherion-h"
            >
              <SceneStill id="astherion" />
              <div className="copy copy--wide surface surface--hud">
                <div className="surface__scroll">
                  <div className="surface__flow">
                    <p className="chapter__index mono" aria-hidden="true">
                      04 / 05
                    </p>
                    <h2 id="astherion-h" className="chapter__title">
                      {sections.astherion.title}
                    </h2>
                    <Role
                      org={orbit.org}
                      role={orbit.role}
                      dates={`${orbit.dates}. ${orbit.note}`}
                    />
                    <div className="prose">
                      <p>{orbit.lead}</p>
                      <ul className="outcomes">
                        {orbit.outcomes.map((o) => (
                          <li key={o}>{o}</li>
                        ))}
                      </ul>
                      <p>
                        <a className="btn" href={orbit.buildLog.href}>
                          {orbit.buildLog.label}
                        </a>
                      </p>
                    </div>
                    <div className="patches">
                      <Patch
                        patch={patches.astherion}
                        preset="orbit"
                        theme="hud"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section
              id="frontier"
              className="chapter env-deep"
              aria-labelledby="frontier-h"
            >
              <div className="copy copy--wide surface surface--void">
                <div className="surface__scroll">
                  <div className="surface__flow">
                    <p className="chapter__index mono" aria-hidden="true">
                      05 / 05
                    </p>
                    <h2 id="frontier-h" className="chapter__title">
                      {sections.frontier.title}
                    </h2>
                    <p className="lead lead--big">{deepSpace.line}</p>
                    <div id="contact" className="contact">
                      <p>
                        <a className="mail" href={`mailto:${site.email}`}>
                          {site.email}
                        </a>
                      </p>
                      <Ctas />
                      <p className="loc">{site.location}</p>
                    </div>
                    <footer className="foot">
                      <p>{deepSpace.footer}</p>
                    </footer>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>
      </PatchProvider>
    </>
  );
}
