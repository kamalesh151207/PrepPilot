export interface UserSkill {
  id: string;
  skill: string;
  category?: string | null;
  self_assessed_level: number;
  assessed_level?: number | null;
}

export interface UserProfile {
  id: string;
  firebase_uid: string;
  name: string;
  email: string;
  photo_url?: string | null;
  phone?: string | null;
  location?: string | null;
  bio?: string | null;
  college?: string | null;
  degree?: string | null;
  department?: string | null;
  year?: string | null;
  graduation_year?: string | null;
  target_role?: string | null;
  career_objective?: string | null;
  preferred_roles?: string[] | null;
  interests?: string[] | null;
  target_companies?: string[] | null;
  preparation_goals?: string | null;
  weekly_hours: number;
  onboarding_completed: boolean;
  user_role: string;
  notifications_enabled: boolean;
  theme_preference: "light" | "dark" | "system";
  created_at: string;
  updated_at?: string | null;
  skills: UserSkill[];
}

export interface RewrittenBullet {
  original: string;
  improved: string;
  explanation: string;
}

export interface ResumeFeedback {
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  improvement_suggestions: string[];
  role_alignment: string;
}

export interface ResumeAnalysis {
  id: string;
  resume_id: string;
  overall_score: number;
  section_scores: Record<string, number>;
  feedback_json: ResumeFeedback;
  rewritten_bullets_json: RewrittenBullet[];
  created_at: string;
}

export interface ResumeRecord {
  id: string;
  filename: string;
  file_url: string;
  target_role: string;
  created_at: string;
  latest_analysis?: ResumeAnalysis | null;
}

export interface AnswerFeedback {
  score: number;
  good_points: string[];
  missing_concepts: string[];
  improvements: string[];
  sample_strong_answer: string;
}

export interface InterviewAnswer {
  id: string;
  question_index: number;
  question: string;
  answer?: string | null;
  score?: number | null;
  feedback_json?: AnswerFeedback | null;
  skipped: boolean;
  wpm?: number | null;
  filler_words?: number | null;
  created_at: string;
}

export interface InterviewSummary {
  total_score: number;
  average_score: number;
  answered_count: number;
  skipped_count: number;
  strengths: string[];
  weak_topics: string[];
  recommendations: string[];
}

export interface InterviewSession {
  id: string;
  role: string;
  category: string;
  difficulty: string;
  total_score?: number | null;
  question_count: number;
  status: string;
  summary_json?: InterviewSummary | null;
  started_at: string;
  completed_at?: string | null;
  answers: InterviewAnswer[];
}

export interface PlanTask {
  id: string;
  week_start: string;
  day: string;
  title: string;
  description: string;
  duration_minutes: number;
  related_skill?: string | null;
  feature_link: string;
  priority: "high" | "medium" | "low";
  done: boolean;
}

export interface WeeklyPlan {
  week_start: string;
  weekly_hours_target: number;
  scheduled_minutes: number;
  completed_count: number;
  total_count: number;
  tasks: PlanTask[];
}

export interface BadgeItem {
  id: string;
  badge_type: string;
  title: string;
  description: string;
  earned_at: string;
}

export interface ActivityItem {
  title: string;
  category: string;
  timestamp: string;
}

export interface DashboardData {
  user_name: string;
  target_role?: string | null;
  profile_completion_pct: number;
  streak_days: number;
  latest_resume_score?: number | null;
  average_interview_score?: number | null;
  total_interviews: number;
  weekly_tasks_completed: number;
  weekly_tasks_total: number;
  has_resume: boolean;
  score_history: { date: string; resume_score?: number | null; interview_score?: number | null }[];
  next_best_action: {
    title: string;
    description: string;
    cta_label: string;
    href: string;
  };
  weekly_plan_preview: PlanTask[];
  recent_badges: BadgeItem[];
  recent_activities: ActivityItem[];
}

export interface SkillGapItem {
  id: string;
  role: string;
  skill: string;
  current_level: number;
  required_level: number;
  gap: number;
  importance: string;
  is_verified: boolean;
  recommended_action: string;
}

export interface SkillGapOverview {
  role: string;
  gaps: SkillGapItem[];
  missing_skills_ranked: SkillGapItem[];
}

export interface QuestionItem {
  id: string;
  question: string;
  category: string;
  topic: string;
  difficulty: string;
  role: string;
  company_tag?: string | null;
  explanation: string;
  source_reference?: string | null;
  bookmarked: boolean;
  completed: boolean;
  user_notes?: string | null;
}

export interface AdminOverview {
  total_students: number;
  onboarded_students: number;
  resumes_analyzed: number;
  interviews_completed: number;
  avg_resume_score: number;
  avg_interview_score: number;
  avg_weekly_completion_pct: number;
  resume_score_distribution: { range: string; count: number }[];
  weak_skill_areas: { skill: string; avg_gap: number; student_count: number }[];
  role_breakdown: Record<string, number>;
}
