// Classic entry points exported by the shell and optional feature modules.
interface Window {
  st: typeof st
  cloud?: typeof cloud
  ensureTrainerTools?: () => Promise<unknown> | undefined
  __trainerToolsUnavailable?: boolean
  __unvrslCloudModulesSettledV260?: boolean
  unvrslTryFinalizeStartupV260?: () => Promise<boolean>
  checkAppUpdate?: (manual?: boolean) => Promise<void>
  UNVRSL_ANATOME_EXERCISES?: Array<{id: string, n: string, sourceName: string}>
  ensureAnatomyMetadata?: () => Promise<void> | undefined
  unvrslRefreshMuscleMap211?: () => void
  UNVRSLArcadeWorld?: typeof import('./arcade-world.js')
  UNVRSLWardrobe?: typeof import('./arcade-wardrobe.js')
  UNVRSLGymLife?: typeof import('./arcade-gym-life.js')
}
interface Navigator {
  readonly connection?: {readonly saveData?: boolean}
  readonly deviceMemory?: number
}
// Side-effect imports with versioned URLs provide no named module exports.
declare module '*.js?v=895' {}
