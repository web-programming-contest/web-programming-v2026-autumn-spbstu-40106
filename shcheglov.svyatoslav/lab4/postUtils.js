export function groupPostsByTag(posts) {
  const groups = new Map();

  posts.forEach((post) => {
    post.tags.forEach((tag) => {
      if (!groups.has(tag)) {
        groups.set(tag, []);
      }

      groups.get(tag).push(post);
    });
  });

  return groups;
}

export function getUniqueTags(posts) {
  const tags = new Set();

  posts.forEach((post) => {
    post.tags.forEach((tag) => tags.add(tag));
  });

  return tags;
}

export function groupPostsByCommentCount(posts) {
  const groups = new Map();

  posts.forEach((post) => {
    const count = post.commentCount;

    if (!groups.has(count)) {
      groups.set(count, []);
    }

    groups.get(count).push(post);
  });

  return groups;
}

export function findPostsByTag(posts, tag) {
  return posts.filter((post) => post.tags.includes(tag));
}

export function getCommentAuthors(posts) {
  const authors = new Set();

  posts.forEach((post) => {
    post.comments.forEach((comment) => authors.add(comment.author));
  });

  return [...authors];
}
