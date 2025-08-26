document.addEventListener('DOMContentLoaded', function () {
    //document — это главный объект, который представляет всю HTML-страницу в браузере. Это точка входа для работы со всем, что есть на странице.
    const collage = document.getElementById('collage');
    const modal = document.getElementById('modal');
    const modalImage = document.getElementById('modalImage');
    const closeBtn = document.getElementById('closeBtn');
    const downloadBtn = document.getElementById('downloadBtn');
    const status = document.getElementById('status');
    
    const MAX_IMAGES = 20; // Максимальное количество изображений в коллаже
    const UPDATE_INTERVAL = 3000; // Интервал обновления 

    // Состояние приложения
    let images = []; // для загруженных изображений
    let intervalId = null; // ID интервала для обновления
    let isModalOpen = false; // Флаг открытия
    let currentImageUrl = ''; // URL текущего изображения в модальном окне

    async function fetchRandomImage() {
        try {
            
            status.innerHTML = 'Загрузка изображений...';

            const response = await fetch('https://dog.ceo/api/breeds/image/random');
            // console.log(response)
            if (!response.ok) {
                throw new Error(`Ошибка HTTP: ${response.status}`);
            }

            const data = await response.json();
            console.log(data)// DATA = {message: 'https://images.dog.ceo/breeds/mix/cman.jpg', status: 'success'}
            // Проверка на наличие изображения
            if (!data.message) {
                throw new Error('Некорректный ответ от сервера');
            }
            return data.message;
        } catch (error) {
            status.textContent = 'Ошибка при загрузке изображений собачек. Попробуйте обновить страницу';
            return null;
        }
    }

    //async function возвращает Promise, который при пустом return будет успешно завершён со значением undefined.
    async function addNewImage() {
        //новые изображения не добавляю, если открыто модальное окно
        if (isModalOpen) return;

        // url нового изображения
        const imageUrl = await fetchRandomImage();
        if (!imageUrl) return;

        // чтобы избежать повторяющихся изображений
        if (images.some(img => img.src === imageUrl)) {
            return;
        }

        // Создание разметки изображения
        const imgElement = document.createElement('img');
        imgElement.className = 'dog-image';
        imgElement.src = imageUrl;
        imgElement.alt = 'Фотография собачки';
        imgElement.loading = 'lazy';


        imgElement.addEventListener('click', () => openModal(imageUrl));
        // Добавление изображения в начало коллажа
        collage.prepend(imgElement)
        images.unshift(imgElement);

        // Если достигнут лимит, удаляю самое старое изображение
        if (images.length > MAX_IMAGES) {
            const oldestImage = images.pop();
            collage.removeChild(oldestImage);
        }

        status.textContent = `Загружено ${images.length} из ${MAX_IMAGES} изображений`;
    }

    function openModal(imageUrl) {
        isModalOpen = true;
        currentImageUrl = imageUrl;
        modalImage.src = currentImageUrl;
        modal.style.display = 'flex';

        // Остановка обновления коллажа
        intervalId = null;
        clearInterval(intervalId);

    }

    function closeModal() {
        isModalOpen = false;
        modal.style.display = 'none';

        // Возобновление обновления коллажа
        setInterval(addNewImage, UPDATE_INTERVAL);

    }

    async function downloadImage() {
        if (!currentImageUrl) {
            return;
        }

        //сброс состояния кнопки
        const resetDownloadButton = () => {
            downloadBtn.disabled = false;
            downloadBtn.textContent = 'Скачать изображение';
        };

        try {
            // Меняю состояние кнопки
            downloadBtn.disabled = true;
            downloadBtn.textContent = 'Скачивание...';

            const response = await fetch(currentImageUrl);
            console.log(response.url)
            // blob Универсальный контейнер для любых данных  Контроль над скачиванием
            //
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            

            // Создаю временную ссылку для скачивания
            const link = document.createElement('a');
            link.href = url;

            const fileName = currentImageUrl.split('/').pop() || 'dog-image.jpg';
            console.log(fileName)
            link.download = fileName;

            // Имитация клика для скачивания
            document.body.prepend(link);
            link.click();

            // Очищаю ресурсы
            setTimeout(() => {
                link.remove()
                URL.revokeObjectURL(url);
                resetDownloadButton()
            }, 100);

        } catch (error) {
            alert('Не удалось скачать изображение');
            resetDownloadButton()
        }
    }

    closeBtn.addEventListener('click', closeModal);
    downloadBtn.addEventListener('click', downloadImage);

    // Закрытое окно при клике на крест или фон
    modal.addEventListener('click', (event) => {
   
        if (event.target === modal) {
            closeModal();
        }
    });

    document.addEventListener('error', (event) => {
        if (event.target.tagName === 'IMG' && images.includes(event.target)) {
            console.error('Ошибка загрузки изображения:', event.target.src);
            const index = images.indexOf(event.target);
            if (index !== -1) {
                collage.removeChild(event.target);//или event.target.remove()
                images.splice(index, 1);
                addNewImage(); // Замена битого изображения
            }
        }
    }, true);

    // Запуск загрузки с интервалом
    intervalId = setInterval(addNewImage, UPDATE_INTERVAL);
 
    for (let i = 0; i < 1; i++) {
        addNewImage();
    }
});
