// Portfolio sections. Each gets a free glTF model (Khronos sample assets),
// a floating label, a collidable pedestal, and an info panel you trigger by
// driving close. Edit freely to make it your own.

export const SECTIONS = [
  {
    id: 'about',
    label: 'ABOUT',
    title: 'About Me',
    body: "Hi! I'm a creative developer who loves building playful, interactive 3D experiences for the web. Drive around to explore.",
    link: null,
    color: '#ef476f',
    pos: [0, 0, -38],
    model: '/models/Fox.glb',     // CC0
    spin: false,
  },
  {
    id: 'projects',
    label: 'PROJECTS',
    title: 'Projects',
    body: 'WebGL games, data visualisations, and immersive product demos. I turn ideas into things you can click, drag, and drive.',
    link: 'https://threejs.org',
    color: '#06d6a0',
    pos: [-42, 0, 12],
    model: '/models/BrainStem.glb', // CC-BY (animated)
    spin: false,
  },
  {
    id: 'skills',
    label: 'SKILLS',
    title: 'Skills',
    body: 'JavaScript · TypeScript · three.js · WebGL · GLSL · React · Next.js · Node. I care about performance, motion, and detail.',
    link: null,
    color: '#ffd166',
    pos: [42, 0, 12],
    model: '/models/CesiumMan.glb',  // CC-BY (animated walk)
    spin: false,
  },
  {
    id: 'contact',
    label: 'CONTACT',
    title: 'Contact',
    body: 'Want to build something fun together? Reach out — I read every message.',
    link: 'mailto:hello@example.com',
    color: '#8338ec',
    pos: [0, 0, 48],
    model: '/models/Duck.glb',       // SCEA shared-source (sample asset)
    spin: true,
  },
];
