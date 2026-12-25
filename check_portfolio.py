import os
import unittest
from unittest.mock import patch
from studios import geocoding as geo


@patch.dict(os.environ, {"YANDEX_API_KEY": "offline-test"})
@patch.object(geo.requests, "get")
class Geo(unittest.TestCase):
    def test_no_key(self, get):
        os.environ.pop("YANDEX_API_KEY")
        self.assertEqual(geo.reverse_geocode_yandex(55, 61), ("", ""))
        get.assert_not_called()

    def test_coordinates(self, get):
        self.assertEqual(geo.reverse_geocode_yandex(91, 61), ("", ""))
        get.assert_not_called()

    def test_timeout(self, get):
        get.side_effect = geo.requests.Timeout()
        self.assertEqual(geo.reverse_geocode_yandex(55, 61), ("", ""))

    def test_response(self, get):
        meta = {"Address": {"Components": [{"kind": "locality", "name": "Челябинск"}]}}
        obj = {"metaDataProperty": {"GeocoderMetaData": meta}}
        get.return_value.json.return_value = {
            "response": {"GeoObjectCollection": {"featureMember": [{"GeoObject": obj}]}}
        }
        self.assertEqual(geo.reverse_geocode_yandex(55, 61), ("Челябинск", ""))
        self.assertEqual(get.call_args.kwargs["params"]["geocode"], "61,55")


if __name__ == "__main__":
    unittest.main()
