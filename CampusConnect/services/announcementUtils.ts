import type { Announcement } from '../types/announcement';

export const sampleAnnouncements: Announcement[] = [
  {
    id: 'a1',
    announcementId: 'a1',
    title: 'Enrollment Reminder',
    body: 'Please confirm course registration before the deadline.',
    category: 'Academic',
    authorId: 'USER-001',
    publishedAt: '2026-12-04T08:30:00Z',
    read: false,
    isRead: false,
    details:
      'Please check your student portal to confirm your course registration and complete any final enrollment steps before the deadline.',
  },
  {
    id: 'a2',
    announcementId: 'a2',
    title: 'Campus Orientation',
    body: 'Join the campus orientation event to learn about campus resources.',
    category: 'Events',
    authorId: 'USER-001',
    publishedAt: '2026-12-03T09:00:00Z',
    read: true,
    isRead: true,
    details:
      'Join the campus orientation event next Friday to learn about student services, event schedules, and campus resources available for new and returning students.',
  },
  {
    id: 'a3',
    announcementId: 'a3',
    title: 'Campus Clean-up Drive',
    body: 'Volunteer for the campus clean-up drive this Saturday.',
    category: 'Community',
    authorId: 'USER-001',
    publishedAt: '2026-12-02T10:00:00Z',
    read: true,
    isRead: true,
    details:
      'Volunteers are invited to help improve the campus grounds and participate in the clean-up drive happening this Saturday morning.',
  },
];

export function getUnreadAnnouncements(items: Announcement[]): Announcement[] {
  return items.filter(item => !item.read);
}

export function getAnnouncementById(id: string | string[] | undefined): Announcement | undefined {
  if (typeof id === 'string') {
    const normalizedId = id.trim().toLowerCase();
    if (!normalizedId) {
      return undefined;
    }

    return sampleAnnouncements.find(item => item.id.toLowerCase() === normalizedId);
  }

  if (Array.isArray(id)) {
    return getAnnouncementById(id[0]);
  }

  return undefined;
}