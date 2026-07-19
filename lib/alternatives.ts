/**
 * lib/alternatives.ts
 *
 * Single source of truth for the /alternatives SEO/GEO hub and its per-competitor
 * pages (/alternatives/[slug]). Both the hub grid and each dynamic page render
 * from this array, and app/sitemap.ts enumerates it — so a competitor added here
 * automatically gets a page, a hub card, and a sitemap entry with no other edits.
 *
 * EDITORIAL RULE (fair & factual): competitor descriptions stick to widely-known
 * category positioning — never invented pricing, feature lists, or disparagement.
 * Differentiation is expressed through Lateron's own verifiable facts (text→UI,
 * 4 variations per prompt, iOS/Android/web outputs, PNG/SVG/PDF export, $9/$30
 * plans, commercial rights). This keeps the pages honest and avoids
 * false-advertising / comparative-claim risk. Update competitor copy only with
 * facts that are safe to assert without a live pricing/feature check.
 */

export type AlternativeCategory =
  | "AI image generator"
  | "Graphic design platform"
  | "Professional design tool"
  | "Website builder"
  | "Logo & brand maker"
  | "AI UI / deck generator";

export interface Alternative {
  /** URL segment: /alternatives/<slug> */
  slug: string;
  /** Display name of the competitor. */
  name: string;
  /** Category bucket, shown as a tag and used to group the hub grid. */
  category: AlternativeCategory;
  /**
   * Primary target query for this page's <title>/<h1>, e.g.
   * "Canva alternative". Kept explicit so the intent is auditable.
   */
  keyword: string;
  /**
   * One-line, fair summary of what the competitor is known for. Category-level
   * facts only — nothing that needs a live feature/pricing check.
   */
  theyDo: string;
  /**
   * The honest distinction: what Lateron does that this tool isn't built for.
   * Framed around Lateron's real capabilities, not the competitor's gaps.
   * Kept to ~1-2 sentences: this is the hub-card blurb.
   */
  distinction: string;
  /** Who is genuinely better served by the competitor (fairness / trust). */
  betterWithThem: string;
  /**
   * A front-loaded, self-contained answer (~130-160 words) rendered near the
   * top of the competitor page. Written in a plain human voice — this is the
   * passage AI-search engines are most likely to extract and cite, and the
   * unique length that keeps each page from reading as a templated doorway.
   * Optional so entries can be authored incrementally; pages fall back to
   * `distinction` until this is filled in.
   */
  citableAnswer?: string;
}

/**
 * The 24 competitors requested for the hub. Ordered loosely by category so the
 * hub grid reads coherently; the map/generateStaticParams don't depend on order.
 */
