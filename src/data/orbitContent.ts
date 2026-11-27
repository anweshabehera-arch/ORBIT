import type { CosmicDomain, MissionParameter } from '../types/orbit';

export const MISSION_META = {
  missionId: 'ORB-01 // PATHFINDER',
  sector: 'CYGNUS-X · SECTOR 07',
  standbyStatus: 'ORBITAL LOCK · STANDBY',
  warpingStatus: 'THRUST VECTORING · WARP SURGE',
  engagedStatus: 'DEEP SPACE · TELEMETRY ACTIVE',
  baseRa: '19h 59m 28s',
  baseDec: '+40° 44′ 02″',
  orbitalAltitude: '42,164 km',
  inclination: '23.4°',
} as const;

export const COSMIC_DOMAINS: CosmicDomain[] = [
  {
    id: 'exoplanets',
    title: 'Exoplanets',
    subtitle: 'Ringed Giants & Ocean Worlds',
    classification: 'CLASS-M // KEPLER & TESS ARCHIVE',
    distanceLabel: '14 – 1,400 LY',
    description:
      'Traverse distant planetary systems sculpted by binary suns, silicate storms, and crystalline ring belts.',
    accent: 'cyan',
  },
  {
    id: 'stars',
    title: 'Stellar Nurseries',
    subtitle: 'Blue Supergiants & Nebulae',
    classification: 'OB-ASSOC // CYGNUS COMPLEX',
    distanceLabel: '4,600 LY',
    description:
      'Witness ionized hydrogen pillars where newborn stars ignite and carve radiant caverns across cosmic dust.',
    accent: 'amber',
  },
  {
    id: 'galaxies',
    title: 'Spiral Galaxies',
    subtitle: 'Grand-Design Star Cities',
    classification: 'SA(s)b // DEEP FIELD',
    distanceLabel: '2.5M – 32M LY',
    description:
      'Chart sweeping gravitational arms harboring hundreds of billions of suns and ancient globular clusters.',
    accent: 'blue',
  },
  {
    id: 'black-holes',
    title: 'Event Horizons',
    subtitle: 'Relativistic Singularities',
    classification: 'KERR-METRIC // GRAVITY WELL',
    distanceLabel: '26,670 LY',
    description:
      'Approach luminous accretion disks where spacetime bends starlight into golden photon rings.',
    accent: 'violet',
  },
];

export const MISSION_PARAMETERS: MissionParameter[] = [
  {
    label: 'Vessel Designation',
    value: 'AETHER-01',
    detail: 'Deep-Space Reconnaissance Craft',
    status: 'nominal',
  },
  {
    label: 'Primary Beacon',
    value: 'ORB-01 // PATHFINDER',
    detail: 'Cygnus Arm Relay Synchronized',
    status: 'active',
  },
  {
    label: 'Navigational Vector',
    value: 'RA 19h 59m · +40° 44′',
    detail: 'Synchronous Equatorial Hold',
    status: 'locked',
  },
  {
    label: 'Optical & Spectral Array',
    value: '99.4% CALIBRATED',
    detail: 'Multi-Band Deep Field Optics Ready',
    status: 'nominal',
  },
];
