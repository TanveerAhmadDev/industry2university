export type Role = 'industry' | 'uni_admin' | 'student';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  universityId: number | null;
  studentId: number | null;
  universityName?: string | null;
  department?: string | null;
  skills?: string[];
}

export type ProjectStatus =
  | 'open' | 'awarded' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export type Relation = 'owner' | 'university' | 'assignee' | 'viewer';

export interface Project {
  id: number;
  industry_id: number;
  title: string;
  description: string;
  skills_required: string[];
  budget: string | null;
  deadline: string | null;
  interest_deadline: string | null;
  application_deadline: string | null;
  visibility: 'all_universities' | 'invited_only';
  status: ProjectStatus;
  awarded_university_id: number | null;
  created_at: string;
  total_milestones: number;
  completed_milestones: number;
  progress_percent: number;
  industry_name: string;
  company_name: string | null;
  interest_shown?: boolean;
  relation?: Relation;
}

export interface University { id: number; name: string; city: string | null }

export interface StudentLite {
  id: number; name: string; department: string | null; skills: string[];
}

export type InterestStatus = 'pending' | 'shortlisted' | 'rejected';

export interface Interest {
  id: number; status: InterestStatus; message: string | null; created_at: string;
  student_id: number; name: string; email: string;
  department: string | null; skills: string[];
}

export interface MyInterest {
  id: number; project_id: number; status: InterestStatus;
  message: string | null; created_at: string; title: string; project_status: ProjectStatus;
}

export type ApplicationStatus = 'applied' | 'changes_requested' | 'awarded' | 'rejected';

export interface Application {
  id: number; project_id: number; university_id: number;
  note: string | null; status: ApplicationStatus; review_comment: string | null;
  created_at: string; university_name?: string; students: StudentLite[];
}

export type MilestoneStatus = 'pending' | 'in_progress' | 'completed';

export interface Milestone {
  id: number; title: string; description: string | null; due_date: string | null;
  position: number; status: MilestoneStatus; completed_at: string | null;
}

export interface Progress {
  total_milestones: number; completed_milestones: number; progress_percent: number;
}

export interface CommentItem {
  id: number; body: string; created_at: string; user_id: number; name: string; role: Role;
}

export interface FileItem {
  id: number; file_name: string; created_at: string; uploaded_by_name: string;
  file_url: string | null;   // links only
  size_bytes: number | null; // uploads only
  is_brief: boolean;         // attached to the problem itself
}

export interface Assignment {
  id: number; student_id: number; name: string; department: string | null; assigned_at: string;
}

export interface ManagedStudent {
  id: number; name: string; email: string; department: string | null;
  skills: string[];
}
