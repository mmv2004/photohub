import os
import requests
from typing import Tuple, Optional


def reverse_geocode_yandex(latitude: float, longitude: float) -> Tuple[str, str]:
    """
    Получает город и район по координатам через Яндекс.Карты API.

    Args:
        latitude: Широта.
        longitude: Долгота.

    Returns:
        Кортеж (city, district).
    """
    api_key = os.environ.get("YANDEX_API_KEY", "").strip()
    if not api_key or latitude is None or longitude is None:
        return "", ""
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return "", ""
    url = "https://geocode-maps.yandex.ru/1.x/"

    params = {
        "apikey": api_key,
        "format": "json",
        "geocode": f"{longitude},{latitude}",
        "kind": "locality",  # Ищем населенный пункт
        "results": 1,
    }

    try:
        response = requests.get(url, params=params, timeout=5)
        response.raise_for_status()
        data = response.json()

        city = ""
        district = ""

        # Парсинг ответа Яндекса
        geo_object = data["response"]["GeoObjectCollection"]["featureMember"][0][
            "GeoObject"
        ]
        meta_data = geo_object["metaDataProperty"]["GeocoderMetaData"]
        address_details = meta_data["Address"]["Components"]

        for component in address_details:
            if component["kind"] == "locality":
                city = component["name"]
            elif component["kind"] == "district":
                district = component["name"]

        return city, district

    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError):
        # Exceptions can contain the request URL and its API key.
        return "", ""
