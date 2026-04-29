(function() {
    'use strict';

    console.log('Studio form script loaded');

    let map;
    let placemark;

    // Координаты Челябинска по умолчанию
    const CHELYABINSK_LAT = 55.160026;
    const CHELYABINSK_LON = 61.402589;
    const ZOOM_LEVEL = 12;

    // Инициализация карты при загрузке страницы
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOM loaded, initializing Yandex Maps...');

        // Проверяем, загружен ли API Яндекс.Карт
        if (typeof ymaps === 'undefined') {
            console.error('Yandex Maps API not loaded yet');
            // Ждем загрузку API
            const checkApiInterval = setInterval(function() {
                if (typeof ymaps !== 'undefined') {
                    clearInterval(checkApiInterval);
                    console.log('Yandex Maps API loaded, initializing...');
                    ymaps.ready(initMapPicker);
                }
            }, 100);
        } else {
            console.log('Yandex Maps API already loaded');
            ymaps.ready(initMapPicker);
        }
    });

    function initMapPicker() {
        console.log('=== INITIALIZING MAP PICKER ===');

        // Используем общую утилиту для формы
        MapUtils.getFormLocation()
            .then((result) => {
                console.log('Form location result:', result);
                createMap(result.center[0], result.center[1], result.zoom);

                // Если координаты уже есть в форме (при редактировании), добавляем маркер
                const savedLat = document.getElementById('id_latitude');
                const savedLon = document.getElementById('id_longitude');

                if (savedLat && savedLon && savedLat.value && savedLon.value) {
                    console.log('Found saved coordinates in form');
                    addPlacemark(parseFloat(savedLat.value), parseFloat(savedLon.value));
                }
            })
            .catch(error => {
                console.error('Error getting form location:', error);
                createMap(MapUtils.CHELYABINSK_CENTER[0], MapUtils.CHELYABINSK_CENTER[1], MapUtils.FORM_ZOOM);
        });
    }

    function getInitialLocation() {
        return new Promise((resolve, reject) => {
            // Сначала проверяем, есть ли уже сохраненные координаты в форме
            const savedLat = document.getElementById('id_latitude');
            const savedLon = document.getElementById('id_longitude');

            if (savedLat && savedLon && savedLat.value && savedLon.value) {
                console.log('Using saved coordinates from form');
                resolve({
                    lat: parseFloat(savedLat.value),
                    lon: parseFloat(savedLon.value)
                });
                return;
            }

            // Если сохраненных координат нет, пытаемся получить геолокацию
            if (!navigator.geolocation) {
                console.log('Geolocation not supported, using Chelyabinsk');
                resolve({
                    lat: CHELYABINSK_LAT,
                    lon: CHELYABINSK_LON
                });
                return;
            }

            navigator.geolocation.getCurrentPosition(
                function(position) {
                    // Пользователь разрешил доступ к геолокации
                    console.log('Using user location');
                    resolve({
                        lat: position.coords.latitude,
                        lon: position.coords.longitude
                    });
                },
                function(error) {
                    // Пользователь отказал или произошла ошибка
                    console.log('Geolocation denied or error, using Chelyabinsk');
                    resolve({
                        lat: CHELYABINSK_LAT,
                        lon: CHELYABINSK_LON
                    });
                },
                {
                    enableHighAccuracy: true,
                    timeout: 5000,
                    maximumAge: 0
                }
            );
        });
    }

    function createMap(lat, lon, zoom) {
        try {
            // Проверяем, существует ли контейнер карты
            const mapContainer = document.getElementById('map-picker');
            if (!mapContainer) {
                console.error('Map container #map-picker not found');
                return;
            }

            console.log('Creating map at:', lat, lon, 'zoom:', zoom);

            map = new ymaps.Map('map-picker', {
                center: [lat, lon],
                zoom: zoom,
                controls: ['zoomControl', 'searchControl']
            });

            console.log('Map created successfully');

            // Клик по карте для установки маркера
            map.events.add('click', function(e) {
                console.log('Map clicked');
                const coords = e.get('coords');
                addPlacemark(coords[0], coords[1]);
                reverseGeocode(coords);
            });

            // Обработка результата поиска
            const searchControl = map.controls.get('searchControl');
            if (searchControl) {
                searchControl.events.add('resultselect', function (e) {
                    console.log('Search result selected');
                    const results = searchControl.getResultsArray();
                    const selected = results[e.get('index')];
                    const coords = selected.geometry.getCoordinates();
                    addPlacemark(coords[0], coords[1]);
                    reverseGeocode(coords);
                });
            }

            // Для отладки: проверяем состояние скрытых полей
            console.log('Form fields state:', {
                latitude: document.getElementById('id_latitude')?.value,
                longitude: document.getElementById('id_longitude')?.value,
                city: document.getElementById('id_city')?.value,
                district: document.getElementById('id_district')?.value,
                full_address: document.getElementById('id_full_address')?.value
            });

        } catch (error) {
            console.error('Error creating map:', error);
            console.error('Error details:', error.message, error.stack);
        }
    }

    function addPlacemark(lat, lon) {
        console.log('Adding placemark at:', lat, lon);

        // Удаляем старый маркер, если есть
        if (placemark) {
            map.geoObjects.remove(placemark);
        }

        // Добавляем новый маркер
        placemark = new ymaps.Placemark([lat, lon], {
            hintContent: 'Местоположение локации',
            balloonContent: 'Выбранное местоположение'
        }, {
            preset: 'islands#redIcon',
            draggable: true
        });

        // Обновляем координаты при перетаскивании маркера
        placemark.events.add('dragend', function() {
            console.log('Placemark dragged');
            const coords = placemark.geometry.getCoordinates();
            reverseGeocode(coords);
        });

        map.geoObjects.add(placemark);
        map.setCenter([lat, lon], 15);

        // Сохраняем координаты в форму
        const latField = document.getElementById('id_latitude');
        const lonField = document.getElementById('id_longitude');

        if (latField) latField.value = lat;
        if (lonField) lonField.value = lon;

        console.log('Placemark added successfully');
        console.log('Updated coordinates:', {lat, lon});
    }

    function reverseGeocode(coords) {
        console.log('Reverse geocoding for:', coords);

        ymaps.geocode(coords).then(function(res) {
            const firstGeoObject = res.geoObjects.get(0);
            if (firstGeoObject) {
                const fullAddress = firstGeoObject.getAddressLine();
                console.log('Geocoded address:', fullAddress);

                // Получаем компоненты адреса
                const addressComponents = firstGeoObject.properties.get('metaDataProperty').GeocoderMetaData.Address.Components;

                let city = '';
                let district = '';

                // Ищем город и район в компонентах
                addressComponents.forEach(component => {
                    if (component.kind === 'locality') {
                        city = component.name;
                    } else if (component.kind === 'district' || component.kind === 'area') {
                        district = component.name;
                    }
                });

                console.log('Geocoding result:', { fullAddress, city, district });

                // Заполняем поля формы
                const fullAddressField = document.getElementById('id_full_address');
                const cityField = document.getElementById('id_city');
                const districtField = document.getElementById('id_district');

                if (fullAddressField) fullAddressField.value = fullAddress;
                if (cityField) cityField.value = city;
                if (districtField) districtField.value = district;

                // Обновляем подсказку маркера
                if (placemark) {
                    placemark.properties.set({
                        hintContent: fullAddress,
                        balloonContent: fullAddress
                    });
                }

                console.log('Form fields updated');
                console.log({
                    fullAddress: fullAddressField?.value,
                    city: cityField?.value,
                    district: districtField?.value
                });

            } else {
                console.log('No geocoding results found');
            }
        }).catch(function(error) {
            console.error('Geocoding error:', error);
        });
    }

    // Экспортируем функции для отладки (если нужно)
    window.studioFormMap = {
        addPlacemark: addPlacemark,
        reverseGeocode: reverseGeocode,
        getCurrentLocation: getInitialLocation
    };
})();