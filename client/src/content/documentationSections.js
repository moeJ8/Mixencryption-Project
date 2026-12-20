/** Navigation and summaries for /docs/:sectionSlug */

export const DOC_SECTIONS = [
  {
    slug: 'overview',
    title: 'Overview',
    description: 'Purpose, capabilities, and pointer to the user flow in User guide.',
  },
  {
    slug: 'user-guide',
    title: 'User guide',
    description: 'Application flow, Workspace, Vault, Benchmarks, lab, and admin.',
  },
  {
    slug: 'architecture',
    title: 'Architecture',
    description: 'Browser, API, database, data flow, and production topology (Docker on Render).',
  },
  {
    slug: 'cryptography',
    title: 'Cryptography',
    description: 'Hybrid encryption, algorithms, and envelopes.',
  },
  {
    slug: 'authentication',
    title: 'Authentication',
    description: 'Sessions, CSRF header, verification tokens, guest access, and roles.',
  },
  {
    slug: 'pages',
    title: 'Pages',
    description: 'Every app route: URL, access level, and what the screen does.',
  },
  {
    slug: 'api',
    title: 'API reference',
    description: 'HTTP routes, X-MixEncryption-Client header, validation, and errors.',
  },
  {
    slug: 'deployment',
    title: 'Deployment',
    description: 'Hosting the web app, API, and database.',
  },
  {
    slug: 'evaluation',
    title: 'Evaluation',
    description: 'Hybrid Benchmarks metrics, charts, Crypto lab, integrity demo.',
  },
  {
    slug: 'threat-model',
    title: 'Threat model',
    description: 'Trust boundaries, XSS/CSRF/injection controls, and limits.',
  },
  {
    slug: 'changelog',
    title: 'Changelog',
    description: 'Phase II scope delivered in the repository and known gaps.',
  },
];

export function getDocSection(slug) {
  return DOC_SECTIONS.find((section) => section.slug === slug);
}
