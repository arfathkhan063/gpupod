import Image from "next/image";
import {
  ArrowUpRight, ArrowUp, ArrowsHorizontal, Buildings, Check, Clock, Cpu, CreditCard, Cube, Envelope,
  IdentificationCard, Infinity as Unlimited, Lightning, LockKey, MapPin, Phone, Receipt, Stop, TrendUp, X,
  Package, Scales, ImageSquare, Waveform,
} from "@phosphor-icons/react/dist/ssr";
import { siDocker, siJupyter, siMeta, siNvidia, siPytorch, siQwen } from "simple-icons";
import Experience from "@/components/Experience";
import GpuScene from "@/components/GpuScene";
import Configurator from "@/components/Configurator";
import CostCurve from "@/components/CostCurve";
import PixelRender from "@/components/PixelRender";
import IntroPixels from "@/components/IntroPixels";
import { APP_URL, company, compare, faq, features, finalCta, footer, gpus, hero, nav, products, useCases } from "@/content";

const LIVE = "https://gpupod.run"; // legal pages still live on the current site
const usd = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const from = Math.min(...products.items.map((p) => p.price)).toFixed(2);
const maxMem = Math.max(...gpus.items.map((g) => parseInt(g.memory)));

const featIcons = [Unlimited, LockKey, Lightning, Stop];
const rowIcons = [Receipt, Unlimited, LockKey, Cube, CreditCard];
const factIcons = [Buildings, IdentificationCard, MapPin, CreditCard];
const navIcons = [Package, Scales, Cpu, Buildings];

// What the products run (all named in the product list and FAQ); brand marks from simple-icons
type Mark = { name: string; path?: string; Icon?: typeof Cpu };
const MARKS: Mark[] = [
  { name: "Llama 3.1", path: siMeta.path },
  { name: "Qwen", path: siQwen.path },
  { name: "Stable Diffusion XL", Icon: ImageSquare },
  { name: "Whisper large-v3", Icon: Waveform },
  { name: "PyTorch", path: siPytorch.path },
  { name: "JupyterLab", path: siJupyter.path },
  { name: "Docker images", path: siDocker.path },
  { name: "NVIDIA GPUs", path: siNvidia.path },
];
const MarkRow = ({ hidden }: { hidden?: boolean }) => (
  <ul aria-hidden={hidden || undefined}>
    {MARKS.map(({ name, path, Icon }) => (
      <li key={name}>
        {path ? <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={path} /></svg> : Icon && <Icon weight="duotone" size={18} />}
        {name}
      </li>
    ))}
  </ul>
);

// Each use case runs one product for a set time: cost = hours × that product's live rate
const HOURS: Record<string, number> = { "Runs for a month": 720, "Runs for a day": 24, "Runs for 8 hours": 8 };
const ART = ["support", "shoot", "lab"];
const uses = useCases.items.map((u) => {
  const p = products.items.find((x) => u.stack.startsWith(x.name))!;
  const h = HOURS[u.duration];
  return { ...u, p, h, cost: h * p.price };
});

