import { SOLAR_SYSTEM_BODIES } from './solarSystemData';
import type { AchievementDefinition } from '../types/discovery';
import type { CelestialBodyId } from '../types/solarSystem';

const INNER_PLANET_IDS: CelestialBodyId[] = ['mercury', 'venus', 'earth', 'mars'];
const GAS_GIANT_IDS: CelestialBodyId[] = ['jupiter', 'saturn'];
const ICE_GIANT_IDS: CelestialBodyId[] = ['uranus', 'neptune'];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-contact',
    name: 'First Contact',
    description:
      'Record your inaugural celestial discovery in the ORBIT exploration log.',
    conditionLabel: 'Discover your first celestial body',
    icon: 'compass',
    isUnlocked: (ids) => ids.size >= 1,
  },
  {
    id: 'solar-explorer',
    name: 'Solar Explorer',
    description:
      'Survey the luminous G2V star anchoring the entire solar system.',
    conditionLabel: 'Discover the Sun',
    icon: 'sun',
    isUnlocked: (ids) => ids.has('sun'),
  },
  {
    id: 'inner-worlds',
    name: 'Inner Worlds',
    description:
      'Complete reconnaissance across all four rocky terrestrial planets.',
    conditionLabel: 'Discover Mercury, Venus, Earth, and Mars',
    icon: 'orbit',
    isUnlocked: (ids) => INNER_PLANET_IDS.every((id) => ids.has(id)),
  },
  {
    id: 'gas-giants',
    name: 'Gas Giants',
    description:
      'Chart the colossal banded gas giants beyond the asteroid belt.',
    conditionLabel: 'Discover Jupiter and Saturn',
    icon: 'layers',
    isUnlocked: (ids) => GAS_GIANT_IDS.every((id) => ids.has(id)),
  },
  {
    id: 'ice-giants',
    name: 'Ice Giants',
    description:
      'Reach the distant methane-rich ice giants on the outer frontier.',
    conditionLabel: 'Discover Uranus and Neptune',
    icon: 'snowflake',
    isUnlocked: (ids) => ICE_GIANT_IDS.every((id) => ids.has(id)),
  },
  {
    id: 'cosmic-cartographer',
    name: 'Cosmic Cartographer',
    description:
      'Log the Sun and all eight planets to achieve complete solar mastery.',
    conditionLabel: 'Discover all 9 celestial bodies',
    icon: 'trophy',
    isUnlocked: (ids) => SOLAR_SYSTEM_BODIES.every((body) => ids.has(body.id)),
  },
];
