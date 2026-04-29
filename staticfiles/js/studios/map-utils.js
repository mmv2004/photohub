// Общие утилиты для работы с картами
(function() {
    'use strict';

    console.log('✅ Map utilities loaded');

    const MAP_UTILS = {
        // Координаты Челябинска по умолчанию
        CHELYABINSK_CENTER: [55.160026, 61.402589],
        DEFAULT_ZOOM: 12,
        DETAIL_ZOOM: 13,
        FORM_ZOOM: 13,

        // Получение местоположения пользователя
        getCurrentLocation: function() {
            return new Promise((resolve) => {
                console.log('📍 Requesting user location...');

                // Сначала проверяем поддержку геолокации
                if (!navigator.geolocation) {
                    console.log('❌ Geolocation not supported');
                    resolve({
                        center: this.CHELYABINSK_CENTER,
                        zoom: this.DEFAULT_ZOOM,
                        success: false,
                        reason: 'not_supported'
                    });
                    return;
                }

                // Параметры геолокации
                const options = {
                    enableHighAccuracy: true,
                    timeout: 10000,  // 10 секунд
                    maximumAge: 300000  // 5 минут кэш
                };

                navigator.geolocation.getCurrentPosition(
                    // Успех
                    (position) => {
                        console.log('✅ Got user location');
                        resolve({
                            center: [position.coords.latitude, position.coords.longitude],
                            zoom: this.DEFAULT_ZOOM,
                            success: true,
                            source: 'geolocation'
                        });
                    },
                    // Ошибка
                    (error) => {
                        console.log('⚠️ Geolocation failed:', error.message);

                        let reason = 'unknown';
                        switch(error.code) {
                            case error.PERMISSION_DENIED:
                                reason = 'permission_denied';
                                console.log('User denied geolocation');
                                break;
                            case error.POSITION_UNAVAILABLE:
                                reason = 'position_unavailable';
                                console.log('Location unavailable');
                                break;
                            case error.TIMEOUT:
                                reason = 'timeout';
                                console.log('Geolocation timeout');
                                break;
                        }

                        resolve({
                            center: this.CHELYABINSK_CENTER,
                            zoom: this.DEFAULT_ZOOM,
                            success: false,
                            reason: reason
                        });
                    },
                    options
                );
            });
        },

        // Для формы: проверяем сохраненные координаты
        getFormLocation: function() {
            return new Promise((resolve) => {
                console.log('📍 Getting location for form...');

                // Проверяем сохраненные координаты в форме
                const latField = document.getElementById('id_latitude');
                const lonField = document.getElementById('id_longitude');

                if (latField && lonField && latField.value && lonField.value) {
                    console.log('📋 Using saved coordinates from form');
                    resolve({
                        center: [parseFloat(latField.value), parseFloat(lonField.value)],
                        zoom: this.FORM_ZOOM,
                        success: true,
                        source: 'form_saved'
                    });
                    return;
                }

                // Если нет сохраненных координат, используем геолокацию
                this.getCurrentLocation().then(result => {
                    // Для формы используем другой зум
                    result.zoom = this.FORM_ZOOM;
                    resolve(result);
                });
            });
        }
    };

    // Экспортируем в глобальную область видимости
    window.MapUtils = MAP_UTILS;

})();