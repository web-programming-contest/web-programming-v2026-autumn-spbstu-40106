export class BlogPost {
  constructor(id, title, tags = [], comments = []) {
    this.id = Number(id);
    this.title = title;
    this.tags = [...tags];
    this.comments = [...comments];
  }

  addTag(tag) {
    if (tag && !this.tags.includes(tag)) {
      this.tags.push(tag);
    }
  }

  removeTag(tag) {
    this.tags = this.tags.filter((item) => item !== tag);
  }

  addComment(comment) {
    this.comments.push(comment);
  }

  get commentCount() {
    return this.comments.length;
  }
}

export {
  groupPostsByTag,
  getUniqueTags,
  groupPostsByCommentCount,
  findPostsByTag,
  getCommentAuthors,
} from './postUtils.js';
