export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type GoalType = '5k' | '10k' | 'half_marathon' | 'marathon' | 'custom';

export type ProfileRow = {
  id: string;
  experience_level: ExperienceLevel | null;
  current_mileage_km: number | null;
  goal_type: GoalType | null;
  goal_distance_km: number | null;
  race_date: string | null;
};

export const GOAL_TYPE_PRESET_KM: Record<Exclude<GoalType, 'custom'>, number> = {
  '5k': 5,
  '10k': 10,
  half_marathon: 21.1,
  marathon: 42.195,
};
