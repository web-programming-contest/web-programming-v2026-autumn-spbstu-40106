import {
  BlogPost,
  groupPostsByTag,
  getUniqueTags,
  groupPostsByCommentCount,
  findPostsByTag,
  getCommentAuthors,
} from './model.js';

const STORAGE_KEY = 'blogPosts';

const initialPosts = [
  new BlogPost(
    1,
    'Мои первые шаги в JavaScript',
    ['JavaScript', 'Учёба'],
    [
      {
        author: 'Дима',
        text: 'Наконец-то разобрался с переменными, оказалось не так сложно.',
      },
      {author: 'Аня', text: 'У меня сначала тоже были проблемы с этим.'},
    ],
  ),
  new BlogPost(
    2,
    'Немного про HTML и CSS',
    ['HTML', 'CSS'],
    [
      {
        author: 'Максим',
        text: 'С CSS пока сложнее всего, особенно с расположением блоков.',
      },
    ],
  ),
  new BlogPost(
    3,
    'Работа с массивами',
    ['JavaScript', 'Массивы'],
    [
      {
        author: 'Илья',
        text: 'Методы map и filter очень пригодились в последней работе.',
      },
      {
        author: 'Настя',
        text: 'Я только начала их изучать, но вроде уже понятнее.',
      },
    ],
  ),
];

function loadPosts() {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);

    if (savedData === null) {
      return initialPosts;
    }

    const data = JSON.parse(savedData);

    if (!Array.isArray(data)) {
      return initialPosts;
    }

    return data.map(
      (post) => new BlogPost(post.id, post.title, post.tags, post.comments),
    );
  } catch {
    return initialPosts;
  }
}

let posts = loadPosts();
let visiblePosts = [...posts];

function savePosts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
}

function asyncOperation(callback) {
  return new Promise((resolve) => {
    setTimeout(() => {
      callback();
      resolve();
    }, 300);
  });
}

function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char],
  );
}

function showMessage(text) {
  document.getElementById('message').textContent = text;
}

function renderPosts() {
  const container = document.getElementById('postsContainer');

  if (visiblePosts.length === 0) {
    container.innerHTML = '<p class="empty">Посты не найдены</p>';
    return;
  }

  container.innerHTML = visiblePosts
    .map(
      (post) => `
        <article class="post-card" data-testid="entity-card">
            <h3>${escapeHTML(post.title)}</h3>

            <p class="post-info">
                ID: ${post.id} | Комментариев: ${post.commentCount}
            </p>

            <h4>Теги:</h4>

            <div class="tags">
                ${
                  post.tags.length
                    ? post.tags
                        .map(
                          (tag) => `
                        <span class="tag">
                            ${escapeHTML(tag)}
                            <button
                                type="button"
                                data-action="remove-tag"
                                data-id="${post.id}"
                                data-tag="${escapeHTML(tag)}"
                                aria-label="Удалить тег ${escapeHTML(tag)}"
                            >×</button>
                        </span>
                    `,
                        )
                        .join('')
                    : 'Нет тегов'
                }
            </div>

            <form class="inline-form" data-form="tag" data-id="${post.id}">
                <input name="tag" placeholder="Новый тег" required>
                <button type="submit">Добавить тег</button>
            </form>

            <h4>Комментарии:</h4>

            <ul class="comments">
                ${
                  post.comments.length
                    ? post.comments
                        .map(
                          (comment) => `
                        <li>
                            <strong>${escapeHTML(comment.author)}:</strong>
                            ${escapeHTML(comment.text)}
                        </li>
                    `,
                        )
                        .join('')
                    : '<li>Комментариев пока нет</li>'
                }
            </ul>

            <form class="inline-form" data-form="comment" data-id="${post.id}">
                <input name="author" placeholder="Имя автора" required>
                <input name="text" placeholder="Текст комментария" required>
                <button type="submit">Добавить комментарий</button>
            </form>

            <div class="post-actions">
                <button
                    type="button"
                    class="danger"
                    data-action="delete-post"
                    data-testid="delete-entity"
                    data-id="${post.id}"
                >Удалить пост</button>
            </div>
        </article>
    `,
    )
    .join('');
}

