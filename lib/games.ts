import { withBasePath } from '@/lib/site'

export const GAME_CATEGORIES = [
  'All',
  'Action',
  'Shooter',
  'Racing',
  'Puzzle',
  'Sports',
  '2-Player',
  'IO Games',
  'Stickman',
] as const

export type GameCategory = Exclude<(typeof GAME_CATEGORIES)[number], 'All'>

export type Game = {
  slug: string
  title: string
  category: GameCategory
  thumbnail: string
  embedUrl: string
  description: string
  controls: string
  featured: boolean
}

const ARCADE = withBasePath('/games/arcade.html')

export const games: Game[] = [
  {
    slug: 'neon-snake',
    title: 'Neon Snake',
    category: 'Puzzle',
    thumbnail: withBasePath('/images/games/neon-snake.png'),
    embedUrl: `${ARCADE}?game=snake`,
    description: 'Grow the longest glowing snake on the grid. Every orb makes you faster, and the walls are very real.',
    controls: 'Arrow keys or WASD to steer · Space to restart',
    featured: true,
  },
  {
    slug: 'block-breaker',
    title: 'Block Breaker',
    category: 'Action',
    thumbnail: withBasePath('/images/games/block-breaker.png'),
    embedUrl: `${ARCADE}?game=breaker`,
    description: 'Bounce the ball, smash every neon brick, and keep it off the floor. Speed climbs with every row you clear.',
    controls: 'Mouse or ← / → to move the paddle · Space to launch',
    featured: true,
  },
  {
    slug: 'star-drift',
    title: 'Star Drift',
    category: 'Shooter',
    thumbnail: withBasePath('/images/games/star-drift.png'),
    embedUrl: `${ARCADE}?game=shooter`,
    description: 'A tiny arcade space shooter. Dodge falling raiders, hold the line, and chase a high score that never quite feels safe.',
    controls: 'Arrow keys or WASD to move · Space to fire',
    featured: true,
  },
  {
    slug: 'pixel-paddle',
    title: 'Pixel Paddle',
    category: '2-Player',
    thumbnail: withBasePath('/images/games/pixel-paddle.png'),
    embedUrl: `${ARCADE}?game=pong`,
    description: 'Classic couch rivalry for two players on one keyboard. First paddle to 7 points takes the match.',
    controls: 'Player 1: W / S · Player 2: ↑ / ↓ · Space to serve',
    featured: true,
  },
  {
    slug: 'stickman-sprint',
    title: 'Stickman Sprint',
    category: 'Stickman',
    thumbnail: withBasePath('/images/games/stickman-sprint.png'),
    embedUrl: `${ARCADE}?game=runner`,
    description: 'Sprint across the rooftops, hop the glowing barriers, and see how far your timing can take you.',
    controls: 'Space / ↑ / click to jump · Press again for a short double jump',
    featured: true,
  },
  {
    slug: 'turbo-lane',
    title: 'Turbo Lane',
    category: 'Racing',
    thumbnail: withBasePath('/images/games/turbo-lane.png'),
    embedUrl: `${ARCADE}?game=racer`,
    description: 'Weave through traffic on a neon highway. The lanes get busier, the speed creeps up, and one touch ends the run.',
    controls: '← / → or A / D to switch lanes',
    featured: false,
  },
  {
    slug: 'dot-merge',
    title: 'Dot Merge',
    category: 'IO Games',
    thumbnail: withBasePath('/images/games/dot-merge.png'),
    embedUrl: `${ARCADE}?game=merge`,
    description: 'Slide the grid, merge matching dots, and chase a bigger number in this quick 2048-style puzzle.',
    controls: 'Arrow keys or WASD to slide tiles · R to restart',
    featured: false,
  },
  {
    slug: 'hoop-shot',
    title: 'Hoop Shot',
    category: 'Sports',
    thumbnail: withBasePath('/images/games/hoop-shot.png'),
    embedUrl: `${ARCADE}?game=hoop`,
    description: 'Time the power bar, release the shot, and drain baskets before the clock runs dry.',
    controls: 'Space / click to set power and shoot',
    featured: false,
  },
]

export function getGameBySlug(slug: string) {
  return games.find((game) => game.slug === slug)
}

export function getFeaturedGames() {
  return games.filter((game) => game.featured)
}

export function getRelatedGames(game: Game, limit = 4) {
  const sameCategory = games.filter((item) => item.slug !== game.slug && item.category === game.category)
  const rest = games.filter((item) => item.slug !== game.slug && item.category !== game.category)
  return [...sameCategory, ...rest].slice(0, limit)
}

export function searchGames(query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return games
  return games.filter((game) => `${game.title} ${game.category} ${game.description}`.toLowerCase().includes(needle))
}
