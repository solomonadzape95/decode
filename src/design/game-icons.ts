/**
 * Game-icons.net registry for the DECODE kit.
 *
 * Files live in `public/icons/game/` and are served from `/icons/game/`.
 * Every SVG is a single-path, 512×512 silhouette whose fill has been normalized
 * to `currentColor`. Rendered through `<img>`, that resolves to black; use
 * `<GameIcon light />` (CSS invert) on dark surfaces.
 *
 * Source and credits: `public/icons/game/README.md`.
 */
export const gameIcons = {
  // Investigation
  "magnifying-glass": "/icons/game/magnifying-glass.svg",
  fingerprint: "/icons/game/fingerprint.svg",
  "crime-scene-tape": "/icons/game/crime-scene-tape.svg",
  "police-badge": "/icons/game/police-badge.svg",
  "lock-picking": "/icons/game/lock-picking.svg",
  handcuffs: "/icons/game/handcuffs.svg",
  "law-star": "/icons/game/law-star.svg",
  gavel: "/icons/game/gavel.svg",
  siren: "/icons/game/siren.svg",
  footsteps: "/icons/game/footsteps.svg",
  "chalk-outline": "/icons/game/chalk-outline.svg",
  "mug-shot": "/icons/game/mug-shot.svg",
  spy: "/icons/game/spy.svg",
  "robber-mask": "/icons/game/robber-mask.svg",

  // Documents and desk
  files: "/icons/game/files.svg",
  folder: "/icons/game/folder.svg",
  "folder-open": "/icons/game/folder-open.svg",
  notebook: "/icons/game/notebook.svg",
  book: "/icons/game/book.svg",
  briefcase: "/icons/game/briefcase.svg",
  chart: "/icons/game/chart.svg",
  pencil: "/icons/game/pencil.svg",
  pen: "/icons/game/pen.svg",
  archive: "/icons/game/archive.svg",

  // Communication and tech
  "chat-bubble": "/icons/game/chat-bubble.svg",
  "thought-bubble": "/icons/game/thought-bubble.svg",
  phone: "/icons/game/phone.svg",
  smartphone: "/icons/game/smartphone.svg",
  "walkie-talkie": "/icons/game/walkie-talkie.svg",
  camera: "/icons/game/camera.svg",
  "cctv-camera": "/icons/game/cctv-camera.svg",
  "video-camera": "/icons/game/video-camera.svg",
  cassette: "/icons/game/cassette.svg",
  laptop: "/icons/game/laptop.svg",
  router: "/icons/game/router.svg",
  signal: "/icons/game/signal.svg",

  // Access and place
  key: "/icons/game/key.svg",
  keyring: "/icons/game/keyring.svg",
  "skeleton-key": "/icons/game/skeleton-key.svg",
  door: "/icons/game/door.svg",
  "door-locked": "/icons/game/door-locked.svg",
  clock: "/icons/game/clock.svg",
  compass: "/icons/game/compass.svg",
  map: "/icons/game/map.svg",

  // Forensics and noir
  skull: "/icons/game/skull.svg",
  poison: "/icons/game/poison.svg",
  "poison-bottle": "/icons/game/poison-bottle.svg",
  knife: "/icons/game/knife.svg",
  "knife-thrown": "/icons/game/knife-thrown.svg",
  flashlight: "/icons/game/flashlight.svg",

  // Interface marks
  gear: "/icons/game/gear.svg",
  cog: "/icons/game/cog.svg",
  wrench: "/icons/game/wrench.svg",
  sound: "/icons/game/sound.svg",
  eye: "/icons/game/eye.svg",
  target: "/icons/game/target.svg"
} as const;

export type GameIconName = keyof typeof gameIcons;

/** Stable iteration order for pickers, settings rows, and previews. */
export const gameIconNames = Object.keys(gameIcons) as GameIconName[];
