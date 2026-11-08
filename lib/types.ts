export type Role = "admin" | "teacher" | "student";

export type Permission =
  | "content.manage" | "assessments.manage" | "resources.manage" | "students.view_all"
  | "messages.manage" | "announcements.manage" | "certificates.manage";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  avatar_path: string | null;
  created_at: string;
  permissions: Permission[];
};

export type Difficulty = "facile" | "moyen" | "difficile";

export type LessonSummary = {
  id: string;
  slug: string;
  title: string;
  duration_minutes: number;
  position: number;
  is_published: boolean;
};

export type ChapterOutline = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  position: number;
  is_published: boolean;
  lessons: LessonSummary[];
};

export type ModuleOutline = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  objectives: string[];
  illustration: string | null;
  cover_image: string | null;
  position: number;
  is_published: boolean;
  chapters: ChapterOutline[];
};

export type Formation = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  level: string | null;
  estimated_hours: number | null;
  cover_image: string | null;
  is_published: boolean;
  position: number;
};

export type FormationOutline = Formation & { modules: ModuleOutline[] };

export type Definition = { term: string; definition: string };

export type Lesson = LessonSummary & {
  chapter_id: string;
  summary: string | null;
  objectives: string[];
  body: string;
  recap: string | null;
  definitions: Definition[];
  examples: string | null;
  pitfalls: string | null;
  source_pages: string | null;
};

export type ExerciseKind =
  | "comprehension"
  | "manipulation"
  | "identification"
  | "classement"
  | "reconnaissance"
  | "situation";

export type Exercise = {
  id: string;
  lesson_id: string;
  kind: ExerciseKind;
  title: string;
  instructions: string;
  objective: string | null;
  difficulty: Difficulty;
  position: number;
};

export type LessonProgress = {
  lesson_id: string;
  status: "in_progress" | "completed";
  scroll_ratio: number;
  time_spent_seconds: number;
  last_viewed_at: string;
  completed_at: string | null;
};

export type AssessmentKind = "quiz" | "module_exam" | "final_exam" | "lesson_check" | "intermediate";

export type Assessment = {
  id: string;
  formation_id: string;
  module_id: string | null;
  lesson_id: string | null;
  kind: AssessmentKind;
  title: string;
  description: string | null;
  instructions: string | null;
  duration_minutes: number | null;
  pass_score: number;
  max_attempts: number | null;
  question_count: number | null;
  difficulty: Difficulty | null;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  show_corrections: boolean;
  opens_at: string | null;
  closes_at: string | null;
  grants_certificate: boolean;
  requires_module_exams: boolean;
  is_published: boolean;
  position: number;
};

export type Attempt = {
  id: string;
  user_id: string;
  assessment_id: string;
  status: "in_progress" | "submitted";
  started_at: string;
  expires_at: string | null;
  submitted_at: string | null;
  points_earned: number | null;
  points_total: number | null;
  score: number | null;
  passed: boolean | null;
};

export type QuestionType = "single" | "multiple" | "true_false";

/** Question telle que reçue pendant une tentative : jamais de bonne réponse. */
export type AttemptQuestion = {
  id: string;
  type: QuestionType;
  prompt: string;
  illustration: string | null;
  points: number;
  position: number;
  options: { id: string; label: string }[];
  selected: string[];
};

export type AttemptPayload = {
  id: string;
  status: "in_progress" | "submitted";
  started_at: string;
  expires_at: string | null;
  server_now: string;
  score: number | null;
  passed: boolean | null;
  assessment: {
    id: string;
    title: string;
    kind: AssessmentKind;
    instructions: string | null;
    pass_score: number;
    duration_minutes: number | null;
    module_id: string | null;
  };
  questions: AttemptQuestion[];
};

export type ReviewQuestion = {
  id: string;
  type: QuestionType;
  prompt: string;
  illustration: string | null;
  difficulty: Difficulty;
  points: number;
  position: number;
  explanation: string | null;
  is_correct: boolean | null;
  points_earned: number | null;
  selected: string[];
  lesson: { slug: string; title: string } | null;
  options: { id: string; label: string; is_correct: boolean | null }[];
};

export type AttemptReview = {
  id: string;
  user_id: string;
  started_at: string;
  submitted_at: string;
  score: number;
  passed: boolean;
  points_earned: number;
  points_total: number;
  corrections_visible: boolean;
  certificate_code: string | null;
  assessment: {
    id: string;
    title: string;
    kind: AssessmentKind;
    pass_score: number;
    module_id: string | null;
    max_attempts: number | null;
    grants_certificate: boolean;
    lesson_slug: string | null;
  };
  questions: ReviewQuestion[];
};

export type StudentRow = {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  created_at: string;
  completed_lessons: number;
  progress: number;
  last_activity: string | null;
  attempts: number;
  passed_attempts: number;
  failed_attempts: number;
  average_score: number | null;
  certificate_code: string | null;
};

export type StudentOverview = { total_lessons: number; students: StudentRow[] };

export type ActivityType =
  | "lesson.started"
  | "lesson.completed"
  | "exercise.completed"
  | "attempt.submitted"
  | "certificate.issued";

export type Activity = {
  id: number;
  type: ActivityType;
  label: string;
  details: { attempt_id?: string; score?: number; passed?: boolean; code?: string };
  created_at: string;
};

/** Activité vue par l'équipe pédagogique. */
export type StaffActivity = Activity & { user_id: string; student: string };

export type AssessmentStat = {
  id: string;
  title: string;
  kind: AssessmentKind;
  attempts: number;
  average_score: number | null;
  pass_rate: number | null;
};

export type StaffInsights = {
  attempts: number;
  pass_rate: number | null;
  assessments: AssessmentStat[];
  hardest_questions: { prompt: string; lesson: string | null; answers: number; error_rate: number }[];
  recent_activities: StaffActivity[];
};

export type AdminStats = {
  generated_at: string;
  total_lessons: number;
  users: { total: number; students: number; teachers: number; admins: number; inactive: number };
  catalog: {
    formations: number;
    modules: number;
    lessons: number;
    exercises: number;
    questions: number;
    quizzes: number;
    evaluations: number;
  };
  active_7d: number;
  active_30d: number;
  lessons_completed: number;
  attempts_submitted: number;
  average_score: number | null;
  pass_rate: number | null;
  global_progress: number | null;
  certificates: number;
  unread_messages: number;
  signups_by_week: { week: string; count: number }[];
  activity_by_day: { day: string; learners: number }[];
  modules: { title: string; position: number; lessons: number; completions: number }[];
  assessments: AssessmentStat[];
  progress_distribution: Record<"0" | "1-25" | "26-50" | "51-75" | "76-99" | "100", number>;
  recent_activities: StaffActivity[];
};

export type ResourceKind = "pdf" | "document" | "image" | "video" | "link" | "other";

export type Resource = {
  id: string;
  title: string;
  description: string | null;
  kind: ResourceKind;
  storage_path: string | null;
  external_url: string | null;
  file_size: number | null;
  mime_type: string | null;
  is_official_support: boolean;
  is_published: boolean;
  module_id: string | null;
  lesson_id: string | null;
  allow_download: boolean;
  audience: "all" | "staff";
  created_at: string;
};
