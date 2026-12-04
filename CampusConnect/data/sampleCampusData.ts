import type { Announcement } from '../types/announcement';
import type { CampusTask } from '../types/task';
import type { User } from '../types/user';

export const sampleUser: User = {
  userId: 'USER-001',
  displayName: 'Alex Student',
  email: 'alex.student@example.test',
  role: 'student',
  createdAt: '2026-12-04T08:00:00Z',
  updatedAt: '2026-12-04T08:00:00Z',
};

export const sampleAnnouncement: Announcement = {
  id: 'ANN-001',
  announcementId: 'ANN-001',
  title: 'Enrollment Reminder',
  body: 'Please confirm course registration before the deadline.',
  category: 'Academic',
  authorId: 'USER-001',
  publishedAt: '2026-12-04T08:30:00Z',
  read: false,
  isRead: false,
  details:
    'Please check your student portal to confirm your course registration and complete any final enrollment steps before the deadline.',
};

export const sampleTask: CampusTask = {
  taskId: 'TASK-001',
  ownerId: 'USER-001',
  title: 'Complete Mobile Programming Activity',
  description: 'Finish the CampusConnect Week 9 activity.',
  isCompleted: false,
  createdAt: '2026-12-04T08:00:00Z',
  updatedAt: '2026-12-04T08:00:00Z',
};
