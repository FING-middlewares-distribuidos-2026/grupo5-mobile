export type User = { id: string; name: string; email: string };
export type UploadedImage = { refS3: string; contentType: string };
export type SelectedImage = {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
};
export type FeedPost = {
  id: string;
  text: string;
  createdAt: string;
  author: User;
  image: UploadedImage | null;
};
export type PostPage = { posts: FeedPost[]; page: number; last: boolean };
export type NewPost = {
  text: string;
  imageUri: string | null;
  image?: SelectedImage | null;
};
export type Registration = { name: string; email: string; password: string };
export interface SocialRepository {
  restoreSession(): Promise<User | null>;
  login(email: string, password: string): Promise<User>;
  register(input: Registration): Promise<User>;
  logout(): Promise<void>;
  listPosts(page?: number): Promise<PostPage>;
  publishPost(input: NewPost): Promise<FeedPost>;
  readImage(image: UploadedImage): Promise<Uint8Array>;
  onSessionExpired(listener: () => void): () => void;
}
