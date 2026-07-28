export function removePostsByAuthor<T extends { authorId?: string }>(
  posts: readonly T[],
  authorId: string,
): T[] {
  return posts.filter((post) => post.authorId !== authorId);
}