export const ALTERNATIVES: Alternative[] = [
  // ── AI image generators ──────────────────────────────────────────────
  {
    slug: "midjourney",
    name: "Midjourney",
    category: "AI image generator",
    keyword: "Midjourney alternative",
    theyDo:
      "Midjourney is known for turning text prompts into striking, painterly images. People reach for it when they want art, mood boards, or a distinctive visual style.",
    distinction:
      "Lateron gives you an actual interface instead of a picture of one. Ask for a screen and you get a laid-out design with real type scale, spacing, and components, and you can keep refining it with follow-up prompts.",
    betterWithThem:
      "If what you need is concept art, illustration, or mood imagery, Midjourney is the better tool and it isn't close.",
    citableAnswer:
      "It depends on what you're actually trying to make. Midjourney is an art model. If you type a prompt into it hoping for an app screen, you tend to get a beautiful image that looks like a screen but can't be used as one, the text is fake, the spacing is off, and the layout won't hold up. Lateron is built for the opposite job. You describe the screen you want, say a checkout flow or a settings page, and it returns a full mockup laid out with a real type scale, consistent spacing, and components that follow mobile, web, or dashboard conventions. Don't love the first pass? Refine it with a follow-up prompt, then download it as a PNG. So for interface work, Lateron is the closer fit. For everything Midjourney is famous for, illustration, textures, and mood, keep using Midjourney.",
  },
  {
    slug: "dall-e",
    name: "DALL·E",
    category: "AI image generator",
    keyword: "DALL·E alternative",
    theyDo:
      "DALL·E turns a text prompt into an image. It's a general-purpose model, good for illustrations, stock-style visuals, and creative one-offs.",
    distinction:
      "Lateron is tuned for one thing: product screens. It reads your prompt for layout, color, and platform conventions and returns a mockup you can actually design from, then refine with more prompts.",
    betterWithThem:
      "For photos, art, or illustration, a general image model like DALL·E is the right call.",
    citableAnswer:
      "DALL·E is a general image model, so it will happily draw you almost anything, including something that resembles an app screen. The problem shows up when you need that screen to be usable: the labels turn into gibberish, the spacing is arbitrary, and the layout doesn't follow how a real interface is built. Lateron is narrower on purpose. You tell it the screen you're after, like a signup page or a mobile home feed, and it generates a high-fidelity mockup with a coherent type scale, real components, and layout that fits mobile, web, or dashboard conventions. If it's not quite right, you send a follow-up prompt to adjust it, then download the result as a PNG. Reach for DALL·E when you want a picture; reach for Lateron when you're designing an interface.",
  },
  {
    slug: "adobe-firefly",
    name: "Adobe Firefly",
    category: "AI image generator",
    keyword: "Adobe Firefly alternative",
    theyDo:
      "Adobe Firefly generates images and creative effects, and it's built right into Photoshop, Illustrator, and the rest of the Adobe apps.",
    distinction:
      "Lateron isn't about image effects. It's about the screen itself: describe an interface and you get a high-fidelity mockup, refine it with follow-up prompts, and download it as a PNG. Plans start at $9/month.",
    betterWithThem:
      "If you live in Photoshop and Illustrator and you want generative fills and effects, Firefly's Adobe integration is hard to beat.",
    citableAnswer:
      "Firefly is a creative-imaging tool. Its sweet spot is generative fill, text effects, and imagery you drop into a larger Adobe workflow, not laying out a working app screen. Lateron does the interface part. You describe what you're building, say a dashboard or an onboarding flow, and it generates a high-fidelity mockup with real components, a consistent type scale, and layout that matches mobile, web, or dashboard conventions. You refine it by prompting again, and download the result as a PNG. Pricing is straightforward: Pro is $9/month for 50 generations, Ultimate is $30/month for 200, with each edit costing half a credit. If your work already runs through Adobe and you mostly need image effects, stay with Firefly. If you're designing product screens from a description, Lateron is the more direct path.",
  },
  {
    slug: "leonardo-ai",
    name: "Leonardo AI",
    category: "AI image generator",
    keyword: "Leonardo AI alternative",
    theyDo:
      "Leonardo AI is popular for game assets, character art, and stylized illustration. It gives you a lot of control over look and style, which is why game and art teams like it.",
    distinction:
      "Lateron makes product screens, not art assets. You describe an interface and get back a laid-out mockup with real components and spacing, then download it as a PNG.",
    betterWithThem:
      "For game art, characters, and textured illustration, Leonardo is built for exactly that. Lateron won't compete with it there.",
    citableAnswer:
      "Leonardo and Lateron both generate from prompts, but they aim at different things. Leonardo is an art and asset tool, great for characters, game art, and stylized illustration. Lateron is an AI design agent for interfaces: describe a screen, like a music player or a signup flow, and it generates one high-fidelity mockup laid out to mobile, web, or dashboard conventions, with a real type scale and components rather than a painted picture. You refine it by prompting again, and download the result as a PNG. Pricing is $9/month for 50 generations on Pro, or $30/month for 200 on Ultimate. If you need illustration or game assets, use Leonardo. If you're designing the screens of a product, Lateron is the tool built for that job.",
  },

  // ── Graphic design platforms ─────────────────────────────────────────
  {
    slug: "canva",
    name: "Canva",
    category: "Graphic design platform",
    keyword: "Canva alternative",
    theyDo:
      "Canva is the go-to for social posts, presentations, and marketing graphics. You pick a template and drag things around, and its library is enormous.",
    distinction:
      "Canva starts you on a template and leaves the layout to you. Lateron starts from a sentence: describe the screen and it generates a high-fidelity product mockup laid out for you, which you can download as a PNG.",
    betterWithThem:
      "For social graphics, flyers, and print, Canva's template library is the better starting point. Lateron is aimed at product UI, not marketing collateral.",
    citableAnswer:
      "Canva and Lateron solve different problems. Canva is a template-driven graphic design tool, best for social media, presentations, and print collateral where you arrange elements on a canvas yourself. Lateron is an AI design agent for product interfaces: you describe a screen, like a landing page or an app dashboard, and it generates a high-fidelity mockup with a proper type scale, spacing, and the components that screen would really have, following mobile, web, or dashboard conventions. You keep refining by prompting, and export the result as a PNG. Plans are $9/month for 50 generations, or $30/month for 200. So if you're making a poster or an Instagram post, Canva is the better fit. If you're designing the screens of an app or website and want a strong first draft in seconds, that's what Lateron is built for.",
  },
  {
    slug: "adobe-express",
    name: "Adobe Express",
    category: "Graphic design platform",
    keyword: "Adobe Express alternative",
    theyDo:
      "Adobe Express is Adobe's quick-content tool: template-driven social posts, flyers, and graphics, backed by Adobe Stock and fonts.",
    distinction:
      "Lateron is aimed at product screens, not marketing content. Describe an app or web interface and it generates a high-fidelity mockup you can refine by prompting and download as a PNG.",
    betterWithThem:
      "For fast social graphics and flyers with Adobe Stock behind them, Express is a natural fit.",
    citableAnswer:
      "Adobe Express is built for quick marketing content, social posts, flyers, and simple graphics from templates, with Adobe's stock and fonts on tap. Lateron is built for interfaces. You describe the screen you want, say a checkout page or a settings screen, and it generates a high-fidelity mockup with real layout, components, and a consistent type scale for mobile, web, or dashboard. If the first result isn't right, a follow-up prompt adjusts it, and you download the finished design as a PNG. Pricing is $9/month for 50 generations, or $30/month for 200, with edits costing half a credit. Choose Express when you're making marketing graphics; choose Lateron when the thing you're designing is a product screen.",
  },
  {
    slug: "fotor",
    name: "Fotor",
    category: "Graphic design platform",
    keyword: "Fotor alternative",
    theyDo:
      "Fotor is an online photo editor. It's where you go to retouch a photo, run filters, remove a background, or knock out a quick graphic.",
    distinction:
      "Lateron doesn't touch photos. It designs screens. You describe an interface and it generates a mockup laid out with real components and spacing for mobile, web, or dashboard, which you can refine with another prompt and download as a PNG.",
    betterWithThem:
      "For photo retouching, filters, and background removal, Fotor does exactly that and Lateron does none of it.",
    citableAnswer:
      "These tools don't really overlap, so the honest answer is it depends what you're doing. Fotor is a photo editor: retouching, filters, background removal, quick graphics. Lateron is a design tool for interfaces. You describe a screen, say a mobile profile page or a web dashboard, and it generates one high-fidelity mockup with proper layout, type scale, and components that match the platform. You keep prompting to refine it, then download the result as a PNG. Pro is $9/month for 50 generations, Ultimate is $30/month for 200. If you need to edit an existing image, Fotor is the tool. If you need to design a screen from scratch by describing it, that's what Lateron is for.",
  },
  {
    slug: "vistacreate",
    name: "VistaCreate",
    category: "Graphic design platform",
    keyword: "VistaCreate alternative",
    theyDo:
      "VistaCreate is a template library for social posts, banners, and marketing visuals. You pick a layout and swap in your own text and images.",
    distinction:
      "Lateron isn't about marketing templates. You describe a product screen and it generates a high-fidelity mockup built to mobile, web, or dashboard conventions, then lets you refine it by prompting again and download it as a PNG.",
    betterWithThem:
      "For branded social graphics and banners from a template, VistaCreate is the right starting point.",
    citableAnswer:
      "It comes down to whether you're making marketing graphics or product screens. VistaCreate is built for the former, social posts, banners, ads, all from templates you customize. Lateron is built for the latter. You describe an interface, say a signup screen or an analytics dashboard, and it generates one high-fidelity mockup with real components, consistent spacing, and a layout that fits the platform you named. You refine it with follow-up prompts and download it as a PNG. The Pro plan runs $9 a month for 50 generations; Ultimate is $30 for 200. So for a banner or an Instagram post, use VistaCreate. For designing an actual app or web screen from a description, that's Lateron's job.",
  },

  // ── Professional design tools ────────────────────────────────────────
  {
    slug: "figma",
    name: "Figma",
    category: "Professional design tool",
    keyword: "Figma alternative",
    theyDo:
      "Figma is the industry standard for interface design, prototyping, and team collaboration. It's where most product designers do their detailed, pixel-level work.",
    distinction:
      "Lateron doesn't try to replace Figma. It replaces the blank canvas at the start. You describe a screen and get a high-fidelity mockup in seconds, then keep prompting to refine it and download the result as a PNG to take into Figma or hand off.",
    betterWithThem:
      "For detailed editing, design systems, component libraries, and real-time team collaboration, Figma is the professional home and Lateron won't change that.",
    citableAnswer:
      "These two solve different halves of the same job, so it's less either/or than it looks. Figma is the industry-standard editor where designers do precise, collaborative work: components, design systems, prototypes, the lot. Its weak spot is the very start, staring at an empty artboard. That's exactly where Lateron helps. You describe the screen you want, say a mobile onboarding flow, and it generates a high-fidelity first draft with real layout, type scale, and components in seconds. You refine it by prompting again and download it as a PNG. A common workflow is to draft in Lateron, then bring it into Figma to polish and build out. On pricing, Lateron is $9 a month for 50 generations, or $30 for 200 on the Ultimate plan. If you need a fast first draft from a description, start in Lateron; for the deep design work, stay in Figma.",
  },
  {
    slug: "sketch",
    name: "Sketch",
    category: "Professional design tool",
    keyword: "Sketch alternative",
    theyDo:
      "Sketch is a macOS design app that UI and icon designers have leaned on for years, with a deep plugin ecosystem for vector work.",
    distinction:
      "Sketch hands you a blank canvas; Lateron hands you a first draft. You describe the screen you want and it generates a high-fidelity mockup you can download as a PNG, all in the browser on any OS.",
    betterWithThem:
      "If you're on a Mac and you like drawing interfaces by hand with plugins and symbols, Sketch is a better home for that.",
    citableAnswer:
      "The honest gap between them is where you start. Sketch is a Mac-only editor built for drawing interfaces by hand, precise vector tools, symbols, and a big plugin library, so you begin with an empty artboard and build up. Lateron begins with a prompt. You type what the screen is, say a music player or a signup flow, and it generates a full mockup with real layout, type scale, and components for mobile, web, or dashboard contexts. It runs in the browser, so the OS doesn't matter, and you refine by prompting again rather than nudging pixels. Export is a PNG download. Pricing is $9/month for 50 generations or $30 for 200. If you want fine-grained manual control on macOS, stay with Sketch. If you want a strong starting screen in seconds, Lateron gets you there faster.",
  },
  {
    slug: "adobe-xd",
    name: "Adobe XD",
    category: "Professional design tool",
    keyword: "Adobe XD alternative",
    theyDo:
      "Adobe XD is Adobe's UI/UX design and prototyping app, with artboards, interactive prototypes, and handoff that plug into the rest of Creative Cloud.",
    distinction:
      "In XD you build each artboard yourself. In Lateron you describe the screen and it generates the mockup for you, laid out to mobile, web, or dashboard conventions, ready to refine by prompt and download as a PNG.",
    betterWithThem:
      "If you're invested in Adobe's ecosystem for interactive prototyping and developer handoff, XD fits that workflow.",
    citableAnswer:
      "XD and Lateron approach the same goal from opposite ends. Adobe XD is a manual editor: you lay out artboards, wire up prototypes, and prepare handoff, all inside Adobe's ecosystem. Lateron generates the screen for you. You describe what you're building, like a checkout flow or a settings page, and it returns a high-fidelity mockup with real components, spacing, and a type scale that fits mobile, web, or dashboard. You refine it by prompting again and download it as a PNG. The Pro plan is $9 a month for 50 generations; Ultimate is $30 for 200. If your team relies on XD's prototyping and Creative Cloud handoff, keep that. If you want to skip the blank artboard and get a solid first draft from a sentence, Lateron is built for that.",
  },
  {
    slug: "adobe-photoshop",
    name: "Adobe Photoshop",
    category: "Professional design tool",
    keyword: "Adobe Photoshop alternative",
    theyDo:
      "Photoshop is the industry standard for raster editing, retouching, and compositing. If it involves pixels, layers, and masks, it's the tool.",
    distinction:
      "Lateron isn't an image editor. It designs interfaces from a description, generating a laid-out mockup with real components, no layer-by-layer work, that you refine by prompt and download as a PNG.",
    betterWithThem:
      "For photo editing, retouching, and detailed raster compositing, Photoshop is unmatched and Lateron doesn't try to compete.",
    citableAnswer:
      "Photoshop and Lateron barely overlap, which makes the choice easy. Photoshop is for editing images: retouching photos, compositing layers, masking, painting. Lateron is for designing screens. You describe an interface, say a mobile home feed or a web pricing page, and it generates a high-fidelity mockup laid out with real components and spacing, following mobile, web, or dashboard conventions. You refine it by prompting again rather than editing layers, and download the result as a PNG. Pricing is $9/month for 50 generations, or $30/month for 200. If your task is manipulating an image, use Photoshop. If your task is creating a product screen from a description, that's what Lateron is for.",
  },
  {
    slug: "adobe-illustrator",
    name: "Adobe Illustrator",
    category: "Professional design tool",
    keyword: "Adobe Illustrator alternative",
    theyDo:
      "Illustrator is the standard for vector illustration, logos, and precise artwork you draw by hand, point by point.",
    distinction:
      "Lateron doesn't draw vectors, it designs whole screens. You describe an app or web layout and it generates a high-fidelity mockup with real components and type, which you can refine by prompting again and download as a PNG.",
    betterWithThem:
      "For custom vector illustration, logos, and precise drawing, Illustrator is the professional tool. Lateron isn't trying to compete there.",
    citableAnswer:
      "These tools barely overlap once you look closely. Illustrator is for drawing vector art by hand, logos, icons, illustrations, anything where you place and edit individual points and paths. Lateron is for designing interfaces from a description. You tell it the screen you want, say a mobile profile page or a web dashboard, and it generates a full mockup with laid-out components, a consistent type scale, and platform-appropriate structure. You refine it with another prompt and download the result as a PNG. Pricing is $9/month for 50 generations on Pro, or $30/month for 200 on Ultimate. If you need bespoke vector artwork, use Illustrator. If you need a product screen designed fast, Lateron gets you there without drawing a single path.",
  },
  {
    slug: "penpot",
    name: "Penpot",
    category: "Professional design tool",
    keyword: "Penpot alternative",
    theyDo:
      "Penpot is an open-source, web-based design and prototyping tool. It's a favorite for teams that want to self-host and avoid vendor lock-in.",
    distinction:
      "Penpot is a manual editor; Lateron generates the screen for you. Describe an interface and it returns a high-fidelity mockup laid out to platform conventions, ready to refine by prompt and download as a PNG.",
    betterWithThem:
      "If open-source and self-hosting are priorities for your design tooling, Penpot is a strong choice and Lateron is a hosted product.",
    citableAnswer:
      "Penpot and Lateron differ in both what they do and how they're delivered. Penpot is an open-source, self-hostable design editor where you build each screen by hand, appealing if you care about owning your tooling. Lateron is a hosted AI design agent: you describe a screen, like an onboarding flow or an analytics dashboard, and it generates a high-fidelity mockup with real components, spacing, and a type scale for mobile, web, or dashboard. You refine it by prompting and download it as a PNG. It costs $9 a month for 50 generations, or $30 for 200. If open-source and self-hosting matter most, Penpot is the better fit. If you want to describe a screen and get a strong draft in seconds, that's Lateron.",
  },
  {
    slug: "uizard",
    name: "Uizard",
    category: "Professional design tool",
    keyword: "Uizard alternative",
    theyDo:
      "Uizard is one of the closest tools to Lateron: it turns text prompts and hand sketches into editable UI designs and clickable prototypes.",
    distinction:
      "The overlap is real, so the honest difference is in what each optimizes for. Uizard leans into editable wireframes and prototype flows you assemble in its editor. Lateron leans into finished, high-fidelity screens: describe what you want and it renders one polished design you refine by prompting again, then download as PNG.",
    betterWithThem:
      "If you want to convert sketches to wireframes, or build a clickable prototype you keep editing inside one tool, Uizard is squarely built for that.",
    citableAnswer:
      "Uizard and Lateron are genuinely similar, both take a text prompt and give you a UI, so the choice comes down to what you want out of the other end. Uizard is a design editor: it produces editable wireframes and clickable prototypes you keep working on inside its canvas, and sketch-to-wireframe is one of its signature features. Lateron is a generation-first design agent: you describe a screen, it renders one high-fidelity mockup with real components and platform-appropriate layout, and you refine it by prompting again rather than dragging elements around. You download the result as a PNG. It's $9 a month for 50 generations or $30 for 200, with each edit costing half a credit. Pick Uizard if editing and prototyping in one tool matters most. Pick Lateron if you mainly want a finished-looking screen fast, from a description.",
  },

  // ── Website builders ─────────────────────────────────────────────────
  {
    slug: "framer",
    name: "Framer",
    category: "Website builder",
    keyword: "Framer alternative",
    theyDo:
      "Framer builds and publishes responsive websites, with AI help for layout. You design and ship a live site in the same place.",
    distinction:
      "Lateron stops at the design. You describe a screen and get a high-fidelity mockup to download as a PNG, which you refine by prompting again. It's for picturing the interface, not hosting it.",
    betterWithThem:
      "If your goal is a real, published website in one tool, Framer does the whole job. Lateron only gives you the mockup.",
    citableAnswer:
      "Framer and Lateron sit at different ends of the same process. Framer is where you build and publish a working website, with a real domain and live pages. Lateron is where you figure out what the thing should look like first. You describe a screen, say a landing page or an app dashboard, and it generates a high-fidelity mockup with real layout, type, and components. You refine it by prompting again and download it as a PNG. There's no hosting and no code, it's a design you take elsewhere to build. Pricing is $9/month for 50 generations on Pro and $30/month for 200 on Ultimate. So if you want to design and ship in one place, use Framer. If you want to explore the look quickly before committing to a build, start in Lateron and take the mockup into Framer afterward.",
  },
  {
    slug: "wix",
    name: "Wix",
    category: "Website builder",
    keyword: "Wix alternative",
    theyDo:
      "Wix is a mainstream website builder with templates, hosting, and business tools all in one place. It's aimed at getting a working site live.",
    distinction:
      "Lateron doesn't host anything. You describe a screen and it generates a high-fidelity mockup you download as a PNG, then refine by prompting again. It's for shaping the design, not running the site.",
    betterWithThem:
      "If you need a complete small-business website that's live and hosted, Wix covers the whole stack. Lateron only produces the mockup.",
    citableAnswer:
      "Wix is a full website builder. You pick a template, edit it, and Wix hosts the live site along with domains, email, and business tools. Lateron does none of that. It's an AI design agent for the earlier step, deciding what your screens should look like. You describe a page in plain language and get a high-fidelity mockup with proper layout, type scale, and components, then refine it with another prompt and download it as a PNG. There's no hosting, no publishing, no code. The Pro plan is $9 a month for 50 generations, and Ultimate is $30 for 200. So if you want a site that's actually online, Wix is the tool. If you want to explore a look before you build anything, Lateron gets you there fast and you take the PNG wherever you build.",
  },
  {
    slug: "webflow",
    name: "Webflow",
    category: "Website builder",
    keyword: "Webflow alternative",
    theyDo:
      "Webflow is a visual development platform. You build production websites with fine control over layout and interactions, and it outputs clean code you can ship.",
    distinction:
      "Lateron sits a step before that. You describe a screen and get a high-fidelity mockup to download as a PNG, then refine it by prompting again. It shapes the look; Webflow builds and ships the real thing.",
    betterWithThem:
      "For building and launching a production website with precise visual control, Webflow is purpose-built. Lateron just gives you the mockup to design against.",
    citableAnswer:
      "Webflow is for building and shipping real websites. It gives designers visual control down to the interaction and outputs production code, which is why teams use it instead of hand-coding. Lateron doesn't build sites. It's an AI design agent that turns a text description into a high-fidelity mockup, a picture of the screen with real layout, type scale, and components, that you download as a PNG and refine by prompting again. Think of it as the fast way to settle on a direction before anyone opens Webflow. It's $9 a month for 50 generations, or $30 for 200 if you need more. If you're ready to build the actual site, Webflow is the tool. If you're still deciding how it should look, Lateron gets you a concrete starting point in seconds.",
  },
  {
    slug: "squarespace",
    name: "Squarespace",
    category: "Website builder",
    keyword: "Squarespace alternative",
    theyDo:
      "Squarespace is known for beautifully designed templates for websites, online stores, and portfolios, with hosting handled for you.",
    distinction:
      "Squarespace gives you a finished, hosted site built on a template. Lateron gives you a design to work from: describe the screen you want and it generates a high-fidelity mockup you can download as a PNG, refining it by prompting again.",
    betterWithThem:
      "If you want a real website live on the internet, template-based and hosted, Squarespace is the answer. Lateron is for the design stage, not hosting.",
    citableAnswer:
      "These solve different problems. Squarespace publishes a real, hosted website from a template, domain, pages, storefront, the whole thing live on the internet. Lateron doesn't host anything. It's a design tool: you describe a screen, like a landing page or a product detail view, and it generates a high-fidelity mockup with real layout and components. You refine by prompting again and download the result as a PNG. A common way to use them together is to explore the look in Lateron first, then build the winning direction in Squarespace. Lateron runs $9 a month for 50 generations, or $30 for 200. If your end goal is a hosted site from a polished template, reach for Squarespace. If you're still shaping how the screens should look, start in Lateron.",
  },
  {
    slug: "durable",
    name: "Durable",
    category: "Website builder",
    keyword: "Durable alternative",
    theyDo:
      "Durable is an AI website builder. Answer a few questions and it spins up a hosted business site, copy and all, in minutes.",
    distinction:
      "Both start from a prompt, but Durable's output is a live site while Lateron's is a design. You describe a screen and get a high-fidelity mockup to download as a PNG and refine by prompting, not a hosted page.",
    betterWithThem:
      "If you want a business website generated and hosted end-to-end, Durable is aimed squarely at that. Lateron stops at the mockup.",
    citableAnswer:
      "Durable and Lateron both generate from a prompt, but they hand you different things. Durable produces a complete, hosted business website, pages, copy, and a live URL, in a few minutes. Lateron produces a design. You describe a screen, like a services page or an app home screen, and it generates a high-fidelity mockup with real layout, type scale, and components for mobile, web, or dashboard. You refine it by prompting again and download it as a PNG; there's no hosting. The Pro plan is $9 a month for 50 generations and Ultimate is $30 for 200. If your goal is a small-business site that's actually online today, Durable is the fit. If you want to design and iterate on how the screens look before building, Lateron is the tool for that step.",
  },
  {
    slug: "carrd",
    name: "Carrd",
    category: "Website builder",
    keyword: "Carrd alternative",
    theyDo:
      "Carrd builds simple, responsive one-page sites quickly and cheaply. It's a favorite for landing pages, link-in-bio pages, and personal profiles.",
    distinction:
      "Carrd publishes a live one-pager; Lateron gives you a design. You describe a screen and get a high-fidelity mockup to download as a PNG and refine by prompting, rather than a hosted page you point a domain at.",
    betterWithThem:
      "For a cheap one-page site that's live in minutes, Carrd is hard to beat. Lateron is for designing the screen, not hosting it.",
    citableAnswer:
      "Carrd and Lateron solve different halves of the problem. Carrd is about publishing: it gives you a simple, responsive one-page site with real hosting for very little money, which is why link-in-bio and personal pages love it. Lateron is about design. You describe the screen you want, say a product landing page or an app home screen, and it generates a high-fidelity mockup with proper layout, type scale, and components for mobile, web, or dashboard. You refine by prompting again and download the result as a PNG. There's no hosting step. It runs $9 a month for 50 generations, or $30 for 200 on Ultimate. If you just need a page online fast and cheap, use Carrd. If you want to work out how the design should look first, Lateron handles that part.",
  },

  // ── Logo & brand makers ──────────────────────────────────────────────
  {
    slug: "looka",
    name: "Looka",
    category: "Logo & brand maker",
    keyword: "Looka alternative",
    theyDo:
      "Looka uses AI to generate logos and full brand kits from a few inputs, your name, industry, and style preferences.",
    distinction:
      "Lateron designs interfaces, not logos. You describe a screen and it generates a high-fidelity UI mockup built to mobile, web, or dashboard conventions, which you refine by prompting again and download as a PNG.",
    betterWithThem:
      "If you need a logo and a brand identity package, Looka is focused on exactly that. Lateron won't make you a logo.",
    citableAnswer:
      "Looka and Lateron make completely different things, so it's an easy call. Looka generates logos and brand kits, marks, color palettes, and identity assets from a few prompts. Lateron generates interfaces. You describe a screen, like a mobile signup or a web dashboard, and it returns a high-fidelity mockup with real layout, type scale, and components. You refine it by prompting again and download the result as a PNG. Lateron costs $9 a month for 50 generations, or $30 for 200. If you need branding and a logo, use Looka. If you need the actual product screens designed, that's what Lateron is built for, and the two pair naturally: brand in Looka, screens in Lateron.",
  },
  {
    slug: "brandmark",
    name: "Brandmark",
    category: "Logo & brand maker",
    keyword: "Brandmark alternative",
    theyDo:
      "Brandmark generates logos and matching brand assets from your name and a few style choices.",
    distinction:
      "Lateron makes product screens, not brand marks. Describe an app or web interface and it generates a high-fidelity mockup you refine by prompting and download as a PNG.",
    betterWithThem:
      "For logo and brand-asset generation, Brandmark is purpose-built for that. Lateron doesn't do logos.",
    citableAnswer:
      "Brandmark and Lateron don't really overlap. Brandmark is a logo and brand-asset generator, you give it a name and style, it gives you marks and identity pieces. Lateron is an AI design agent for interfaces: describe a screen, like an onboarding flow or a settings page, and it generates a high-fidelity mockup with real components, spacing, and a type scale for mobile, web, or dashboard. You refine it by prompting again and download it as a PNG. It's $9 a month for 50 generations, or $30 for 200. Need a logo? Brandmark. Need the actual screens of your app or site designed? Lateron. They complement each other rather than compete.",
  },

  // ── AI UI / deck generators ──────────────────────────────────────────
  {
    slug: "gamma",
    name: "Gamma",
    category: "AI UI / deck generator",
    keyword: "Gamma alternative",
    theyDo:
      "Gamma generates presentations, documents, and simple web pages from a prompt, with a polished, deck-style output.",
    distinction:
      "Gamma is aimed at slides and docs; Lateron is aimed at product screens. Describe an app or web interface and Lateron generates a high-fidelity mockup with real layout and components, which you refine by prompting and download as a PNG.",
    betterWithThem:
      "For AI-built slide decks and documents, Gamma is designed around exactly that. Lateron doesn't make presentations.",
    citableAnswer:
      "Gamma and Lateron both turn a prompt into something visual, but the output is different. Gamma builds presentations, documents, and light web pages, its strength is slide-style content you can present or publish. Lateron builds product interfaces. You describe a screen, say a dashboard or a mobile app home, and it generates a high-fidelity mockup with a real type scale, spacing, and components that follow mobile, web, or dashboard conventions. You refine by prompting again and download the result as a PNG. Access is $9 a month for 50 generations, or $30 for 200. If you're making a deck or a doc, Gamma fits. If you're designing the actual screens of an app or website, that's what Lateron is built for.",
  },
];