async function updatePosts(callback, message) {
  await asyncOperation(callback);
  savePosts();
  renderPosts();
  showMessage(message);
}

document
  .getElementById('postForm')
  .addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(event.target);
    const id = Number(formData.get('id'));
    const title = formData.get('title').trim();
    const tags = formData
      .get('tags')
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag.length > 0);

    if (posts.some((post) => post.id === id)) {
      showMessage('Такой ID уже существует!');
      return;
    }

    if (!Number.isInteger(id) || id <= 0 || !title) {
      showMessage('Проверьте ID и название публикации!');
      return;
    }

    await updatePosts(
      () => posts.push(new BlogPost(id, title, tags)),
      'Пост добавлен!',
    );

    visiblePosts = [...posts];
    renderPosts();
    event.target.reset();
  });

document
  .getElementById('postsContainer')
  .addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');

    if (!button) {
      return;
    }

    const id = Number(button.dataset.id);
    const post = posts.find((item) => item.id === id);

    if (!post) {
      return;
    }

    if (button.dataset.action === 'delete-post') {
      await updatePosts(() => {
        posts = posts.filter((item) => item.id !== id);
        visiblePosts = visiblePosts.filter((item) => item.id !== id);
      }, 'Пост удалён!');
    }

    if (button.dataset.action === 'remove-tag') {
      await updatePosts(
        () => post.removeTag(button.dataset.tag),
        'Тег удалён!',
      );
    }
  });

document
  .getElementById('postsContainer')
  .addEventListener('submit', async (event) => {
    const form = event.target.closest('form[data-form]');

    if (!form) {
      return;
    }

    event.preventDefault();

    const post = posts.find((item) => item.id === Number(form.dataset.id));

    if (!post) {
      return;
    }

    const formData = new FormData(form);

    if (form.dataset.form === 'tag') {
      const tag = formData.get('tag').trim();

      if (!tag) {
        return;
      }

      if (post.tags.includes(tag)) {
        showMessage('Такой тег уже существует!');
        return;
      }

      await updatePosts(() => post.addTag(tag), 'Тег добавлен!');
    }

    if (form.dataset.form === 'comment') {
      const author = formData.get('author').trim();
      const text = formData.get('text').trim();

      if (!author || !text) {
        return;
      }

      await updatePosts(
        () => post.addComment({author, text}),
        'Комментарий добавлен!',
      );
    }

    form.reset();
  });

document.getElementById('searchButton').addEventListener('click', () => {
  const tag = document.getElementById('searchTag').value.trim();

  visiblePosts = tag ? findPostsByTag(posts, tag) : [...posts];

  renderPosts();
});

document.getElementById('filterButton').addEventListener('click', () => {
  const count = Number(document.getElementById('commentFilter').value);

  visiblePosts = posts.filter((post) => post.commentCount === count);
  renderPosts();
});

document.getElementById('showAllButton').addEventListener('click', () => {
  visiblePosts = [...posts];
  renderPosts();
});

document.getElementById('statsButton').addEventListener('click', () => {
  const byTags = groupPostsByTag(posts);
  const uniqueTags = getUniqueTags(posts);
  const byComments = groupPostsByCommentCount(posts);
  const authors = getCommentAuthors(posts);

  let result = 'ГРУППИРОВКА ПО ТЕГАМ:\n';

  byTags.forEach((items, tag) => {
    result += `${tag}: ${items.map((post) => post.title).join(', ')}\n`;
  });

  result += `\nУНИКАЛЬНЫЕ ТЕГИ:\n${[...uniqueTags].join(', ')}`;

  result += '\n\nГРУППИРОВКА ПО КОЛИЧЕСТВУ КОММЕНТАРИЕВ:\n';

  byComments.forEach((items, count) => {
    result += `${count}: ${items.map((post) => post.title).join(', ')}\n`;
  });

  result += `\nАВТОРЫ КОММЕНТАРИЕВ:\n${authors.join(', ')}`;

  document.getElementById('statistics').textContent = result;
});

savePosts();
renderPosts();
