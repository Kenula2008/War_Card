/** The project's history, shown on the home page and the Story page. */

export interface Milestone {
  version: string;
  title: string;
  summary: string;
  details: string[];
  skills: string[];
  link?: { label: string; href: string };
}

const REPO = 'https://github.com/Kenula2008/War_Card';

export const MILESTONES: Milestone[] = [
  {
    version: 'v0.1',
    title: 'The coursework',
    summary: 'A Python script for a Foundation-year programming module.',
    details: [
      'Human vs Computer War with a 54-card deck, including two Jokers.',
      '1 to 5 games per run, chosen on the command line.',
      'Every round logged to a text file and an HTML page.',
    ],
    skills: ['Python', 'Standard library', 'File handling'],
    link: { label: 'See the original code', href: `${REPO}/tree/v0.1-coursework` },
  },
  {
    version: 'v0.2',
    title: 'Clean code and tests',
    summary: 'Restructured into a package, then covered with automated tests and CI.',
    details: [
      'A war_card package: cards, game engine, reports and command line, with type hints.',
      'The engine never prints, so any interface can drive it.',
      'Over 100 pytest tests and ruff linting, run by GitHub Actions on Python 3.10 to 3.15, on Linux and Windows.',
    ],
    skills: ['Refactoring', 'pytest', 'GitHub Actions', 'Code review via pull requests'],
    link: { label: 'Pull request #2', href: `${REPO}/pull/2` },
  },
  {
    version: 'v0.3',
    title: 'A real terminal game',
    summary: 'Menus, colour and a new way to play.',
    details: [
      'A terminal interface built with rich: drawn cards, war animations and a live score.',
      'Tactics mode: hold three cards and choose, against an Easy or a card-counting Hard computer.',
      'The Hard computer was tuned by simulation: it beats random play about 75% of the time.',
    ],
    skills: ['UI design', 'Strategy pattern', 'Game AI', 'Simulation'],
    link: { label: 'Pull request #3', href: `${REPO}/pull/3` },
  },
  {
    version: 'v1.0',
    title: 'Released',
    summary: 'Installable by anyone, on any computer.',
    details: [
      'Published on PyPI: pipx install war-card.',
      'Standalone apps for Windows, macOS and Linux, built with PyInstaller.',
      'Pushing a version tag tests, builds, checks and publishes everything automatically.',
    ],
    skills: ['Packaging', 'Release automation', 'Trusted publishing', 'Semantic versioning'],
    link: { label: 'Release v1.0.0', href: `${REPO}/releases/tag/v1.0.0` },
  },
  {
    version: 'v1.1',
    title: 'On the web',
    summary: 'This site: the same game, rebuilt for the browser.',
    details: [
      'React and TypeScript, with animations, sound, stats and an installable offline app.',
      "The engine was ported to TypeScript, including Python's random number generator.",
      'Shared test cases prove both engines play identical games for the same seed.',
    ],
    skills: ['React', 'TypeScript', 'Testing', 'PWA', 'Accessibility'],
  },
];
