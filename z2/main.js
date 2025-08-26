document.addEventListener('DOMContentLoaded', function () {
    // DOM элементы
    const usersTableBody = document.getElementById('usersTableBody');
    const paginationElement = document.getElementById('pagination');
    const postsContainer = document.getElementById('postsContainer');
    const usersLoader = document.getElementById('usersLoader');
    const postsLoader = document.getElementById('postsLoader');
    const postsSidebar = document.getElementById('postsSidebar');
    const closePostsBtn = document.getElementById('closePostsBtn');

    // Элементы сортировки и фильтрации
    const asc = document.getElementById('asc');
    const desc = document.getElementById('desc');
    const maleCheckbox = document.querySelector('input[value="male"]');
    const femaleCheckbox = document.querySelector('input[value="female"]');
    const roleSelect = document.getElementById('role');

    // Состояние приложения
    let appState = {
        users: [],
        currentPage: 1,
        usersPerPage: 10,
        selectedUserId: null,
        currentSort: { column: 'id', direction: 'asc' },
        selectedRole: 'all',
        isCheckedMale: true,
        isCheckedFemale: true
    };

    // Инициализация 
    initApp();

    function initApp() {
        if (!usersTableBody) {
            console.error('Таблица пользователей не найдена');
            return;
        }
        fetchUsers();
        initSorting();
        initGenderFilter();
        initRoleFilter();
        closePostsBtn?.addEventListener('click', closedPosts);
    }

    //загрузка инф-ции о пользователях
    async function fetchUsers() {
        usersLoader.classList.add('active');
        try {
            const response = await fetch('https://dummyjson.com/users');
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            appState.users = data.users;
            // console.log(data.users)
            renderUsersTable();
            setupPagination();
        } catch (error) {
            usersTableBody.innerHTML = `
                <tr><td colspan="10">Не удалось загрузить данные. Проверьте соединение.</td></tr>
            `;
            throw new Error('Ошибка загрузки пользователей:', error)

            
        } finally {
            usersLoader.classList.remove('active');
        }
    }

    //сортировка и фильтрация
    function getSortedUsers() {
        const { users, selectedRole, isCheckedMale, isCheckedFemale, currentSort } = appState;
        const { column, direction } = currentSort;

        let filteredUsers = users.filter(u => {
            const genderMatch = (isCheckedMale && u.gender === 'male') || (isCheckedFemale && u.gender === 'female');
            const roleMatch = selectedRole === 'all' || u.role === selectedRole;
            console.log(genderMatch &&  roleMatch)
            return genderMatch && roleMatch;
        });

        return filteredUsers.sort((a, b) => {
            let valueA = a[column];
            let valueB = b[column];

            if (column === 'birthDate') {
                valueA = new Date(valueA);
                valueB = new Date(valueB);
            }

            if (typeof valueA === 'string') valueA = valueA.toLowerCase();
            if (typeof valueB === 'string') valueB = valueB.toLowerCase();

            let comparison = 0;
            if (valueA < valueB) comparison = -1;
            else if (valueA > valueB) comparison = 1;

            return direction === 'asc' ? comparison : -comparison;
        });
    }

    // номера страниц
    function setupPagination() {
        paginationElement.innerHTML = '';
        const sortedUsers = getSortedUsers();
        const pageCount = Math.ceil(sortedUsers.length / appState.usersPerPage);

        for (let i = 1; i <= pageCount; i++) {
            const button = document.createElement('button');
            button.innerText = i;
            if (i === appState.currentPage) button.classList.add('active');
            button.addEventListener('click', () => {
                appState.currentPage = i;
                renderUsersTable();
                updatePaginationButtons();
            });
            paginationElement.appendChild(button);
        }
    }

    function updatePaginationButtons() {
        const buttons = paginationElement.querySelectorAll('button');
        buttons.forEach((btn, i) => {
            btn.classList.toggle('active', i + 1 === appState.currentPage);
        });
    }

    // отображение таблицы
    function renderUsersTable() {
        usersTableBody.innerHTML = '';
        const sortedUsers = getSortedUsers();
        const startIndex = (appState.currentPage - 1) * appState.usersPerPage;
        const paginatedUsers = sortedUsers.slice(startIndex, startIndex + appState.usersPerPage);

        paginatedUsers.forEach(user => {
            const row = document.createElement('tr');
            row.dataset.userId = user.id;
            row.innerHTML = `
                <td>${user.id}</td>
                <td>${user.lastName}</td>
                <td>${user.firstName}</td>
                <td>${user.gender}</td>
                <td>${user.birthDate}</td>
                <td>${user.role}</td>
                <td>${user.email}</td>
                <td>${user.phone}</td>
                <td>${user.university}</td>
                <td><img width="50" src="${user.image}" alt="User image" onerror="this.style.display='none'"></td>
            `;
            row.addEventListener('click', () => selectUser(user.id));
            usersTableBody.append(row);
        });

        // Подсветка выбранного пользователя
        if (appState.selectedUserId) {
            const selectedRow = document.querySelector(`tr[data-user-id="${appState.selectedUserId}"]`);
            if (selectedRow) selectedRow.style.backgroundColor = '#dff7feff';
            postsSidebar.classList.add('active');
        }
    }

    // модальное окно для выбранного пользователя
    async function selectUser(userId) {
        appState.selectedUserId = userId;
        renderUsersTable();
        postsLoader.classList.add('active');
        postsContainer.innerHTML = '';

        try {
            const response = await fetch(`https://dummyjson.com/users/${userId}/posts`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();

            if (data.posts?.length > 0) {
                data.posts.forEach(post => {
                    const postElement = document.createElement('div');
                    postElement.className = 'post';
                    postElement.innerHTML = `<h4>${post.title}</h4><p>${post.body}</p>`;
                    postsContainer.append(postElement);
                });
            } else {
                postsContainer.innerHTML = '<p>У этого пользователя нет постов</p>';
            }
        } catch (error) {
            console.error('Ошибка загрузки постов:', error);
            postsContainer.innerHTML = '<p>Произошла ошибка при загрузке постов</p>';
        } finally {
            postsLoader.classList.remove('active');
        }
    }

    function closedPosts() {
        postsContainer.innerHTML = '';
        appState.selectedUserId = null;
        renderUsersTable();
        postsSidebar?.classList.remove('active');
    }

    //фильтрация по роли 
    function initRoleFilter() {
        roleSelect?.addEventListener('change', () => {
            appState.selectedRole = roleSelect.value;
            appState.currentPage = 1;
            renderUsersTable();
            setupPagination();
        });
    }

    //фильтрация по полу
    function initGenderFilter() {
        const updateFilter = () => {
            appState.isCheckedMale = maleCheckbox?.checked ?? true;// ??если чекбокса нет,то "Male" включён по умолчанию
            appState.isCheckedFemale = femaleCheckbox?.checked ?? true;
            appState.currentPage = 1;
            renderUsersTable();
            setupPagination();
        };

        maleCheckbox?.addEventListener('change', updateFilter);
        femaleCheckbox?.addEventListener('change', updateFilter);
    }

    // сортировка пользователей
    function initSorting() {
        //  двойная стрелочная функция, и она создает ненужные сложности
        const handleSort = (column, direction) => () => {
            appState.currentSort = { column, direction };
            appState.currentPage = 1;
            updateActiveArrow();
            renderUsersTable();
            setupPagination();
        };

        if (asc) asc.addEventListener('click', handleSort('id', 'asc'));
        if (desc) desc.addEventListener('click', handleSort('id', 'desc'));

        // Для других колонок
        document.querySelectorAll('th[data-column]:not([data-column="id"])').forEach(th => {
            const column = th.dataset.column;
            const upArrow = th.querySelector('.sort-arrow.up[data-direction="asc"]');
            const downArrow = th.querySelector('.sort-arrow.down[data-direction="desc"]');

            if (upArrow) upArrow.addEventListener('click', handleSort(column, 'asc'));
            if (downArrow) downArrow.addEventListener('click', handleSort(column, 'desc'));
        });
    }

    function updateActiveArrow() {
        document.querySelectorAll('.sort-arrow').forEach(arrow => arrow.classList.remove('active'));
        const { column, direction } = appState.currentSort;

        if (column === 'id') {
            if (direction === 'asc' && asc) asc.classList.add('active');
            else if (direction === 'desc' && desc) desc.classList.add('active');
        } else {
            const th = document.querySelector(`th[data-column="${column}"]`);
            const arrow = th?.querySelector(`.sort-arrow[data-direction="${direction}"]`);
            if (arrow) arrow.classList.add('active');
        }
    }
});