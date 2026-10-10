export type User = {
  id: string;
  nick: string;
  name: string;
  avatarUri: string | null;
};

export type Post = {
  id: string;
  authorId: string;
  text: string;
  imageUri: string | null;
  createdAt: string;
};

export type FeedPost = Post & { author: User };

export type NewPost = {
  text: string;
  imageUri: string | null;
};

export interface SocialRepository {
  restoreSession(): Promise<User | null>;
  login(nick: string, password: string): Promise<User>;
  logout(): Promise<void>;
  listPosts(): Promise<FeedPost[]>;
  publishPost(authorId: string, input: NewPost): Promise<FeedPost>;
  updateAvatar(userId: string, avatarUri: string | null): Promise<User>;
}
