-- Extend profiles and resource statistics.
ALTER TABLE "users" ADD COLUMN "portfolioUrl" TEXT;
ALTER TABLE "resources" ADD COLUMN "downloadCount" INTEGER NOT NULL DEFAULT 0;

-- Persist per-user post interactions instead of trusting browser state.
CREATE TABLE "post_likes" (
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_likes_pkey" PRIMARY KEY ("userId", "postId")
);

CREATE TABLE "post_bookmarks" (
    "userId" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_bookmarks_pkey" PRIMARY KEY ("userId", "postId")
);

CREATE TABLE "post_replies" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "post_replies_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "post_likes_postId_idx" ON "post_likes"("postId");
CREATE INDEX "post_bookmarks_postId_idx" ON "post_bookmarks"("postId");
CREATE INDEX "post_replies_postId_createdAt_idx" ON "post_replies"("postId", "createdAt");
CREATE INDEX "post_replies_authorId_idx" ON "post_replies"("authorId");

ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "post_likes" ADD CONSTRAINT "post_likes_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "post_bookmarks" ADD CONSTRAINT "post_bookmarks_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "post_bookmarks" ADD CONSTRAINT "post_bookmarks_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "post_replies" ADD CONSTRAINT "post_replies_postId_fkey" FOREIGN KEY ("postId") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "post_replies" ADD CONSTRAINT "post_replies_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