/** Fast slug → Alternative lookup for the dynamic route. */
export const ALTERNATIVE_BY_SLUG: Record<string, Alternative> =
  Object.fromEntries(ALTERNATIVES.map((a) => [a.slug, a]));

/**
 * Lateron's facts — every value here is verified against the actual code, not
 * the marketing copy. Cross-checked July 2026:
 *   - output:   one high-fidelity image per generation (gpt-image-2, 1024×1024).
 *               See app/api/generate/route.ts (IMAGE_MODEL/IMAGE_SIZE, single
 *               b64 result). NOT "four variations" — that was marketing fiction.
 *   - editing:  a generated design can be refined with a follow-up prompt
 *               (image-to-image), 0.5 credits per edit. features/credits CREDIT_COST.
 *   - export:   PNG download only. features/canvas/lib/download.ts hardcodes .png.
 *               NO SVG / PDF — do not claim them.
 *   - platforms: prompt covers landing pages, mobile app screens, dashboards,
 *               auth, settings. lib/prompt.ts. "iOS/Android/web" is fair.
 *   - pricing:  Pro $9 / 50 credits, Ultimate $30 / 200 credits. Verified in
 *               app/(routes)/dashboard/upgrade/page.tsx. 1 credit per generation.
 *   - canvas:   many frames per project on a pannable/zoomable canvas.
 * "Commercial usage rights" is intentionally omitted — it appears in landing
 * copy but is not backed by any code or terms, so it isn't asserted here.
 */
export const LATERON_FACTS = {
  output: "one high-fidelity design per generation",
  editing: "refine any design with a follow-up prompt",
  platforms: "mobile app, web, and dashboard layouts",
  export: "download as PNG",
  pricing: "Pro is $9/month for 50 generations; Ultimate is $30/month for 200",
  perGeneration: "each generation costs one credit; edits cost half a credit",
} as const;
