document.addEventListener('DOMContentLoaded', () => {
    // 1. ЗМІННІ
    let allPosts = [];       // Тут будуть всі пости з JSON
    let filteredPosts = [];  // Тут пости після пошуку/фільтрів
    let currentPage = 1;
    const postsPerPage = 4;  // Скільки показувати за раз
    
    // Елементи на сторінці
    const grid = document.getElementById('postsGrid');
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const searchInput = document.getElementById('searchInput');
    const sortSelect = document.getElementById('sortSelect');
    const categoryButtons = document.querySelectorAll('#categoryFilters button');
    const resultsCount = document.getElementById('resultsCount');
    const subscribeForm = document.getElementById('subscribeForm');

    // 2. ЗАВАНТАЖЕННЯ ДАНИХ (FETCH)
    async function fetchPosts() {
        try {
            const response = await fetch('posts.json');
            if (!response.ok) throw new Error('Помилка мережі');
            
            allPosts = await response.json();
            
            // Відновлюємо перегляди з пам'яті браузера
            allPosts.forEach(post => {
                const storedViews = localStorage.getItem(`views_post_${post.id}`);
                if (storedViews) {
                    post.views = parseInt(storedViews);
                }
            });

            // Запускаємо відображення
            applyFilters(); 
        } catch (error) {
            console.error('Error:', error);
            // Якщо помилка, показуємо її користувачу
            grid.innerHTML = `<div class="col-12 text-center text-danger">
                <h3>Не вдалося завантажити статті :(</h3>
                <p>Якщо ви відкрили файл локально, спробуйте Live Server або GitHub Pages.</p>
            </div>`;
            loadMoreBtn.style.display = 'none';
        }
    }

    // 3. МАЛЮВАННЯ КАРТОК (RENDER)
    function renderPosts(posts, isAppend = false) {
        if (!isAppend) grid.innerHTML = ''; // Очищаємо сітку, якщо це не довантаження

        if (posts.length === 0) {
            grid.innerHTML = '<div class="col-12 text-center text-muted">Нічого не знайдено</div>';
            loadMoreBtn.style.display = 'none';
            return;
        }

        posts.forEach(post => {
            // Логіка підсвітки пошуку
            const searchTerm = searchInput.value.trim();
            let titleHtml = post.title;
            let excerptHtml = post.excerpt;

            if (searchTerm) {
                const regex = new RegExp(`(${searchTerm})`, 'gi');
                titleHtml = post.title.replace(regex, '<mark>$1</mark>');
                excerptHtml = post.excerpt.replace(regex, '<mark>$1</mark>');
            }

            // HTML картки
            const card = document.createElement('div');
            card.className = 'col fade-in';
            card.innerHTML = `
                <div class="card h-100 border-0 shadow-sm hover-card">
                    <div class="position-relative">
                        <img src="${post.image}" class="card-img-top" alt="${post.title}" style="height: 200px; object-fit: cover;">
                        <span class="badge bg-primary position-absolute top-0 end-0 m-2">${post.category}</span>
                    </div>
                    <div class="card-body">
                        <div class="d-flex justify-content-between text-muted small mb-2">
                            <span><i class="bi bi-calendar3"></i> ${post.date}</span>
                            <span><i class="bi bi-eye"></i> <span id="views-${post.id}">${post.views}</span></span>
                        </div>
                        <h5 class="card-title font-serif">
                            <span class="text-decoration-none text-dark post-link fw-bold" data-id="${post.id}">${titleHtml}</span>
                        </h5>
                        <p class="card-text small text-muted">${excerptHtml}</p>
                        <div class="mb-2">
                            ${post.tags.map(tag => `<span class="badge bg-light text-dark border me-1">#${tag}</span>`).join('')}
                        </div>
                    </div>
                    <div class="card-footer bg-white border-0 pt-0">
                        <button class="btn btn-link text-primary p-0 fw-bold text-decoration-none post-link" data-id="${post.id}">Читати далі &rarr;</button>
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });

        // Додаємо кліки на кнопки "Читати далі"
        document.querySelectorAll('.post-link').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const id = btn.dataset.id;
                incrementViews(id);
                alert(`Ви відкрили статтю ID: ${id}. Перегляди зараховано!`);
            });
        });
    }

    // 4. ФІЛЬТРАЦІЯ
    function applyFilters() {
        const searchTerm = searchInput.value.toLowerCase();
        const activeCategoryBtn = document.querySelector('#categoryFilters button.active');
        const activeCategory = activeCategoryBtn ? activeCategoryBtn.dataset.category : 'all';
        const sortValue = sortSelect.value;

        // Фільтруємо масив
        filteredPosts = allPosts.filter(post => {
            const matchesSearch = post.title.toLowerCase().includes(searchTerm) || 
                                  post.excerpt.toLowerCase().includes(searchTerm);
            const matchesCategory = activeCategory === 'all' || post.category === activeCategory;
            return matchesSearch && matchesCategory;
        });

        // Сортуємо масив
        filteredPosts.sort((a, b) => {
            if (sortValue === 'newest') return new Date(b.date) - new Date(a.date);
            if (sortValue === 'oldest') return new Date(a.date) - new Date(b.date);
            if (sortValue === 'popular') return b.views - a.views;
        });

        // Оновлюємо лічильник результатів
        resultsCount.textContent = `Знайдено: ${filteredPosts.length} статей`;

        // Скидаємо сторінку на 1
        currentPage = 1;
        const postsToShow = filteredPosts.slice(0, postsPerPage);
        renderPosts(postsToShow);
        updateLoadMoreBtn();
    }

    // 5. ПАГІНАЦІЯ (Кнопка "Завантажити ще")
    loadMoreBtn.addEventListener('click', () => {
        const start = currentPage * postsPerPage;
        const end = start + postsPerPage;
        const nextPosts = filteredPosts.slice(start, end);
        
        renderPosts(nextPosts, true); // true означає "додати до існуючих"
        currentPage++;
        updateLoadMoreBtn();
    });

    function updateLoadMoreBtn() {
        if (currentPage * postsPerPage >= filteredPosts.length) {
            loadMoreBtn.style.display = 'none';
        } else {
            loadMoreBtn.style.display = 'inline-block';
        }
    }

    // 6. ЛІЧИЛЬНИК ПЕРЕГЛЯДІВ
    function incrementViews(id) {
        const post = allPosts.find(p => p.id == id);
        if (post) {
            post.views++;
            const viewSpan = document.getElementById(`views-${id}`);
            if(viewSpan) viewSpan.textContent = post.views;
            localStorage.setItem(`views_post_${id}`, post.views);
        }
    }

    // 7. ФОРМА ПІДПИСКИ
    subscribeForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('subEmail');
        const email = emailInput.value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(email)) {
            emailInput.classList.add('is-invalid');
        } else {
            emailInput.classList.remove('is-invalid');
            emailInput.classList.add('is-valid');
            localStorage.setItem('subscribedEmail', email);
            alert('Дякуємо за підписку! 🎉');
            subscribeForm.reset();
            setTimeout(() => emailInput.classList.remove('is-valid'), 2000);
        }
    });

    // 8. СЛУХАЧІ ПОДІЙ (INPUTS)
    searchInput.addEventListener('input', applyFilters);
    sortSelect.addEventListener('change', applyFilters);

    categoryButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryButtons.forEach(b => {
                b.classList.remove('active', 'btn-dark');
                b.classList.add('btn-outline-dark');
            });
            btn.classList.remove('btn-outline-dark');
            btn.classList.add('active', 'btn-dark');
            applyFilters();
        });
    });

    // ЗАПУСК!
    fetchPosts();
});