export default function Home() {
  return (
    <>
      <Experience />
      <GpuScene />

      <header className="nav">
        <a href="#top" className="logo" aria-label="GPUPod, back to top"><i />GPUPod</a>
        <nav className="nav-links" aria-label="Sections">
          {nav.links.map((l, i) => {
            const Icon = navIcons[i];
            return (
              <a key={l.href} href={l.href} className="chip" data-scramble>
                <Icon size={15} weight="duotone" /><span>{l.label}</span>
              </a>
            );
          })}
        </nav>
        <div className="nav-cta">
          <a href={nav.signIn.href} className="nav-sign">{nav.signIn.label}</a>
          <a href={nav.cta.href} className="btn btn-dark">{nav.cta.label}</a>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="hero" id="top">
          <PixelRender variant="hero" />
          <div className="hero-stage" aria-hidden="true">
            <i className="hero-shadow" />
            <span className="hero-boot"><i /><i /><i /> Starting the GPU</span>
            <span className="hero-hint"><ArrowsHorizontal size={14} /> Drag to spin</span>
          </div>
          <div className="hero-inner">
            <h1 className="hero-title" aria-label={hero.title.join(" ")}>
              <span className="hero-line" aria-hidden="true">
                <span className="pill pill-sm pill-lav"><span>Rent</span></span>
                <span className="pill pill-y"><span>the AI product,</span></span>
              </span>
              <span className="hero-line" aria-hidden="true">
                <span className="pill"><span>not the server.</span></span>
              </span>
            </h1>
          </div>
          <div className="hero-foot">
            <p>{hero.sub}</p>
            <div className="hero-act">
              <span className="hero-price">From ${from}/h<small>Billed per second · by Deepsoch AI</small></span>
              <a href={nav.cta.href} className="btn btn-dark btn-lg">{nav.cta.label} <ArrowUpRight size={18} /></a>
            </div>
          </div>
          <div className="hero-logos">
            <p>Runs the open models and tools you know</p>
            <div className="marquee"><MarkRow /><MarkRow hidden /></div>
          </div>
        </section>

        {/* Dark statement, GPU turns beside it */}
        <section className="intro" data-dark>
          <div className="intro-sticky">
            <div className="intro-main">
              <p className="intro-statement">{compare.sub}</p>
              <IntroPixels />
            </div>
            <div className="intro-feats">
              {features.map((f, i) => {
                const Icon = featIcons[i];
                return (
                  <div key={f.title}>
                    <Icon weight="duotone" size={22} className="ico" />
                    <h3>{f.title}</h3>
                    <p>{f.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Compare: cost curve + versus panel */}
        <section className="cmp wrap" id="compare">
          <div className="cmp-top">
            <h2 className="serif-xl" data-split>
              <span>Why rent</span>
              <span className="in-1">instead of paying</span>
              <span className="in-2">per token</span>
            </h2>
            <CostCurve />
          </div>

          <div className="vs">
            <div className="vs-col vs-was">
              <p className="vs-head"><TrendUp weight="duotone" size={18} /> {compare.columns[0]}</p>
              {compare.rows.map((r, i) => {
                const Icon = rowIcons[i];
                return (
                  <div key={r.label} className="vs-row">
                    <span className="vs-k"><Icon weight="duotone" size={16} /> {r.label}</span>
                    <span className="vs-v"><X size={16} className="vs-mark" /><s>{r.perToken}</s></span>
                  </div>
                );
              })}
            </div>
            <div className="vs-col vs-now">
              <p className="vs-head"><i className="dot" /> {compare.columns[1]}</p>
              {compare.rows.map((r, i) => {
                const Icon = rowIcons[i];
                return (
                  <div key={r.label} className="vs-row">
                    <span className="vs-k"><Icon weight="duotone" size={16} /> {r.label}</span>
                    <span className="vs-v"><Check size={16} weight="bold" className="vs-mark" />{r.rented}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Products: list left, sticky card right */}
        <section className="prods wrap" id="products">
          <div className="sec-head">
            <h2 className="pix-h" data-split>{products.title}</h2>
            <p>{products.sub}</p>
          </div>
          <div className="prods-body">
            <div>
              <ul className="plist" data-fade>
                {products.items.map((p, i) => (
                  <li key={p.name}>
                    <a href={APP_URL} data-i={i} className={i === 0 ? "on" : undefined}>
                      <span className="p-idx">{String(i + 1).padStart(2, "0")}</span>
                      <span className="p-name">{p.name}</span>
                      <span className="p-tag">{p.tagline}</span>
                      <span className="p-price">${p.price.toFixed(2)}<small>/h</small></span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="plist-foot"><i /> Unlimited usage on every product</p>
            </div>
            <aside className="pcards" aria-hidden="true">
              <PixelRender variant="card" />
              {products.items.map((p, i) => (
                <div key={p.name} className={`pcard${i === 0 ? " on" : ""}`}>
                  <div className="pcard-top">
                    <span className="pcard-chip"><Cpu weight="duotone" size={14} /> {p.gpu}</span>
                    <span className="pcard-live"><i /> Ready in about a minute</span>
                  </div>
                  <p className="pcard-name">{p.name}</p>
                  <p className="pcard-price"><b>${p.price.toFixed(2)}</b><small>per hour, before GST</small></p>
                  <ul className="pcard-spec">
                    <li><Cube weight="duotone" size={16} /> {p.model}</li>
                    <li><Lightning weight="duotone" size={16} /> {p.youGet ?? p.tagline}</li>
                    <li><Unlimited weight="duotone" size={16} /> Unlimited usage</li>
                    <li><LockKey weight="duotone" size={16} /> 1 × GPU, only yours</li>
                  </ul>
                  <span className="pcard-cta">{p.cta ?? `Rent ${p.name.toLowerCase()}`} <ArrowUpRight size={16} /></span>
                </div>
              ))}
            </aside>
          </div>
        </section>

        {/* Configurator */}
        <section className="rent" id="rent" data-dark>
          <div className="wrap">
            <h2 className="pix-h" data-split>How long do you want to rent it?</h2>
            <Configurator />
          </div>
        </section>

        {/* Who rents what */}
        <section className="uses">
          <div className="uses-sticky">
            <div className="uses-head wrap">
              <h2 className="pix-h" data-split>{useCases.title}</h2>
              <p className="uses-count" aria-hidden="true"><b className="uses-n">01</b> / 0{uses.length}</p>
            </div>
            <div className="uses-view">
              <div className="uses-track">
                {uses.map((u, i) => (
                  <article key={u.title} className={`use use-${i}`}>
                    <div className="use-text">
                      <p className="use-dur"><Clock weight="duotone" size={18} /> {u.duration}</p>
                      <h3>{u.title}</h3>
                      <p>{u.body}</p>
                      <ul className="use-chips">
                        <li><Cube weight="duotone" size={14} /> {u.p.name}</li>
                        <li><Cpu weight="duotone" size={14} /> {u.p.gpu}</li>
                        <li><Unlimited weight="duotone" size={14} /> Unlimited use</li>
                      </ul>
                      <dl className="use-bill">
                        <div><dt>Hours</dt><dd>{u.h}</dd></div>
                        <div><dt>Rate</dt><dd>{usd(u.p.price)}/h</dd></div>
                        <div><dt>Before GST</dt><dd><b>{usd(u.cost)}</b></dd></div>
                      </dl>
                    </div>
                    <div className="use-art">
                      <Image src={`/illustrations/${ART[i]}.svg`} alt="" width={800} height={460} unoptimized />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* GPUs */}
        <section className="gpus" id="gpus" data-dark>
          <div className="wrap gpus-grid">
            <div className="gpus-head">
              <h2 className="serif-xl" data-split>{gpus.title}</h2>
              <p>{gpus.sub}</p>
              <a href={APP_URL} className="btn btn-light">{gpus.cta} <ArrowUpRight size={16} /></a>
            </div>
            <ul className="gpus-list">
              <li className="gpus-th" aria-hidden="true"><span>GPU</span><span>Best for</span><span>Memory</span><span>From</span></li>
              {gpus.items.map((g) => (
                <li key={g.name}>
                  <a href={APP_URL}>
                    <span className="g-name">{g.name}</span>
                    <span className="g-use">{g.use}</span>
                    <span className="g-mem" aria-label={`Memory ${g.memory}`}>
                      <span className="g-bar"><i style={{ width: `${(parseInt(g.memory) / maxMem) * 100}%` }} /></span>
                      <em>{g.memory}</em>
                    </span>
                    <span className="g-price">${g.price.toFixed(2)}/h</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Company */}
        <section className="company wrap" id="company">
          <div className="company-copy">
            <h2 className="serif-xl" data-split>{company.title}</h2>
            <p className="lead">{company.sub}</p>
          </div>
          {/* The facts as the slip a customer actually receives: a GST tax invoice header */}
          <div className="invoice" data-fade>
            <div className="inv-head"><span>Tax invoice</span><span>GST</span></div>
            <p className="inv-seller"><Buildings weight="duotone" size={20} /> {company.facts[0].value}</p>
            <dl>
              {company.facts.slice(1).map((f, i) => {
                const Icon = factIcons[i + 1];
                return <div key={f.label}><dt><Icon weight="duotone" size={16} /> {f.label}</dt><dd>{f.value}</dd></div>;
              })}
            </dl>
            <p className="inv-foot">Issued with every top-up</p>
          </div>
        </section>

        {/* FAQ */}
        <section className="faq wrap" id="faq">
          <h2 className="pix-h" data-split>Questions</h2>
          <div className="faq-list" data-fade>
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}<i aria-hidden="true" /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Closing call to action */}
        <section className="wrap end">
          <div className="cta-band" data-dark>
            <PixelRender variant="band" />
            <div>
              <h2 className="pix-h" data-split>{finalCta.title}</h2>
              <p>{finalCta.sub}</p>
            </div>
            <div className="cta-acts">
              <a href={APP_URL} className="btn btn-light btn-lg">{finalCta.cta} <ArrowUpRight size={18} /></a>
              <a href="#rent" className="cta-link">Work out the cost first</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="foot wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <a href="#top" className="logo"><i />GPUPod</a>
            <p>AI products on a GPU only you use. Built and operated by {company.facts[0].value}.</p>
          </div>
          <nav aria-label="Product">
            <p className="foot-h">Product</p>
            <a href="#products">Products</a>
            <a href="#rent">Cost calculator</a>
            <a href="#gpus">GPUs</a>
            <a href="#compare">Why rent</a>
          </nav>
          <nav aria-label="Company">
            <p className="foot-h">Company</p>
            <a href="#company">About</a>
            <a href="#faq">FAQ</a>
            <a href={nav.signIn.href}>{nav.signIn.label}</a>
          </nav>
          <nav aria-label="Legal">
            <p className="foot-h">Legal</p>
            {footer.links.map((l) => <a key={l.href} href={LIVE + l.href}>{l.label}</a>)}
          </nav>
          <div className="foot-contact">
            <p className="foot-h">Contact</p>
            <a href={`mailto:${footer.email}`}><Envelope weight="duotone" size={16} /> {footer.email}</a>
            <a href={`tel:${footer.phone}`}><Phone weight="duotone" size={16} /> {footer.phone}</a>
            <p><MapPin weight="duotone" size={16} /> <span>{footer.address.split(" · ")[0]}</span></p>
          </div>
        </div>
        <div className="foot-bar">
          <p>{footer.copyright}</p>
          <p>GSTIN {company.facts[1].value} · {company.facts[3].value}</p>
          <a href="#top" className="foot-top">Back to top <ArrowUp size={14} /></a>
        </div>
      </footer>
    </>
  );
}
