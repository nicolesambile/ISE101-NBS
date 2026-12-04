export type AnnouncementCategory = 'Academic' | 'Events' | 'Notice' | 'Community';

export interface Announcement {
  id: string;
  announcementId: string;
  title: string;
  body: string;
  category: AnnouncementCategory;
  authorId: string;
  publishedAt: string;
  read: boolean;
  isRead: boolean;
  details?: string;
}